/*! PageTweak Pro | Copyright (c) 2026 Laks Soni (Soniji) | MIT License | https://github.com/YOUR-USERNAME/pagetweak */
/* Responsive preview: renders a live snapshot of the page (with your edits) inside an iframe of the chosen
 * width, so real CSS media queries apply. The browser window is never resized. Click an element in the
 * preview to select the real element; edits made in the panel refresh the preview automatically. */
(() => {
  const PT = window.PT, ED = PT && PT.ed;
  if (!ED || ED.previewLoaded) return;
  ED.previewLoaded = true;
  const U = PT.util, h = ED.h;
  const DEV = { 375: ["Mobile", 812], 768: ["Tablet", 1024], 1280: ["Laptop", 800] };
  const pv = { open: false, w: 375, hgt: 812, scale: 1, name: "Mobile", el: null, sx: 0, sy: 0, loading: false, hovEl: null };
  ED.previewOpen = false;

  const build = () => {
    if (pv.el) return;
    const el = (pv.el = h("div")); el.id = "preview";
    el.innerHTML = `<div class="pv-stage"><div class="pv-bar"><b class="pv-t"></b><span class="pv-sub"></span>
      <input type="number" class="pv-w" min="240" max="1920" step="10" title="Type any width in px and press Enter">
      <button class="ibtn pv-r" title="Refresh preview">${ED.icon("reset", 14)}</button>
      <button class="btn c-red pv-x" title="Close preview (Esc)">${ED.icon("close", 14)}<span>Close</span></button></div>
      <div class="pv-wrap"><div class="pv-frame"><iframe sandbox="allow-same-origin" title="Responsive preview"></iframe><div class="pv-ov"></div></div></div></div>`;
    ED.root.insertBefore(el, ED.$("#layer").nextSibling);
    pv.stage = el.querySelector(".pv-stage"); pv.wrap = el.querySelector(".pv-wrap"); pv.frame = el.querySelector(".pv-frame");
    pv.iframe = el.querySelector("iframe"); pv.ov = el.querySelector(".pv-ov");
    el.querySelector(".pv-x").onclick = () => ED.closePreview();
    el.querySelector(".pv-r").onclick = () => refresh();
    const wi = el.querySelector(".pv-w");
    wi.addEventListener("keydown", (e) => { if (e.key === "Enter") { const v = parseInt(wi.value, 10); if (v >= 240) ED.openPreview(v); } e.stopPropagation(); });
    wi.addEventListener("change", () => { const v = parseInt(wi.value, 10); if (v >= 240) ED.openPreview(v); });
    pv.iframe.addEventListener("load", onLoad);
  };

  // area not covered by the tool column, panel and toolbar
  const area = () => {
    const bottom = ED.prefs.bar === "bottom", pr = ED.$("#panel").getBoundingClientRect();
    const x0 = 62, x1 = ED.prefs.hidden ? innerWidth - 10 : pr.left - 10, y0 = bottom ? 10 : 60, y1 = innerHeight - (bottom ? 62 : 44);
    return { x0, y0, w: Math.max(220, x1 - x0), h: Math.max(220, y1 - y0) };
  };
  const layout = () => {
    if (!pv.open) return;
    const a = area(), st = pv.stage;
    st.style.cssText = `left:${a.x0}px;top:${a.y0}px;width:${a.w}px;height:${a.h}px`;
    const s = Math.min(1, a.w / pv.w, (a.h - 44) / pv.hgt); pv.scale = s;
    pv.wrap.style.width = Math.round(pv.w * s) + "px"; pv.wrap.style.height = Math.round(pv.hgt * s) + "px";
    pv.frame.style.cssText = `width:${pv.w}px;height:${pv.hgt}px;transform:scale(${s});--s:${s}`;
    pv.el.querySelector(".pv-t").textContent = `${pv.name} · ${pv.w} × ${pv.hgt} px${s < 0.995 ? ` (shown at ${Math.round(s * 100)}%)` : ""}`;
    pv.el.querySelector(".pv-sub").textContent = "Live preview of your edits. Click an element to select it.";
    pv.el.querySelector(".pv-w").value = pv.w;
    draw();
  };
  ED.onLayout = layout;

  // ---- snapshot of the current DOM (styles included, scripts are not run in the sandboxed frame)
  const snapshot = () => {
    const root = document.documentElement, clone = root.cloneNode(true);
    const live = [...root.querySelectorAll("style")], copies = [...clone.querySelectorAll("style")];
    live.forEach((s, i) => { // CSS-in-JS libraries insert rules through the CSSOM, which outerHTML does not contain
      const c = copies[i]; if (!c || s.id === "pt-applied") return;
      try { if (s.sheet && s.sheet.cssRules.length && !(s.textContent || "").trim()) c.textContent = [...s.sheet.cssRules].map((r) => r.cssText).join("\n"); } catch (e) { /* cross-origin */ }
    });
    clone.querySelector("#pt-host")?.remove(); clone.querySelector("#pt-editor-style")?.remove();
    [clone, ...clone.querySelectorAll("[class]")].forEach((e) => { [...e.classList].filter((k) => /^pt-/.test(k)).forEach((k) => e.classList.remove(k)); });
    clone.style.removeProperty("--pt-cur");
    clone.querySelectorAll("[contenteditable]").forEach((e) => e.removeAttribute("contenteditable"));
    clone.querySelectorAll("iframe,embed,object").forEach((n) => ["src", "srcdoc", "data"].forEach((a) => n.removeAttribute(a)));
    clone.querySelectorAll("video,audio").forEach((n) => n.removeAttribute("autoplay"));
    // the snapshot is static: neutralise scripts and inline handlers (kept in place so element indexes still line up)
    clone.querySelectorAll("script").forEach((n) => { n.setAttribute("type", "text/plain"); ["src", "integrity", "nonce"].forEach((a) => n.removeAttribute(a)); });
    [clone, ...clone.querySelectorAll("*")].forEach((n) => [...n.attributes].forEach((a) => { if (/^on/i.test(a.name)) n.removeAttribute(a.name); }));
    clone.querySelectorAll('meta[http-equiv="refresh" i]').forEach((n) => n.remove());
    const head = clone.querySelector("head");
    if (head) {
      const base = document.createElement("base"); base.href = document.baseURI; head.prepend(base); // only shifts <head> children, never <body> paths
      const st = document.createElement("style"); st.textContent = "noscript{display:none!important}"; head.append(st);
      try { (document.adoptedStyleSheets || []).forEach((sh) => { const s2 = document.createElement("style"); s2.textContent = [...sh.cssRules].map((r) => r.cssText).join("\n"); head.append(s2); }); } catch (e) { /* ignore */ }
    }
    return "<!DOCTYPE html>" + clone.outerHTML;
  };

  // ---- element mapping between the real page and the snapshot (same structure, so child-index paths line up)
  const idxPath = (el, rootEl) => { const p = []; for (let n = el; n && n !== rootEl; n = n.parentElement) { const par = n.parentElement; if (!par) return null; p.unshift(Array.prototype.indexOf.call(par.children, n)); } return p; };
  const walk = (rootEl, path) => { let n = rootEl; for (const i of path) { n = n && n.children[i]; if (!n) return null; } return n; };
  const mapReal = (real, doc) => { const p = idxPath(real, document.documentElement); return !p || !p.length || p[0] === 0 ? null : walk(doc.documentElement, p); };
  const mapPv = (el, doc) => { const p = idxPath(el, doc.documentElement); return !p || !p.length || p[0] === 0 ? null : walk(document.documentElement, p); };

  const refresh = () => {
    if (!pv.open) return;
    try { const w = pv.iframe.contentWindow; if (w && pv.iframe.srcdoc) { pv.sx = w.scrollX; pv.sy = w.scrollY; } } catch (e) { /* ignore */ }
    pv.loading = true;
    try { pv.iframe.srcdoc = snapshot(); } catch (e) { ED.toast("Could not build the preview: " + e.message, "err"); pv.loading = false; }
  };
  const onLoad = () => {
    if (!pv.loading) return; pv.loading = false;
    const doc = pv.iframe.contentDocument, win = pv.iframe.contentWindow; if (!doc || !win) return;
    doc.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); const real = mapPv(e.target, doc); if (real) ED.select(real, e.shiftKey); else ED.toast("That part of the page can't be selected from the preview."); }, true);
    doc.addEventListener("submit", (e) => e.preventDefault(), true);
    doc.addEventListener("mousemove", (e) => { pv.hovEl = e.target; draw(); }, true);
    doc.addEventListener("mouseleave", () => { pv.hovEl = null; draw(); });
    doc.addEventListener("keydown", (e) => { if (e.key === "Escape") ED.closePreview(); }, true);
    win.addEventListener("scroll", draw, { passive: true });
    try { win.scrollTo(pv.sx || 0, pv.sy || 0); } catch (e) { /* ignore */ }
    draw();
  };
  const draw = () => {
    if (!pv.open || !pv.iframe) return;
    const doc = pv.iframe.contentDocument; if (!doc || !doc.documentElement || pv.loading) return;
    const box = (r, cls, tag) => `<div class="b ${cls}" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px">${tag ? `<span class="tag">${U.esc(tag)}</span>` : ""}</div>`;
    let o = "";
    if (pv.hovEl && pv.hovEl !== doc.documentElement && pv.hovEl.isConnected) o += box(pv.hovEl.getBoundingClientRect(), "hov", pv.hovEl.tagName.toLowerCase());
    ED.sel.forEach((real) => { const p = mapReal(real, doc); if (p) o += box(p.getBoundingClientRect(), "sel", U.label(real)); });
    pv.ov.innerHTML = o;
  };
  ED.onDraw = draw;

  const mark = () => ED.root.querySelectorAll("#vps button").forEach((b) => b.classList.toggle("on", pv.open && b.id === "vp" + pv.w));
  ED.openPreview = (w) => {
    build(); pv.w = Math.max(240, Math.min(1920, Math.round(w)));
    const d = DEV[pv.w]; pv.name = d ? d[0] : "Custom"; pv.hgt = d ? d[1] : 800;
    pv.open = ED.previewOpen = true; pv.el.classList.add("open"); layout(); refresh(); mark();
  };
  ED.togglePreview = (w) => { if (pv.open && pv.w === w) ED.closePreview(); else ED.openPreview(w); };
  ED.closePreview = () => {
    if (!pv.open) return;
    pv.open = ED.previewOpen = false; pv.el.classList.remove("open"); pv.iframe.removeAttribute("srcdoc"); pv.iframe.src = "about:blank"; pv.hovEl = null; mark();
  };
  const schedule = U.debounce(() => { if (pv.open) refresh(); }, 350);
  PT.on("change", schedule); PT.on("timetravel", schedule); PT.on("paused", schedule);
})();
