// app-tutorial-video engine: turns a tutorial spec (steps of "say" + "do") into a narrated MP4.
// Pipeline: TTS per step (edge-tts) -> Playwright drives the app with a visible cursor,
// captions and highlights while recording -> ffmpeg lays each narration clip at the
// moment its step started and muxes everything into one MP4 (+ an SRT file).
//
// Usage (from the workspace that holds tutorials/ and out/):
//   node --experimental-strip-types <engine>/src/render.ts tutorials/<name>.ts [--out out]
// Writes out/<name>/<name>.mp4, <name>.srt, frames/step-NN.png (one still per step, for QC)
// and manifest.json (read by index.ts to build the library page).
import { chromium, type Page, type Locator } from "playwright"
import { execFileSync } from "node:child_process"
import { mkdirSync, writeFileSync, rmSync, renameSync } from "node:fs"
import { join, resolve, basename } from "node:path"
import { pathToFileURL } from "node:url"
import { injectOverlay } from "./overlay.ts"

export type Helpers = {
  page: Page
  /** Glide the cursor to an element (or a locator) and hover it. */
  point: (target: string | Locator) => Promise<void>
  /** Glide, then click with a ripple. */
  click: (target: string | Locator) => Promise<void>
  /** Glide, click, then type like a person. */
  type: (target: string | Locator, text: string) => Promise<void>
  /** Scroll so the element is not hidden under the caption bar. */
  keepClear: (target: string | Locator) => Promise<void>
  /** Draw an outline box around an element until the next step. */
  highlight: (target: string | Locator) => Promise<void>
  /** Smooth-scroll an element into the middle of the screen. */
  scrollTo: (target: string | Locator) => Promise<void>
  /** The nearest bordered box around some visible text: a card, panel or table to highlight. */
  card: (text: string) => Locator
  goto: (path: string) => Promise<void>
  pause: (ms: number) => Promise<void>
}

export type Step = { say: string; do?: (h: Helpers) => Promise<void> }

export type Tutorial = {
  title: string
  /** Who the video is for, e.g. "admin", "lead", "staff". Groups the library page. */
  role?: string
  /** The page or feature it covers, e.g. "/time". */
  page?: string
  /** One line for the library page. */
  summary?: string
  baseUrl: string
  voice?: string
  rate?: string // edge-tts rate, e.g. "+5%"
  viewport?: { width: number; height: number }
  /** Runs before recording (e.g. sign in). Its browser state is carried into the recording. */
  setup?: (page: Page) => Promise<void>
  /** Runs after recording in a fresh, unrecorded context (e.g. undo test data the video created). */
  teardown?: (page: Page, run: { startedAt: Date }) => Promise<void>
  /** Where the recording starts. */
  startPath: string
  steps: Step[]
}

const GAP_MS = 450 // silence between steps

function sh(cmd: string, args: string[]) {
  return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
}

function audioSeconds(file: string): number {
  return parseFloat(sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).trim())
}

