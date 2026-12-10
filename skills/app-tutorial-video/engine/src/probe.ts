// Screenshot pages exactly as a tutorial's login sees them, before writing steps.
// Usage: node --experimental-strip-types <engine>/src/probe.ts tutorials/<file>.ts /path1 /path2 ... [--out probe]
// Saves probe/<role-or-file>_<path>.png and prints where each path really landed (redirects show up here).
import { chromium } from "playwright"
import { mkdirSync } from "node:fs"
import { basename, join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import type { Tutorial } from "./render.ts"

const argv = process.argv.slice(2)
const outIdx = argv.indexOf("--out")
const dir = resolve(outIdx >= 0 ? argv[outIdx + 1] : "probe")
const rest = argv.filter((a, i) => a !== "--out" && argv[i - 1] !== "--out")
const [specPath, ...paths] = rest
const spec: Tutorial = (await import(pathToFileURL(resolve(specPath)).href)).default
const tag = spec.role ?? basename(specPath).replace(/\.ts$/, "")
mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ channel: "chrome" })
const p = await (await b.newContext({ viewport: spec.viewport ?? { width: 1440, height: 900 }, baseURL: spec.baseUrl })).newPage()
if (spec.setup) await spec.setup(p)
console.log("signed in, landed on", p.url())
for (const path of paths.length ? paths : [spec.startPath]) {
  await p.goto(path, { waitUntil: "networkidle" })
  const f = join(dir, `${tag}${path.replace(/[\/?=&]/g, "_")}.png`)
  await p.screenshot({ path: f, fullPage: true })
  console.log(f, "->", p.url())
}
await b.close()
