/*!
 * PageTweak Pro — Visual Website Editor
 * Created by Laks Soni (Soniji)
 * Copyright (c) 2026 Laks Soni (Soniji). All rights reserved under the MIT License (see LICENSE).
 * You may use and modify this code, but this copyright notice must be kept in all copies.
 */
/* PageTweak overlay + tools: selection, hover/measure overlays, the VisBug-style toolbar tools,
 * drag/resize with alignment guides, keyboard handling and page event capture. */
(() => {
  const PT = window.PT, ED = PT && PT.ed;
  if (!ED || ED.overlayLoaded) return;
  ED.overlayLoaded = true;
  const U = PT.util, h = ED.h;

  // [id, hotkey, name, hint]
  ED.TOOLS = [
    ["select", "Q", "Select", "Click to select · Shift+click adds · double-click edits text · [ ] , . navigate · hold Alt to measure."],
    ["guides", "G", "Guides", "Hover for edge guides. Select one element, then hover another to measure the gap."],
    ["inspector", "I", "Inspector", "Hover for computed styles. Click selects, Shift+click adds to the selection."],
    ["a11y", "A", "Accessibility", "Role, accessible name and contrast ratio of the hovered element."],
    ["move", "V", "Move", "Drag selected elements (snaps to neighbours) or use arrow keys. Shift = 10px."],
    ["margin", "M", "Margin", "↑ top · ↓ bottom · ← left · → right. Alt decreases, Shift = 10px."],
    ["padding", "P", "Padding", "↑ top · ↓ bottom · ← left · → right. Alt decreases, Shift = 10px."],
    ["align", "L", "Align", "Flexbox buttons in the side panel, or ←→ justify and ↑↓ align-items."],
    ["resize", "R", "Resize", "Drag the handles (Shift keeps proportions) or use ←→ width and ↑↓ height."],
    ["color", "H", "Hue", "←→ hue · ↑↓ saturation · Shift+↑↓ lightness."],
    ["shadow", "D", "Shadow", "←→ x · ↑↓ y · Shift+←→ blur · Shift+↑↓ spread · Alt+↑↓ opacity."],
    ["font", "F", "Font", "↑↓ size · ←→ weight · Shift+↑↓ line-height · Shift+←→ letter-spacing."],
    ["text", "T", "Edit text", "Click an element and type. Esc finishes."],
    ["search", "S", "Search", "Find elements by CSS selector or text, then style them all at once."],
    ["extract", "E", "Extract", "Download HTML / CSS, see colors, fonts and images, and export a JSON report."],
  ];
  const TOOL_COLOR = { select: "blue", guides: "yellow", inspector: "orange", a11y: "red", move: "green", margin: "red", padding: "yellow", align: "orange", resize: "green", color: "pink", shadow: "yellow", font: "orange", text: "green", search: "blue", extract: "pink" };
  const CURSORS = { move: "move", resize: "nwse-resize", text: "text", select: "default" };
  const TAB_FOR = { margin: "layout", padding: "layout", align: "layout", resize: "layout", font: "type", color: "style", shadow: "style", text: "content" };
  const ROLES = { a: "link", button: "button", img: "img", nav: "navigation", main: "main", header: "banner", footer: "contentinfo", input: "textbox", ul: "list", ol: "list", li: "listitem", form: "form", section: "region", aside: "complementary", table: "table", select: "combobox", textarea: "textbox", h1: "heading", h2: "heading", h3: "heading", h4: "heading", h5: "heading", h6: "heading" };
  const isOurs = (e) => e.composedPath().includes(ED.host);
  const getTr = (el) => { const v = getComputedStyle(el).translate; if (!v || v === "none") return { x: 0, y: 0 }; const p = v.split(/\s+/); return { x: parseFloat(p[0]) || 0, y: parseFloat(p[1]) || 0 }; };

  // ------------------------------------------------------------ editing helper for tools
  ED.editEach = (label, key, fn, state) => {
    ED.refreshSel(); const map = new Map();
    ED.sel.forEach((el) => { const s = ED.targetSel(el); if (!map.has(s)) { const p = fn(el); if (p) map.set(s, p); } });
    if (!map.size) return;
    for (const p of map.values()) for (const [k, v] of Object.entries(p)) if (v != null && v !== "" && !CSS.supports(k, String(v))) return;
    PT.setProps([...map.keys()], state || ED.state, (s) => map.get(s), { label, key, labels: ED.labels() });
    ED.draw(); ED.renderStatus(); ED.refreshMarks();
  };

  // ------------------------------------------------------------ selection
  ED.select = (el, add) => {
    let next; if (!ED._fromSearch) ED.querySel = null;
    if (Array.isArray(el)) next = el.filter((e) => e && !ED.isLocked(e));
    else if (!el || el === document.documentElement) next = [];
    else if (ED.isLocked(el)) { ED.toast("That element is locked. Unlock it from the Log tab or the Lock button."); return; }
    else if (add) next = ED.sel.includes(el) ? ED.sel.filter((x) => x !== el) : [...ED.sel, el];
    else next = [el];
    if (next.length === ED.sel.length && next.every((e, i) => e === ED.sel[i])) return;
    ED.sel = next; next.forEach((e) => ED.selKeys.set(e, U.cssPath(e))); ED.syncForce(); ED.renderPanel(); ED.syncColors(); ED.draw();
  };
  ED.nav = (dir) => {
    const cur = ED.sel[ED.sel.length - 1]; if (!cur) return;
    let n = null;
    if (dir === "parent") n = cur.parentElement && cur.parentElement !== document.documentElement ? cur.parentElement : null;
    else if (dir === "child") n = [...cur.children].find((c) => !ED.host.contains(c) && c.getBoundingClientRect().width) || null;
    else if (dir === "next") n = cur.nextElementSibling; else if (dir === "prev") n = cur.previousElementSibling;
    if (n) { n.scrollIntoView({ block: "nearest" }); ED.select(n); } else ED.toast("Nothing in that direction.");
  };
  ED.syncColors = () => {
    const el = ED.sel[0], $ = ED.$; if (!el) return;
    const cs = getComputedStyle(el), set = (id, c) => { const p = U.parseColor(c) || { r: 0, g: 0, b: 0, a: 1 }, i = $(id); i.value = U.hex6(p); i.parentElement.style.setProperty("--c", U.hex6(p)); };
    set("#fg", cs.color); set("#bg", U.parseColor(cs.backgroundColor) && U.parseColor(cs.backgroundColor).a > 0 ? cs.backgroundColor : "#ffffff"); set("#bd", cs.borderTopColor);
  };

  // ------------------------------------------------------------ drawing
  const box = (r, cls, tag) => `<div class="b ${cls}" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px">${tag ? `<span class="tag">${U.esc(tag)}</span>` : ""}</div>`;
  function ring(o, i, color) {
    const W = o.right - o.left, H = o.bottom - o.top, x1 = i.left - o.left, y1 = i.top - o.top, x2 = i.right - o.left, y2 = i.bottom - o.top;
    return `<div class="r" style="left:${o.left}px;top:${o.top}px;width:${W}px;height:${H}px;background:${color};clip-path:polygon(evenodd,0 0,${W}px 0,${W}px ${H}px,0 ${H}px,0 0,${x1}px ${y1}px,${x1}px ${y2}px,${x2}px ${y2}px,${x2}px ${y1}px,${x1}px ${y1}px)"></div>`;
  }
  const tip = (r, html) => {
    const w = 250, left = Math.max(8, Math.min(r.left, innerWidth - w - 8)); let top = r.bottom + 8; if (top > innerHeight - 170) top = Math.max(8, r.top - 170);
    return `<div class="tip" style="left:${left}px;top:${top}px;width:${w}px">${html}</div>`;
  };
  function measure(a, b) {
    let o = "";
    const lab = (x, y, t) => `<span class="ml-l" style="left:${x}px;top:${y}px">${Math.round(t)}</span>`;
    const hl = (x1, x2, y) => Math.abs(x2 - x1) < 1 ? "" : `<div class="ml" style="left:${Math.min(x1, x2)}px;top:${y}px;width:${Math.abs(x2 - x1)}px;height:1px"></div>` + lab((x1 + x2) / 2, y, Math.abs(x2 - x1));
    const vl = (y1, y2, x) => Math.abs(y2 - y1) < 1 ? "" : `<div class="ml" style="left:${x}px;top:${Math.min(y1, y2)}px;width:1px;height:${Math.abs(y2 - y1)}px"></div>` + lab(x, (y1 + y2) / 2, Math.abs(y2 - y1));
    const yo = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top), xo = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const ym = yo > 0 ? (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2 : (a.top + a.bottom) / 2;
    const xm = xo > 0 ? (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2 : (a.left + a.right) / 2;
    if (b.left >= a.right) o += hl(a.right, b.left, ym); else if (b.right <= a.left) o += hl(b.right, a.left, ym); else o += hl(a.left, b.left, ym) + hl(a.right, b.right, ym);
    if (b.top >= a.bottom) o += vl(a.bottom, b.top, xm); else if (b.bottom <= a.top) o += vl(b.bottom, a.top, xm); else o += vl(a.top, b.top, xm) + vl(a.bottom, b.bottom, xm);
    return o;
  }
  function inspectHTML(el) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const sw = (c) => { const p = U.parseColor(c); return !p || p.a === 0 ? "transparent" : `<i class="swd" style="background:${c}"></i>${U.hex6(p)}`; };
    return `<b>${U.esc(U.label(el))}</b> <small>${Math.round(r.width)}×${Math.round(r.height)}</small>
      <div>${U.esc(cs.fontFamily.split(",")[0].replace(/["']/g, ""))} · ${cs.fontSize} / ${cs.fontWeight}</div>
      <div>color ${sw(cs.color)}</div><div>bg ${sw(cs.backgroundColor)}</div>
      <div>margin ${U.esc(cs.margin)}</div><div>padding ${U.esc(cs.padding)}</div><div>display ${cs.display}</div>`;
  }
  function effBg(el) { for (; el; el = el.parentElement) { const p = U.parseColor(getComputedStyle(el).backgroundColor); if (p && p.a > 0.05) return p; } return { r: 255, g: 255, b: 255, a: 1 }; }
  function a11yHTML(el) {
    const cs = getComputedStyle(el), tg = el.tagName.toLowerCase();
    const role = el.getAttribute("role") || (tg === "a" && !el.hasAttribute("href") ? "" : ROLES[tg]) || "—";
    const name = el.getAttribute("aria-label") || el.getAttribute("alt") || (el.textContent || "").trim().slice(0, 40) || "—";
    const cr = U.contrast(U.parseColor(cs.color) || { r: 0, g: 0, b: 0 }, effBg(el)), fs = U.px(cs.fontSize), big = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700);
    const aa = cr >= (big ? 3 : 4.5), aaa = cr >= (big ? 4.5 : 7);
    return `<b>${U.esc(U.label(el))}</b><div>role: ${U.esc(role)}</div><div>name: ${U.esc(name)}</div><div>tabindex: ${el.hasAttribute("tabindex") ? el.getAttribute("tabindex") : "—"}</div>
      <div>contrast: <b>${cr.toFixed(2)}</b> <span class="${aa ? "ok" : "bad-t"}">AA ${aa ? "✓" : "✗"}</span> <span class="${aaa ? "ok" : "bad-t"}">AAA ${aaa ? "✓" : "✗"}</span></div>${tg === "img" && !el.hasAttribute("alt") ? `<div class="bad-t">✗ missing alt text</div>` : ""}`;
  }

  ED.draw = () => {
    if (!ED.on || !ED.root) return;
    let o = "";
    const t = ED.tool, hov = ED.hov && !ED.host.contains(ED.hov) && ED.hov.isConnected ? ED.hov : null;
    ED.refreshSel();
    if (ED.showMods && !PT.paused) {
      let n = 0;
      for (const sel of Object.keys(PT.rules)) {
        let els; try { els = document.querySelectorAll(sel); } catch (e) { continue; }
        for (const e of els) {
          if (n++ > 150) break; const r = e.getBoundingClientRect();
          if (r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) o += `<div class="dot" title="Edited" style="left:${r.left}px;top:${r.top}px"></div>`;
        }
      }
    }
    if (hov && !ED.sel.includes(hov)) { const r = hov.getBoundingClientRect(), lk = ED.isLocked(hov); o += box(r, lk ? "lock" : "hov", (lk ? "🔒 locked  " : "") + U.label(hov) + "  " + Math.round(r.width) + "×" + Math.round(r.height)); }
    ED.sel.forEach((el) => { const r = el.getBoundingClientRect(); o += box(r, "sel", U.label(el) + "  " + Math.round(r.width) + "×" + Math.round(r.height)); });
    if (t === "margin" || t === "padding" || (ED.tab === "layout" && ED.prefs && !ED.prefs.hidden && !ED.prefs.collapsed)) {
      ED.sel.forEach((el) => {
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el), g = (p) => U.px(cs.getPropertyValue(p));
        if (t !== "padding") o += ring({ left: r.left - g("margin-left"), top: r.top - g("margin-top"), right: r.right + g("margin-right"), bottom: r.bottom + g("margin-bottom") }, r, "rgba(255,159,26,.32)");
        if (t !== "margin") o += ring(r, { left: r.left + g("padding-left") + g("border-left-width"), top: r.top + g("padding-top") + g("border-top-width"), right: r.right - g("padding-right") - g("border-right-width"), bottom: r.bottom - g("padding-bottom") - g("border-bottom-width") }, "rgba(60,200,120,.38)");
      });
    }
    if (t === "guides") {
      const g = hov || ED.sel[0];
      if (g) { const r = g.getBoundingClientRect(); o += `<div class="gl" style="left:0;top:${r.top}px;width:100%;height:1px"></div><div class="gl" style="left:0;top:${r.bottom}px;width:100%;height:1px"></div><div class="gl" style="top:0;left:${r.left}px;height:100%;width:1px"></div><div class="gl" style="top:0;left:${r.right}px;height:100%;width:1px"></div>`; }
    }
    if ((t === "guides" || ED.alt) && ED.sel[0] && hov && hov !== ED.sel[0]) o += measure(ED.sel[0].getBoundingClientRect(), hov.getBoundingClientRect());
    (ED.guides || []).forEach((g) => { o += g.x !== undefined ? `<div class="snap" style="left:${g.x}px;top:0;width:1px;height:100%"></div>` : `<div class="snap" style="top:${g.y}px;left:0;height:1px;width:100%"></div>`; });
    const te = hov || ED.sel[0];
    if (te && t === "inspector") o += tip(te.getBoundingClientRect(), inspectHTML(te));
    if (te && t === "a11y") o += tip(te.getBoundingClientRect(), a11yHTML(te));
    if (t === "resize" && ED.sel[0]) {
      const r = ED.sel[0].getBoundingClientRect();
      [["e", r.right, r.top + r.height / 2, "ew-resize"], ["s", r.left + r.width / 2, r.bottom, "ns-resize"], ["se", r.right, r.bottom, "nwse-resize"]].forEach(([k, x, y, c]) => (o += `<div class="hd" data-h="${k}" style="left:${x}px;top:${y}px;cursor:${c}"></div>`));
    }
    ED.$("#layer").innerHTML = o;
    ED.onDraw && ED.onDraw();
  };

  // ------------------------------------------------------------ tools
  ED.setTool = (id) => {
    if (ED.editing) ED.editing.blur();
    ED.tool = id;
    ED.$("#bar").querySelectorAll("button").forEach((b) => b.classList.toggle("act", b.dataset.tool === id));
    document.documentElement.style.setProperty("--pt-cur", CURSORS[id] || "crosshair");
    if (TAB_FOR[id] && !ED.prefs.hidden) { ED.tab = TAB_FOR[id]; ED.renderTabs(); ED.renderBody(); }
    renderCtx(); ED.renderStatus(); ED.draw();
  };
  const ctx = () => ED.$("#ctx");
  function renderCtx() {
    const c = ctx(), t = ED.tool; c.style.display = ["align", "search", "extract"].includes(t) ? "block" : "none";
    if (t === "align") {
      const grp = (l, p, vals) => `<div class="g"><small>${l}</small>${vals.map((v) => `<button class="btn" data-p="${p}" data-v="${v}" style="margin:1px;padding:4px 7px">${v.replace("flex-", "").replace("space-", "")}</button>`).join("")}</div>`;
      c.innerHTML = `<b style="color:#fff">Flexbox</b><div class="note">Applies display:flex to the selection</div>` + grp("Direction", "flex-direction", ["row", "column"]) + grp("Justify", "justify-content", ["flex-start", "center", "flex-end", "space-between", "space-around"]) + grp("Align items", "align-items", ["flex-start", "center", "flex-end", "stretch"]) + grp("Wrap", "flex-wrap", ["nowrap", "wrap"]) + `<div class="g"><small>Gap (px)</small><input id="gap" type="number" min="0" value="0"></div>`;
    } else if (t === "search") {
      c.innerHTML = `<b style="color:#fff;font-size:14px">Search</b><div class="g"><input id="q" placeholder="Class, #id, selector or text…" value="${U.esc(ED._lastQuery || "")}"></div><div class="qinfo" id="qinfo"></div><div class="mrow2" id="qacts"></div><div id="qlist"></div>`;
      renderSearchResults(); setTimeout(() => ED.$("#q") && ED.$("#q").focus(), 0);
    } else if (t === "extract") renderExtract();
  }
  const flexFirst = () => (ED.sel[0] && !/flex|grid/.test(getComputedStyle(ED.sel[0]).display) ? { display: "flex" } : {});
  // ---- Search: class / id / CSS selector / text, with a results list the user can click through
  ED.searchResults = []; ED._lastQuery = ""; ED._lastRes = null;
  ED.findMatches = (q) => {
    q = q.trim(); if (!q) return { els: [], mode: "", selector: null, total: 0 };
    const keep = (els) => els.filter((e) => !ED.host.contains(e) && e !== document.documentElement && !ED.isLocked(e));
    const tryQ = (sel) => { try { return keep([...document.querySelectorAll(sel)]); } catch (e) { return []; } };
    const wrap = (els, mode, selector) => ({ els: els.slice(0, 300), mode, selector, total: els.length });
    let els = tryQ(q); if (els.length) return wrap(els, "CSS selector", q);
    if (/^[\w-]+$/.test(q)) {
      const esc = CSS.escape(q);
      for (const [sel, mode] of [[`.${esc}`, "class name"], [`#${esc}`, "id"], [`[class*="${q}" i]`, "class name containing it"], [`[id*="${q}" i]`, "id containing it"]]) { els = tryQ(sel); if (els.length) return wrap(els, mode, sel); }
    }
    const low = q.toLowerCase();
    els = keep([...document.body.querySelectorAll("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.toLowerCase().includes(low))));
    return wrap(els, "text on the page", null);
  };
  const ensurePanel = () => { if (ED.prefs.hidden || ED.prefs.collapsed) { ED.prefs.hidden = false; ED.prefs.collapsed = false; ED.applyPanelPos(); } };
  function renderSearchResults() {
    const info = ED.$("#qinfo"), list = ED.$("#qlist"), acts = ED.$("#qacts"); if (!info) return;
    const res = ED._lastRes, q = ED._lastQuery; list.innerHTML = ""; acts.innerHTML = "";
    if (!q) { info.innerHTML = "Type a <b>class</b> (card), an <b>#id</b>, any <b>CSS selector</b> (.btn, h2) or some <b>text</b> from the page."; return; }
    if (!res || !res.els.length) { info.innerHTML = `No matches for <b>${U.esc(q)}</b>. Try a class name, a selector such as <b>button</b>, or words that appear on the page.`; return; }
    const n = res.total;
    info.innerHTML = `<b style="color:#ffd60a">${n}</b> match${n === 1 ? "" : "es"} by <b>${U.esc(res.mode)}</b>${res.total > res.els.length ? ` (first ${res.els.length} listed)` : ""}, all selected. ` +
      (res.selector ? `Edits in the panel apply to <b>every match</b> as one CSS rule.` : `Edits apply to each match separately.`);
    const edit = h("button", "btn c-blue", ED.icon("select", 14) + "Edit all in panel"); edit.dataset.act = "selall";
    const clr = h("button", "btn", "Clear"); clr.dataset.act = "clearq"; acts.append(edit, clr);
    res.els.slice(0, 40).forEach((el, i) => {
      const t = (el.textContent || el.getAttribute("alt") || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 28);
      const row = h("div", "li qrow", `<span class="grow" title="Select and scroll to this match">${U.esc(U.label(el))}</span>${t ? `<small>${U.esc(t)}</small>` : ""}`); row.dataset.i = i; list.append(row);
    });
    ED.sc && ED.sc(acts);
  }
  function doSearch(q) {
    const res = ED.findMatches(q); ED._lastQuery = q.trim(); ED._lastRes = res; ED.searchResults = res.els;
    ED.querySel = res.els.length ? res.selector : null;
    ED._fromSearch = true; try { ED.select(res.els); } finally { ED._fromSearch = false; }
    ED.renderMode(); ED.renderStatus(); // the selection may be unchanged while the matching rule changed (e.g. "c" -> "card")
    if (res.els.length) {
      ensurePanel();
      const r = res.els[0].getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) res.els[0].scrollIntoView({ block: "center", behavior: "smooth" });
    }
    renderSearchResults();
  }
  ED.doSearch = doSearch;
  let xdata = null;
  function renderExtract() {
    const c = ctx(), colors = {}, fonts = {};
    [...document.querySelectorAll("body *")].slice(0, 4000).forEach((el) => {
      if (ED.host.contains(el)) return; const cs = getComputedStyle(el);
      [cs.color, cs.backgroundColor, cs.borderTopColor].forEach((col) => { const p = U.parseColor(col); if (p && p.a > 0) colors[U.hex6(p)] = (colors[U.hex6(p)] || 0) + 1; });
      const f = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim(); fonts[f] = (fonts[f] || 0) + 1;
    });
    const sorted = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]), imgs = new Set();
    document.querySelectorAll("img[src],video[poster]").forEach((e) => { const u = e.currentSrc || e.src || e.poster; if (u) imgs.add(new URL(u, location.href).href); });
    document.querySelectorAll("body *").forEach((e) => { const m = getComputedStyle(e).backgroundImage.match(/url\(["']?(.*?)["']?\)/); if (m && !m[1].startsWith("data:")) imgs.add(new URL(m[1], location.href).href); });
    const links = [...document.links].map((a) => a.href);
    xdata = { url: location.href, title: document.title, colors: sorted(colors), fonts: sorted(fonts), images: [...imgs], links, scripts: [...document.scripts].map((s) => s.src).filter(Boolean), stylesheets: [...document.styleSheets].map((s) => s.href).filter(Boolean) };
    c.innerHTML = `<b style="color:#fff">Extract</b><div class="g"><button class="btn" data-act="html">Download HTML</button> <button class="btn" data-act="css">Download CSS</button> <button class="btn" data-act="json">JSON report</button> <button class="btn" data-act="links">Copy links</button></div>
      <h4>Colors (${Object.keys(colors).length})</h4>${sorted(colors).slice(0, 48).map(([col, n]) => `<button class="swb" data-c="${col}" title="${col} ×${n} (click to copy)" style="background:${col}"></button>`).join("")}
      <h4>Fonts</h4>${sorted(fonts).map(([f, n]) => `<div>${U.esc(f)} <small style="color:#8b8d99">×${n}</small></div>`).join("")}
      <h4>Images (${imgs.size})</h4>${[...imgs].slice(0, 60).map((u) => `<div class="rowx"><img src="${U.esc(u)}"><a href="${U.esc(u)}" target="_blank" style="color:#8fb4ff">open</a></div>`).join("")}
      <h4>Page</h4><small style="color:#8b8d99">${links.length} links · ${document.scripts.length} scripts · ${document.styleSheets.length} stylesheets</small>`;
  }
  const allCSS = () => { let out = ""; for (const sh of document.styleSheets) { if (sh.ownerNode && sh.ownerNode.id === "pt-applied") continue; try { out += `/* ${sh.href || "inline"} */\n` + [...sh.cssRules].map((r) => r.cssText).join("\n") + "\n\n"; } catch (e) { out += `/* ${sh.href} — blocked by CORS, open the URL directly */\n\n`; } } return out; };

  // arrow-key tools
  const CYC = { j: ["flex-start", "center", "flex-end", "space-between", "space-around"], a: ["flex-start", "center", "flex-end", "stretch"] };
  ED.arrows = (e) => {
    const [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key], step = e.shiftKey ? 10 : 1, t = ED.tool;
    const tools = {
      move: (el) => { const p = getTr(el); return { translate: `${p.x + dx * step}px ${p.y + dy * step}px` }; },
      margin: (el) => spacing(el), padding: (el) => spacing(el),
      resize: (el) => { const cs = getComputedStyle(el), o = {}; if (dx) o.width = Math.max(0, U.px(cs.width) + dx * step) + "px"; if (dy) o.height = Math.max(0, U.px(cs.height) + dy * step) + "px"; return o; },
      align: (el) => { const cs = getComputedStyle(el), [prop, list] = dx ? ["justify-content", CYC.j] : ["align-items", CYC.a], i = list.indexOf(cs.getPropertyValue(prop)); return { ...(!/flex|grid/.test(cs.display) ? { display: "flex" } : {}), [prop]: list[(i + (dx || dy) + list.length) % list.length] }; },
      color: (el) => {
        const cs = getComputedStyle(el), bg = U.parseColor(cs.backgroundColor), prop = bg && bg.a > 0 ? "background-color" : "color", c = U.parseColor(cs.getPropertyValue(prop)) || { r: 0, g: 0, b: 0, a: 1 };
        let { h: hh, s, l } = U.rgb2hsl(c);
        if (e.shiftKey && dy) l = Math.min(100, Math.max(0, l - dy * 3)); else { hh = (hh + dx * 5 + 360) % 360; s = Math.min(100, Math.max(0, s - dy * 4)); }
        return { [prop]: `hsl(${hh} ${s}% ${l}% / ${+c.a.toFixed(2)})` };
      },
      shadow: (el) => {
        const s = U.parseShadow(getComputedStyle(el).boxShadow) || { inset: false, x: 0, y: 4, blur: 12, spread: 0, color: "rgba(0, 0, 0, 0.25)" }, c = U.parseColor(s.color) || { r: 0, g: 0, b: 0, a: 0.25 };
        if (e.altKey && dy) c.a = Math.min(1, Math.max(0, c.a - dy * 0.05)); else if (e.shiftKey) { s.blur = Math.max(0, s.blur + dx * 2); s.spread -= dy; } else { s.x += dx; s.y += dy; }
        s.color = U.fmtColor(c, "rgb"); return { "box-shadow": U.composeShadow(s) };
      },
      font: (el) => {
        const cs = getComputedStyle(el), fs = U.px(cs.fontSize), o = {};
        if (e.shiftKey) { if (dy) o["line-height"] = ((cs.lineHeight === "normal" ? 1.2 : U.px(cs.lineHeight) / fs) - dy * 0.1).toFixed(2); if (dx) o["letter-spacing"] = (cs.letterSpacing === "normal" ? 0 : U.px(cs.letterSpacing)) + dx * 0.5 + "px"; }
        else { if (dy) o["font-size"] = Math.max(1, fs - dy) + "px"; if (dx) o["font-weight"] = Math.min(900, Math.max(100, +cs.fontWeight + dx * 100)); }
        return o;
      },
    };
    function spacing(el) { const cs = getComputedStyle(el), side = dy < 0 ? "top" : dy > 0 ? "bottom" : dx < 0 ? "left" : "right", prop = `${t}-${side}`; let v = U.px(cs.getPropertyValue(prop)) + (e.altKey ? -1 : 1) * step; if (t === "padding") v = Math.max(0, v); return { [prop]: v + "px" }; }
    const fn = tools[t]; if (!fn) return false;
    ED.editEach(ED.TOOLS.find((x) => x[0] === t)[2], "k:" + t, fn); return true;
  };

  // ------------------------------------------------------------ drag (move / resize) with snapping
  let drag = null;
  function startDrag(kind, axis, e) {
    drag = { kind, axis, sx: e.clientX, sy: e.clientY, key: "drag" + Date.now(), items: ED.sel.map((el) => { const cs = getComputedStyle(el); return { el, tr: getTr(el), w: U.px(cs.width), h: U.px(cs.height), r: el.getBoundingClientRect() }; }) };
    if (kind === "move") {
      const p = ED.sel[0].parentElement, lines = { x: [], y: [] };
      if (p) { [p, ...[...p.children].filter((c) => !ED.sel.includes(c) && !ED.host.contains(c)).slice(0, 60)].forEach((c) => { const r = c.getBoundingClientRect(); if (!r.width && !r.height) return; lines.x.push(r.left, r.left + r.width / 2, r.right); lines.y.push(r.top, r.top + r.height / 2, r.bottom); }); }
      drag.lines = lines;
    }
  }
  function onDrag(e) {
    let dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; ED.guides = [];
    if (drag.kind === "move") {
      const r = drag.items[0].r, snap = (cands, lines, d) => { let best = null; cands.forEach((c) => lines.forEach((l) => { const diff = l - (c + d); if (Math.abs(diff) <= 6 && (best === null || Math.abs(diff) < Math.abs(best.diff))) best = { diff, l }; })); return best; };
      if (!e.altKey) {
        const sx = snap([r.left, r.left + r.width / 2, r.right], drag.lines.x, dx), sy = snap([r.top, r.top + r.height / 2, r.bottom], drag.lines.y, dy);
        if (sx) { dx += sx.diff; ED.guides.push({ x: sx.l }); } if (sy) { dy += sy.diff; ED.guides.push({ y: sy.l }); }
      }
      ED.editEach("Move element", drag.key, (el) => { const it = drag.items.find((i) => i.el === el); return it && { translate: `${Math.round(it.tr.x + dx)}px ${Math.round(it.tr.y + dy)}px` }; });
    } else {
      ED.editEach("Resize element", drag.key, (el) => {
        const it = drag.items.find((i) => i.el === el); if (!it) return null; const o = {}; let w = it.w + dx, hh = it.h + dy;
        if (drag.axis === "se" && e.shiftKey && it.w) { const k = it.h / it.w; hh = w * k; }
        if (drag.axis.includes("e")) o.width = Math.max(0, Math.round(w)) + "px"; if (drag.axis.includes("s")) o.height = Math.max(0, Math.round(hh)) + "px"; return o;
      });
    }
    ED.draw();
  }

  // ------------------------------------------------------------ page events
  const pick = (t) => (t && t !== document.documentElement && t.nodeType === 1 ? t : null);
  const page = {
    mousemove(e) {
      ED.alt = e.altKey;
      if (isOurs(e)) { if (ED.hov) { ED.hov = null; ED.draw(); } return; }
      if (drag) return onDrag(e);
      ED.hov = pick(e.target); ED.draw();
    },
    mousedown(e) {
      if (isOurs(e)) return;
      if (ED.editing && ED.editing.contains(e.target)) return;
      e.stopPropagation();
      if (ED.tool !== "move" && ED.tool !== "resize") return;
      e.preventDefault();
      const t = pick(e.target); if (!t || ED.isLocked(t)) return;
      if (!ED.sel.some((s) => s.contains(t))) ED.select(t, e.shiftKey);
      if (ED.tool === "move" || ED.tool === "resize") startDrag(ED.tool, "se", e);
    },
    mouseup(e) { if (!isOurs(e)) e.stopPropagation(); if (drag) { drag = null; ED.guides = []; ED.renderBody(); ED.draw(); } },
    click(e) {
      if (isOurs(e)) return;
      e.preventDefault();
      if (ED.editing && ED.editing.contains(e.target)) return;
      e.stopPropagation();
      if (ED.tool === "move" || ED.tool === "resize") return;
      const t = pick(e.target); if (!t) return;
      if (ED.tool === "text") { if (ED.isLocked(t)) return ED.toast("That element is locked."); ED.select(t); return ED.startEdit(t); }
      ED.select(t, e.shiftKey);
    },
    dblclick(e) {
      if (isOurs(e)) return; e.preventDefault(); e.stopPropagation();
      const t = pick(e.target); if (!t || ED.isLocked(t) || (ED.editing && ED.editing.contains(t))) return;
      ED.select(t); ED.startEdit(t);
    },
    keydown(e) {
      const t0 = e.composedPath()[0];
      if (t0 && /^(INPUT|TEXTAREA|SELECT)$/.test(t0.tagName)) { if (e.key === "Escape" && ED.closeModal) ED.closeModal(); return; }
      if (e.key === "Escape" && ED.closeModal) { e.preventDefault(); return ED.closeModal(); }
      if (e.key === "Escape" && ED.previewOpen) { e.preventDefault(); return ED.closePreview(); }
      if (ED.editing) { if (e.key === "Escape") { e.preventDefault(); ED.editing.blur(); } return; }
      const k = e.key, mod = e.ctrlKey || e.metaKey;
      if (e.key === "Alt") { ED.alt = true; ED.draw(); }
      if (mod) {
        const kl = k.toLowerCase();
        if (kl === "z") { e.preventDefault(); e.stopPropagation(); e.shiftKey ? PT.redo() : PT.undo(); }
        else if (kl === "y") { e.preventDefault(); e.stopPropagation(); PT.redo(); }
        else if (kl === "s") { e.preventDefault(); e.stopPropagation(); ED.saveFlow(); }
        else if (kl === "d") { e.preventDefault(); e.stopPropagation(); ED.duplicate(); }
        return;
      }
      if (k === "Escape") return ED.select(null);
      if ((k === "Delete" || k === "Backspace") && ED.sel.length) { e.preventDefault(); e.stopPropagation(); return ED.removeSel(); }
      if (k.startsWith("Arrow") && ED.sel.length) { if (ED.arrows(e)) { e.preventDefault(); e.stopPropagation(); } return; }
      if (e.altKey) return;
      const nav = { "[": "parent", "]": "child", ",": "prev", ".": "next" }[k];
      if (nav) { e.preventDefault(); e.stopPropagation(); return ED.nav(nav); }
      if (k === "?") { e.preventDefault(); return ED.openHelp(); }
      if (k.toLowerCase() === "k" && ED.sel.length) { e.preventDefault(); return ED.toggleLock(); }
      const hot = ED.TOOLS.find((x) => x[1].toLowerCase() === k.toLowerCase());
      if (hot) { e.preventDefault(); e.stopPropagation(); ED.setTool(hot[0]); }
    },
    keyup(e) { if (e.key === "Alt") { ED.alt = false; ED.draw(); } },
  };
  const redraw = () => ED.draw();
  const beforeUnload = (e) => { if (PT.dirty) { e.preventDefault(); e.returnValue = ""; } };

  ED.attach = () => {
    const $ = ED.$;
    if (!ED.wired) {
      ED.wired = true;
      const bar = $("#tbtns");
      ED.TOOLS.forEach(([id, key, name, hint]) => {
        const b = h("button", "tool c-" + TOOL_COLOR[id], ED.icon(id)); b.dataset.tool = id; b.dataset.tipTitle = name; b.dataset.tipKey = key; b.dataset.tipText = hint; b.setAttribute("aria-label", `${name} (${key})`); b.onclick = () => ED.setTool(id); bar.append(b);
      });
      $("#layer").addEventListener("mousedown", (e) => { const t = e.target.closest && e.target.closest("[data-h]"); if (t && ED.sel[0]) { e.preventDefault(); e.stopPropagation(); startDrag("resize", t.dataset.h, e); } });
      const c = ctx();
      c.addEventListener("click", (e) => {
        const row = e.target.closest(".qrow");
        if (row) { const el = ED.searchResults[+row.dataset.i]; if (el && el.isConnected) { ED.select(el); el.scrollIntoView({ block: "center", behavior: "smooth" }); } return; }
        const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.act === "selall" && ED.searchResults.length) { ED.querySel = ED._lastRes && ED._lastRes.selector; ED._fromSearch = true; try { ED.select(ED.searchResults); } finally { ED._fromSearch = false; ED.renderPanel(); } ensurePanel(); return; }
        if (b.dataset.act === "clearq") { const q = ED.$("#q"); if (q) q.value = ""; ED._lastQuery = ""; ED._lastRes = null; ED.searchResults = []; ED.querySel = null; ED.select(null); renderSearchResults(); return; }
        if (b.dataset.p && ED.sel.length) ED.set({ [b.dataset.p]: b.dataset.v, ...flexFirst() }, "Flexbox", "al:" + b.dataset.p);
        const a = b.dataset.act;
        if (a === "html") PT.download(location.hostname + ".html", PT.cleanHTML(), "text/html");
        if (a === "css") PT.download(location.hostname + ".css", allCSS(), "text/css");
        if (a === "json") PT.download(location.hostname + ".json", JSON.stringify(xdata, null, 2), "application/json");
        if (a === "links") PT.copy(xdata.links.join("\n")).then(() => ED.toast("Links copied."));
        if (b.dataset.c) PT.copy(b.dataset.c).then(() => ED.toast("Copied " + b.dataset.c));
      });
      c.addEventListener("mouseover", (e) => { const row = e.target.closest(".qrow"); if (row) { ED.hov = ED.searchResults[+row.dataset.i] || null; ED.draw(); } });
      c.addEventListener("mouseleave", () => { ED.hov = null; ED.draw(); });
      c.addEventListener("input", (e) => {
        if (e.target.id === "gap" && ED.sel.length) ED.set({ gap: e.target.value + "px", ...flexFirst() }, "Gap", "al:gap");
        if (e.target.id === "q") doSearch(e.target.value);
      });
      const col = (id, fn, label) => $(id).addEventListener("input", (e) => { if (!ED.sel.length) return; fn(e.target.value); e.target.parentElement.style.setProperty("--c", e.target.value); ED.draw(); }, false);
      col("#fg", (v) => ED.set({ color: v }, "Text color", "circ:fg")); col("#bg", (v) => ED.set({ "background-color": v }, "Background color", "circ:bg"));
      col("#bd", (v) => ED.set(U.px(getComputedStyle(ED.sel[0]).borderTopWidth) ? { "border-color": v } : { "border-width": "1px", "border-style": "solid", "border-color": v }, "Border color", "circ:bd"));
    }
    Object.keys(page).forEach((t) => addEventListener(t, page[t], true));
    ["pointerdown", "pointerup", "auxclick"].forEach((t) => addEventListener(t, ED.swallow = (e) => { if (!isOurs(e)) e.stopPropagation(); }, true));
    addEventListener("scroll", redraw, true); addEventListener("resize", redraw); addEventListener("beforeunload", beforeUnload);
    ED.timer = setInterval(ED.draw, 250);
  };
  ED.detach = () => {
    Object.keys(page).forEach((t) => removeEventListener(t, page[t], true));
    ["pointerdown", "pointerup", "auxclick"].forEach((t) => removeEventListener(t, ED.swallow, true));
    removeEventListener("scroll", redraw, true); removeEventListener("resize", redraw); removeEventListener("beforeunload", beforeUnload);
    clearInterval(ED.timer);
  };
})();
