import type { Page } from "playwright"

// Visible cursor, click ripple, caption bar and highlight box, drawn in the page itself so they
// land in the recording. Re-created after every navigation via ensure().
export async function injectOverlay(page: Page) {
  await page.addInitScript(() => {
    const css = `
      nextjs-portal,[data-nextjs-toast],[data-next-badge-root]{display:none!important}
      #__demo-cursor{position:fixed;z-index:2147483647;pointer-events:none;width:22px;height:22px;left:0;top:0;
        transform:translate(-3px,-2px);transition:transform .05s linear}
      #__demo-cursor svg{filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}
      .__demo-ripple{position:fixed;z-index:2147483646;pointer-events:none;width:14px;height:14px;margin:-7px 0 0 -7px;
        border-radius:50%;border:3px solid #c8553d;animation:__demo-r .55s ease-out forwards}
      @keyframes __demo-r{to{transform:scale(3.6);opacity:0}}
      #__demo-caption{position:fixed;z-index:2147483645;left:50%;bottom:28px;transform:translateX(-50%);max-width:min(1000px,80vw);
        background:rgba(20,20,20,.86);color:#fff;font:500 19px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;
        padding:12px 22px;border-radius:10px;text-align:center;opacity:0;transition:opacity .25s;pointer-events:none}
      #__demo-caption.on{opacity:1}
      #__demo-hl{position:fixed;z-index:2147483644;pointer-events:none;border:3px solid #c8553d;border-radius:6px;
        box-shadow:0 0 0 9999px rgba(0,0,0,.18);transition:all .35s ease;opacity:0}
      #__demo-hl.on{opacity:1}`
    let hlEl: Element | null = null
    let pos = { x: -100, y: -100 }
    const ensure = () => {
      if (!document.body) return
      if (!document.getElementById("__demo-style")) {
        const s = document.createElement("style")
        s.id = "__demo-style"
        s.textContent = css
        document.head.appendChild(s)
      }
      for (const id of ["__demo-cursor", "__demo-caption", "__demo-hl"]) {
        if (document.getElementById(id)) continue
        const d = document.createElement("div")
        d.id = id
        if (id === "__demo-cursor")
          d.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`
        document.body.appendChild(d)
      }
      move(pos.x, pos.y)
    }
    const move = (x: number, y: number) => {
      pos = { x, y }
      const c = document.getElementById("__demo-cursor")
      if (c) c.style.transform = `translate(${x - 3}px,${y - 2}px)`
    }
    const placeHl = () => {
      const hl = document.getElementById("__demo-hl")
      if (!hl || !hlEl) return
      const r = hlEl.getBoundingClientRect()
      Object.assign(hl.style, { left: r.left - 6 + "px", top: r.top - 6 + "px", width: r.width + 12 + "px", height: r.height + 12 + "px" })
    }
    addEventListener("mousemove", (e) => { ensure(); move(e.clientX, e.clientY) }, true)
    addEventListener("mousedown", (e) => {
      const r = document.createElement("div")
      r.className = "__demo-ripple"
      r.style.left = e.clientX + "px"
      r.style.top = e.clientY + "px"
      document.body.appendChild(r)
      setTimeout(() => r.remove(), 700)
    }, true)
    addEventListener("scroll", placeHl, true)
    addEventListener("DOMContentLoaded", ensure)
    ;(window as any).__demo = {
      ensure,
      caption(text: string) {
        ensure()
        const c = document.getElementById("__demo-caption")!
        c.textContent = text
        c.classList.add("on")
      },
      highlight(el: Element) {
        ensure()
        hlEl = el
        placeHl()
        document.getElementById("__demo-hl")!.classList.add("on")
      },
      clear() {
        document.getElementById("__demo-caption")?.classList.remove("on")
        document.getElementById("__demo-hl")?.classList.remove("on")
        hlEl = null
      },
    }
  })
}