function srtTime(s: number) {
  const ms = Math.max(0, Math.round(s * 1000))
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000)
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`
}

async function main() {
  const argv = process.argv.slice(2)
  const outIdx = argv.indexOf("--out")
  const outRoot = resolve(outIdx >= 0 ? argv[outIdx + 1] : "out")
  const specPath = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--out")
  if (!specPath) throw new Error("usage: render.ts tutorials/<name>.ts [--out out]")
  const spec: Tutorial = (await import(pathToFileURL(resolve(specPath)).href)).default
  const name = basename(specPath).replace(/\.ts$/, "")
  // Render into a temp folder and swap it in at the end, so the previous video stays until the new one is ready.
  const final = join(outRoot, name)
  const out = join(outRoot, `.${name}.rendering`)
  rmSync(out, { recursive: true, force: true })
  mkdirSync(join(out, "audio"), { recursive: true })
  mkdirSync(join(out, "raw"), { recursive: true })
  const viewport = spec.viewport ?? { width: 1440, height: 900 }
  const voice = spec.voice ?? "en-US-AvaMultilingualNeural"

  // 1. Narration first, so each step knows how long it has to last.
  console.log(`[tts] ${spec.steps.length} clips, voice ${voice}`)
  const clips = spec.steps.map((s, i) => {
    const file = join(out, "audio", `${String(i).padStart(2, "0")}.mp3`)
    sh("edge-tts", ["--voice", voice, `--rate=${spec.rate ?? "+0%"}`, "--text", s.say, "--write-media", file])
    return { file, seconds: audioSeconds(file) }
  })

  // 2. Setup (sign-in) in an unrecorded context.
  const browser = await chromium.launch({ channel: "chrome", headless: true })
  let storageState: Awaited<ReturnType<import("playwright").BrowserContext["storageState"]>> | undefined
  if (spec.setup) {
    const ctx = await browser.newContext({ viewport, baseURL: spec.baseUrl })
    const p = await ctx.newPage()
    await spec.setup(p)
    storageState = await ctx.storageState()
    await ctx.close()
  }

  // 3. Recorded run.
  const ctx = await browser.newContext({
    viewport,
    baseURL: spec.baseUrl,
    storageState,
    recordVideo: { dir: join(out, "raw"), size: viewport },
  })
  const page = await ctx.newPage()
  const videoStart = Date.now()
  await injectOverlay(page)
  await page.goto(spec.startPath, { waitUntil: "networkidle" })
  await page.evaluate(() => (window as any).__demo?.ensure())

  let cursor = { x: viewport.width / 2, y: viewport.height / 2 }
  const loc = (t: string | Locator) => (typeof t === "string" ? page.locator(t).first() : t.first())
  const centre = async (t: string | Locator) => {
    const l = loc(t)
    await l.waitFor({ state: "visible" })
    const b = await l.boundingBox()
    if (!b) throw new Error(`no box for ${String(t)}`)
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  }
  const glide = async (to: { x: number; y: number }) => {
    const d = Math.hypot(to.x - cursor.x, to.y - cursor.y)
    await page.mouse.move(to.x, to.y, { steps: Math.max(12, Math.round(d / 14)) })
    cursor = to
  }
  const h: Helpers = {
    page,
    async point(t) {
      await h.keepClear(t)
      await glide(await centre(t))
    },
    async click(t) {
      await h.point(t)
      await page.waitForTimeout(150)
      await page.mouse.down()
      await page.mouse.up()
      await page.waitForTimeout(250)
    },
    async type(t, text) {
      await h.click(t)
      await page.keyboard.type(text, { delay: 70 })
    },
    async keepClear(t) {
      // Keep the target above the caption bar (bottom ~190px) and below the top edge.
      const l = loc(t)
      await l.waitFor({ state: "visible" })
      await l.scrollIntoViewIfNeeded()
      const b = await l.boundingBox()
      if (b && (b.y + Math.min(b.height, viewport.height * 0.6) > viewport.height - 190 || b.y < 0)) {
        await l.evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "center" }))
        await page.waitForTimeout(700)
        const c = await l.boundingBox()
        if (c && c.y + Math.min(c.height, viewport.height * 0.6) > viewport.height - 190) {
          await page.mouse.wheel(0, c.y + Math.min(c.height, viewport.height * 0.6) - (viewport.height - 220))
          await page.waitForTimeout(600)
        }
      }
    },
    async highlight(t) {
      const l = loc(t)
      await h.keepClear(l)
      await l.evaluate((el) => (window as any).__demo.highlight(el))
    },
    async scrollTo(t) {
      await loc(t).evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "center" }))
      await page.waitForTimeout(700)
    },
    card: (text) =>
      page.getByText(text, { exact: true }).first()
        .locator("xpath=ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' border ')][1]"),
    async goto(path) {
      await page.goto(path, { waitUntil: "networkidle" })
      await page.evaluate(() => (window as any).__demo?.ensure())
      await page.mouse.move(cursor.x, cursor.y)
    },
    pause: (ms) => page.waitForTimeout(ms),
  }

  const runTeardown = async () => {
    if (!spec.teardown) return
    const tctx = await browser.newContext({ viewport, baseURL: spec.baseUrl })
    await spec.teardown(await tctx.newPage(), { startedAt: new Date(videoStart - 5000) }).catch((e) => console.warn("[teardown] failed:", e.message))
    await tctx.close()
  }

  await page.waitForTimeout(600)
  const starts: number[] = []
  try {
  for (const [i, step] of spec.steps.entries()) {
    console.log(`[rec] step ${i + 1}/${spec.steps.length}`)
    const t0 = Date.now()
    starts.push((t0 - videoStart) / 1000)
    await page.evaluate(({ text }) => (window as any).__demo.caption(text), { text: step.say })
    if (step.do) await step.do(h)
    const left = t0 + clips[i].seconds * 1000 + GAP_MS - Date.now()
    if (left > 0) await page.waitForTimeout(left)
    await page.evaluate(() => (window as any).__demo.clear())
  }
  } catch (e) {
    // A step failed: still undo what the run wrote, so the local data stays clean for the next try.
    await ctx.close().catch(() => {})
    await runTeardown()
    await browser.close()
    throw e
  }
  await page.waitForTimeout(800)
  const video = page.video()!
  await ctx.close()
  await runTeardown()
  await browser.close()
  const rawPath = await video.path()

  // 4. Compose. Trim the blank lead-in, place each clip at its step's start.
  const trim = Math.max(0, starts[0] - 0.4)
  const args = ["-y", "-ss", trim.toFixed(3), "-i", rawPath]
  clips.forEach((c) => args.push("-i", c.file))
  const filters = clips.map((_, i) => {
    const ms = Math.round((starts[i] - trim) * 1000)
    return `[${i + 1}:a]adelay=${ms}|${ms}[a${i}]`
  })
  filters.push(`${clips.map((_, i) => `[a${i}]`).join("")}amix=inputs=${clips.length}:normalize=0[aout]`)
  const mp4 = join(out, `${name}.mp4`)
  args.push(
    "-filter_complex", filters.join(";"),
    "-map", "0:v", "-map", "[aout]",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", mp4,
  )
  sh("ffmpeg", args)

  const srt = spec.steps
    .map((s, i) => `${i + 1}\n${srtTime(starts[i] - trim)} --> ${srtTime(starts[i] - trim + clips[i].seconds)}\n${s.say}\n`)
    .join("\n")
  writeFileSync(join(out, `${name}.srt`), srt)

  // 5. QC stills: one frame per step, taken once its action has had time to land.
  mkdirSync(join(out, "frames"), { recursive: true })
  spec.steps.forEach((_, i) => {
    const at = starts[i] - trim + Math.min(3, clips[i].seconds * 0.7)
    sh("ffmpeg", ["-v", "error", "-y", "-ss", at.toFixed(2), "-i", mp4, "-frames:v", "1", "-vf", "scale=960:-1",
      join(out, "frames", `step-${String(i + 1).padStart(2, "0")}.png`)])
  })
  const duration = audioSeconds(mp4)
  writeFileSync(join(out, "manifest.json"), JSON.stringify({
    name, title: spec.title, role: spec.role ?? null, page: spec.page ?? null, summary: spec.summary ?? null,
    duration, mp4: `${name}/${name}.mp4`, srt: `${name}/${name}.srt`,
    steps: spec.steps.map((s, i) => ({ at: +(starts[i] - trim).toFixed(2), say: s.say })),
    renderedAt: new Date().toISOString(),
  }, null, 2))
  rmSync(join(out, "raw"), { recursive: true, force: true })
  rmSync(final, { recursive: true, force: true })
  renameSync(out, final)
  console.log(`[done] ${join(final, `${name}.mp4`)}  (${duration.toFixed(1)}s)  frames: ${join(final, "frames")}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
