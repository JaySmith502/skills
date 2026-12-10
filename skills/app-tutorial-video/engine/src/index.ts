// Build the tutorial library page from every out/*/manifest.json: index.html (videos grouped by role,
// playable in place) and index.md (a plain list to paste into a handover doc).
// Usage: node --experimental-strip-types <engine>/src/index.ts [out] [--title "My app tutorials"]
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs"
import { join, resolve } from "node:path"

const argv = process.argv.slice(2)
const tIdx = argv.indexOf("--title")
const title = tIdx >= 0 ? argv[tIdx + 1] : "App tutorials"
const outRoot = resolve(argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--title") ?? "out")
type M = { name: string; title: string; role: string | null; page: string | null; summary: string | null; duration: number; mp4: string; srt: string }
const items: M[] = readdirSync(outRoot)
  .filter((d) => !d.startsWith("."))
  .map((d) => join(outRoot, d, "manifest.json"))
  .filter(existsSync)
  .map((f) => JSON.parse(readFileSync(f, "utf8")))
const byRole = new Map<string, M[]>()
for (const m of items) byRole.set(m.role ?? "everyone", [...(byRole.get(m.role ?? "everyone") ?? []), m])
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>
body{font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;margin:0;background:#faf9f6;color:#1d1d1d}
main{max-width:1100px;margin:0 auto;padding:40px 24px}h1{font-weight:600;margin:0 0 4px}
.sub{color:#666;margin:0 0 32px}h2{text-transform:capitalize;border-bottom:1px solid #ddd;padding-bottom:6px;margin-top:40px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px}
.card{background:#fff;border:1px solid #e3e1db;padding:14px}.card h3{margin:10px 0 2px;font-size:17px}
.meta{color:#777;font-size:13px}video{width:100%;background:#000;display:block}
</style></head><body><main><h1>${esc(title)}</h1><p class="sub">${items.length} short videos, grouped by role. Captions included.</p>
${[...byRole].map(([role, ms]) => `<h2>${esc(role)}</h2><div class="grid">${ms.map((m) => `<div class="card">
<video controls preload="metadata" poster="${esc(m.name)}/frames/step-02.png" src="${esc(m.mp4)}"><track kind="captions" src="${esc(m.srt.replace(/\.srt$/, ".vtt"))}" srclang="en" label="English" default></video>
<h3>${esc(m.title)}</h3><div class="meta">${m.page ? esc(m.page) + " · " : ""}${mmss(m.duration)}</div>${m.summary ? `<p>${esc(m.summary)}</p>` : ""}</div>`).join("")}</div>`).join("\n")}
</main></body></html>`
// Browsers only take WebVTT in <track>; derive it from each SRT.
for (const m of items) {
  const srt = readFileSync(join(outRoot, m.srt), "utf8")
  writeFileSync(join(outRoot, m.srt.replace(/\.srt$/, ".vtt")), "WEBVTT\n\n" + srt.replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, "$1.$2"))
}
writeFileSync(join(outRoot, "index.html"), html)
const md = `# ${title}\n\n` + [...byRole].map(([role, ms]) => `## ${role}\n\n` + ms.map((m) => `- **${m.title}** (${mmss(m.duration)})${m.page ? `, \`${m.page}\`` : ""}: ${m.summary ?? ""} \`${m.mp4}\``).join("\n")).join("\n\n") + "\n"
writeFileSync(join(outRoot, "index.md"), md)
console.log(`[index] ${items.length} videos -> ${join(outRoot, "index.html")}`)
