/*!
 * PageTweak Pro — Visual Website Editor
 * Created by Laks Soni (Soniji)
 * Copyright (c) 2026 Laks Soni (Soniji). All rights reserved under the MIT License (see LICENSE).
 * You may use and modify this code, but this copyright notice must be kept in all copies.
 */
/* PageTweak panels: the seven tabs plus the Save / Export / Help dialogs. */
(() => {
  const PT = window.PT, ED = PT && PT.ed;
  if (!ED || ED.panelsLoaded) return;
  ED.panelsLoaded = true;
  const U = PT.util, h = ED.h, P = (ED.panels = {});
  const frag = (...n) => { const f = document.createDocumentFragment(); n.flat().filter(Boolean).forEach((x) => f.append(x)); return f; };
  const WEIGHTS = [["100", "100 Thin"], ["200", "200 Extra light"], ["300", "300 Light"], ["400", "400 Regular"], ["500", "500 Medium"], ["600", "600 Semibold"], ["700", "700 Bold"], ["800", "800 Extra bold"], ["900", "900 Black"]];
  const BASE_FONTS = ["system-ui", "Arial", "Helvetica", "Verdana", "Tahoma", "Trebuchet MS", "Georgia", "Times New Roman", "Garamond", "Palatino", "Courier New", "monospace", "serif", "sans-serif"];
  let pageFonts = null;
  const getPageFonts = () => {
    if (pageFonts) return pageFonts;
    const s = new Set();
    [...document.querySelectorAll("body *")].slice(0, 1500).forEach((e) => { if (!ED.host.contains(e)) s.add(getComputedStyle(e).fontFamily.split(",")[0].replace(/["']/g, "").trim()); });
    return (pageFonts = [...s].filter(Boolean));
  };

  // ------------------------------------------------------------ Layout
  P.layout = () => {
    const el = ED.sel[0], cs = getComputedStyle(el), disp = cs.display, isFlex = /flex/.test(disp), isGrid = /grid/.test(disp);
    const pd = el.parentElement ? getComputedStyle(el.parentElement).display : "";
    const out = [];
    out.push(ED.section("Size",
      ED.row("Width", "width", ED.num("width", { label: "Width", min: 0 })), ED.row("Height", "height", ED.num("height", { label: "Height", min: 0 })),
      ED.row("Min width", "min-width", ED.num("min-width", { label: "Min width", min: 0 })), ED.row("Min height", "min-height", ED.num("min-height", { label: "Min height", min: 0 })),
      ED.row("Max width", "max-width", ED.num("max-width", { label: "Max width", min: 0, ph: "none" })), ED.row("Max height", "max-height", ED.num("max-height", { label: "Max height", min: 0, ph: "none" })),
      ED.row("Box sizing", "box-sizing", ED.dd("box-sizing", [["content-box", "Content box"], ["border-box", "Border box (includes padding)"]]), "Whether width/height include padding and border")));
    out.push(ED.section("Spacing", ED.box("margin"), ED.box("padding")));
    out.push(ED.section("Display", ED.row("Display", "display", ED.dd("display", ["block", "inline", "inline-block", "flex", "inline-flex", "grid", "inline-grid", "none", "contents"], { after: () => ED.renderBody() }))));
    if (isFlex) {
      out.push(ED.section("Flexbox",
        ED.row("Direction", "flex-direction", ED.dd("flex-direction", [["row", "Row →"], ["row-reverse", "Row reversed ←"], ["column", "Column ↓"], ["column-reverse", "Column reversed ↑"]])),
        ED.row("Wrap", "flex-wrap", ED.seg("flex-wrap", [["nowrap", "No wrap"], ["wrap", "Wrap"], ["wrap-reverse", "Reverse"]])),
        ED.row("Justify", "justify-content", ED.dd("justify-content", [["flex-start", "Start"], ["center", "Center"], ["flex-end", "End"], ["space-between", "Space between"], ["space-around", "Space around"], ["space-evenly", "Space evenly"]]), "Distribute items along the main axis"),
        ED.row("Align items", "align-items", ED.dd("align-items", [["stretch", "Stretch"], ["flex-start", "Start"], ["center", "Center"], ["flex-end", "End"], ["baseline", "Baseline"]]), "Align items on the cross axis"),
        ED.row("Align lines", "align-content", ED.dd("align-content", [["normal", "Normal"], ["flex-start", "Start"], ["center", "Center"], ["flex-end", "End"], ["space-between", "Space between"], ["stretch", "Stretch"]])),
        ED.row("Gap", ["gap"], ED.num("gap", { label: "Gap", min: 0, units: ["px", "em", "rem", "%"], readAs: "row-gap" }))));
    }
    if (isGrid) {
      out.push(ED.section("Grid",
        ED.row("Columns", "grid-template-columns", ED.text("grid-template-columns", { label: "Grid columns", ph: "repeat(3, 1fr)", list: ["repeat(2, 1fr)", "repeat(3, 1fr)", "repeat(4, 1fr)", "1fr 2fr", "repeat(auto-fit, minmax(200px, 1fr))"] }), "Column track sizes, e.g. repeat(3, 1fr)"),
        ED.row("Rows", "grid-template-rows", ED.text("grid-template-rows", { label: "Grid rows", ph: "auto", list: ["auto", "repeat(2, 1fr)", "100px 1fr"] })),
        ED.row("Gap", "gap", ED.num("gap", { label: "Gap", min: 0, units: ["px", "em", "rem", "%"], readAs: "row-gap" })),
        ED.row("Justify", "justify-items", ED.dd("justify-items", ["normal", "start", "center", "end", "stretch"])),
        ED.row("Align items", "align-items", ED.dd("align-items", ["normal", "start", "center", "end", "stretch"])),
        ED.row("Auto flow", "grid-auto-flow", ED.dd("grid-auto-flow", ["row", "column", "dense", "row dense", "column dense"]))));
    }
    if (!isFlex && !isGrid) {
      const n = h("div"); n.append(ED.note("Flexbox and Grid controls appear when Display is flex or grid."));
      const b1 = h("button", "btn c-blue", "Make flex"), b2 = h("button", "btn c-orange", "Make grid"), row = h("div", "mrow2"); b1.dataset.scl = ""; b2.dataset.scl = "";
      b1.onclick = () => { ED.set({ display: "flex" }, "Display", "p:display"); ED.renderBody(); }; b2.onclick = () => { ED.set({ display: "grid" }, "Display", "p:display"); ED.renderBody(); };
      row.append(b1, b2); n.append(row); out.push(ED.section("Flexbox & Grid", n));
    }
    if (/flex/.test(pd)) out.push(ED.section("Flex item",
      ED.row("Grow", "flex-grow", ED.num("flex-grow", { units: [], label: "Flex grow", min: 0 })), ED.row("Shrink", "flex-shrink", ED.num("flex-shrink", { units: [], label: "Flex shrink", min: 0 })),
      ED.row("Basis", "flex-basis", ED.num("flex-basis", { label: "Flex basis" })), ED.row("Align self", "align-self", ED.dd("align-self", ["auto", "flex-start", "center", "flex-end", "stretch"])),
      ED.row("Order", "order", ED.num("order", { units: [], label: "Order" }))));
    if (/grid/.test(pd)) out.push(ED.section("Grid item", ED.row("Column", "grid-column", ED.text("grid-column", { ph: "1 / span 2" })), ED.row("Row", "grid-row", ED.text("grid-row", { ph: "1 / span 2" })), ED.row("Align self", "align-self", ED.dd("align-self", ["auto", "start", "center", "end", "stretch"]))));
    const pos = cs.position, offs = ["top", "right", "bottom", "left"].map((s) => ED.row(s[0].toUpperCase() + s.slice(1), s, ED.num(s, { label: s, ph: "auto" })));
    out.push(ED.section("Position",
      ED.row("Position", "position", ED.dd("position", ["static", "relative", "absolute", "fixed", "sticky"], { after: () => ED.renderBody() }), "How the element is placed. Absolute/fixed remove it from the normal flow."),
      pos === "static" ? ED.note("Offsets (top/right/bottom/left) only work when Position is not static.") : offs,
      ED.row("Z-index", "z-index", ED.num("z-index", { units: [], label: "Z-index", ph: "auto" }), "Stacking order (higher is on top)"),
      ED.row("Overflow", "overflow", ED.dd("overflow", ["visible", "hidden", "scroll", "auto", "clip"], { readAs: "overflow-x" }), "What happens to content that doesn't fit")));
    return frag(out);
  };

  // ------------------------------------------------------------ Text
  P.type = () => {
    const fam = ED.text("font-family", { label: "Font family", ph: "Choose or type a font", list: [...new Set([...getPageFonts(), ...BASE_FONTS])] });
    return frag(
      ED.section("Font",
        ED.row("Family", "font-family", fam, "Pick a font installed on this device or already used by the page, or type any font name. Web fonts can't be loaded from here."),
        ED.row("Size", "font-size", ED.num("font-size", { label: "Font size", min: 1, units: ["px", "em", "rem", "%", "vw"] })),
        ED.row("Weight", "font-weight", ED.dd("font-weight", WEIGHTS)),
        ED.row("Style", "font-style", ED.seg("font-style", [["normal", "Normal"], ["italic", "Italic"]])),
        ED.row("Color", "color", ED.color("color", { label: "Text color" }))),
      ED.section("Spacing",
        ED.row("Line height", "line-height", ED.num("line-height", { label: "Line height", min: 0, units: ["px", "em", "%"], ph: "normal" })),
        ED.row("Letter", "letter-spacing", ED.num("letter-spacing", { label: "Letter spacing", units: ["px", "em"], step: 0.5, ph: "normal" })),
        ED.row("Word", "word-spacing", ED.num("word-spacing", { label: "Word spacing", units: ["px", "em"], ph: "normal" }))),
      ED.section("Style",
        ED.row("Align", "text-align", ED.seg("text-align", [["left", "Left"], ["center", "Center"], ["right", "Right"], ["justify", "Justify"]], { readAs: "text-align" })),
        ED.row("Decoration", "text-decoration-line", ED.seg("text-decoration-line", [["none", "None"], ["underline", "Underline"], ["line-through", "Strike"]])),
        ED.row("Transform", "text-transform", ED.seg("text-transform", [["none", "Aa"], ["uppercase", "AA", "UPPERCASE"], ["lowercase", "aa", "lowercase"], ["capitalize", "Ab", "Capitalize"]]))));
  };

  // ------------------------------------------------------------ Style
  P.style = () => {
    const bw = ED.num("border-width", { label: "Border width", min: 0, units: ["px"], readAs: "border-top-width", also: (v) => (ED.cur("border-style", "border-top-style") === "none" && parseFloat(v) > 0 ? { "border-style": "solid" } : {}) });
    return frag(
      ED.section("Background", ED.row("Color", "background-color", ED.color("background-color", { label: "Background color" })), ED.gradientCtl(), ED.bgImageCtl()),
      ED.section("Border",
        ED.row("Width", "border-width", bw), ED.row("Style", "border-style", ED.dd("border-style", ["none", "solid", "dashed", "dotted", "double"], { readAs: "border-top-style" })),
        ED.row("Color", "border-color", ED.color("border-color", { label: "Border color", readAs: "border-top-color" })), ED.corners()),
      ED.section("Shadow & opacity", ED.shadowCtl(),
        ED.row("Opacity", "opacity", ED.slider("opacity", { min: 0, max: 100, scale: 100, def: 100, off: 100, unit: "", label: "Opacity" }), "0 = invisible, 100 = fully visible"),
        ED.row("Visibility", "visibility", ED.dd("visibility", [["visible", "Visible"], ["hidden", "Hidden (keeps space)"], ["collapse", "Collapse"]]))),
      ED.section("Filters", ED.filterCtl(), ED.backdropCtl(), ED.row("Blend", "mix-blend-mode", ED.dd("mix-blend-mode", ["normal", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "difference"]))));
  };

  // ------------------------------------------------------------ Effects
  P.fx = () => frag(
    ED.section("Hover & states", ED.hoverPresets(), ED.note("Use the Hover / Active / Focus switch at the top of the panel to style those states with any control.")),
    ED.section("Transition", ED.transitionCtl()), ED.section("Transform", ED.transformCtl()),
    ED.section("Animation", ED.animationCtl()), ED.section("Blur", ED.filterCtl(["blur"], "Blur effect")));

  // ------------------------------------------------------------ Content
  const setAttrs = (el, attrs, label) => {
    const sel = ED.pathSel(el);
    PT.commit(label, "attr:" + Object.keys(attrs).join(","), [sel], (r) => {
      r.label = U.label(el); r.attrs = r.attrs || {};
      Object.entries(attrs).forEach(([k, v]) => { if (v === undefined) delete r.attrs[k]; else r.attrs[k] = v; });
      if (!Object.keys(r.attrs).length) delete r.attrs;
    });
  };
  P.content = () => {
    const el = ED.sel[0], tag = el.tagName, sel = ED.pathSel(el), out = [];
    if (!/^(IMG|VIDEO|INPUT|SELECT|TEXTAREA|IFRAME|CANVAS|HR|BR)$/i.test(tag) && !(el instanceof SVGElement)) {
      const leaf = el.children.length === 0, ta = h("textarea"); ta.value = leaf ? el.textContent : el.innerHTML; ta.style.height = "90px"; ta.spellcheck = false;
      ta.oninput = U.debounce(() => PT.setHTML([sel], leaf ? U.esc(ta.value).replace(/\n/g, "<br>") : ta.value, { label: "Edit text", key: "txt:" + sel, labels: { [sel]: U.label(el) } }), 250);
      const eb = h("button", "btn", ED.icon("text", 14) + "Edit on the page"); eb.title = "Type directly on the page (or double-click the text)"; eb.onclick = () => ED.startEdit(el);
      const sec = ED.section(leaf ? "Text" : "Text & inline HTML", leaf ? null : ED.note("This element contains other elements, so this is its inner HTML. Scripts and event handlers are removed."), ta);
      sec.querySelector(".sbody").append(eb); out.push(sec);
    }
    if (tag === "IMG") {
      const src = h("input"); src.spellcheck = false; const cs = el.getAttribute("src") || ""; src.value = cs.startsWith("data:") ? "(uploaded image)" : cs; src.placeholder = "https://…/image.jpg";
      src.onchange = () => { const v = src.value.trim(); if (v && v !== "(uploaded image)") { setAttrs(el, { src: v, srcset: null }, "Change image"); ED.toast("Image source changed."); ED.draw(); } };
      const up = h("button", "btn", ED.icon("image", 14) + "Upload image…"), file = h("input"); file.type = "file"; file.accept = "image/*"; file.style.display = "none";
      up.onclick = () => file.click();
      file.onchange = async () => { try { const d = await ED.readImage(file.files[0]); setAttrs(el, { src: d, srcset: null }, "Replace image"); ED.toast("Image replaced (stored in your browser, shrunk to fit).", "good"); ED.renderBody(); } catch (e) { ED.toast(e.message, "err"); } };
      const alt = h("input"); alt.value = el.getAttribute("alt") || ""; alt.placeholder = "Describe the image"; alt.oninput = U.debounce(() => setAttrs(el, { alt: alt.value }, "Edit alt text"), 250);
      const rowb = h("div", "mrow2"); rowb.append(up, file);
      out.push(ED.section("Image", ED.row("Source", [], src), rowb, ED.row("Alt text", [], alt, "Shown to screen readers and when the image fails to load"),
        el.parentElement && el.parentElement.tagName === "PICTURE" ? ED.note("This image sits inside a <picture>; the browser may still prefer its <source> variants at some sizes.", true) : null,
        ED.row("Fit", "object-fit", ED.dd("object-fit", ["fill", "cover", "contain", "none", "scale-down"]), "How the image fills its box"),
        ED.row("Position", "object-position", ED.dd("object-position", [["50% 50%", "Center"], ["50% 0%", "Top"], ["50% 100%", "Bottom"], ["0% 50%", "Left"], ["100% 50%", "Right"]])),
        ED.row("Width", "width", ED.num("width", { label: "Image width", min: 0 })), ED.row("Height", "height", ED.num("height", { label: "Image height", min: 0 }))));
    }
    if (tag === "A") {
      const href = h("input"); href.spellcheck = false; href.value = el.getAttribute("href") || ""; href.oninput = U.debounce(() => setAttrs(el, { href: href.value }, "Edit link"), 300);
      const tg = h("select"); [["", "Same tab"], ["_blank", "New tab"]].forEach(([v, l]) => tg.append(new Option(l, v, false, (el.getAttribute("target") || "") === v)));
      tg.onchange = () => setAttrs(el, { target: tg.value || null }, "Link target");
      out.push(ED.section("Link", ED.row("URL", [], href, "Where the link goes"), ED.row("Open in", [], tg)));
    }
    if (/^(INPUT|TEXTAREA)$/.test(tag) && !["checkbox", "radio", "file"].includes(el.type)) {
      const ph = h("input"); ph.value = el.getAttribute("placeholder") || ""; ph.oninput = U.debounce(() => setAttrs(el, { placeholder: ph.value }, "Edit placeholder"), 250);
      const rows = [ED.row("Placeholder", [], ph)];
      if (tag === "INPUT" && /^(submit|button|reset)$/.test(el.type)) { const v = h("input"); v.value = el.getAttribute("value") || ""; v.oninput = U.debounce(() => setAttrs(el, { value: v.value }, "Edit button label"), 250); rows.push(ED.row("Label", [], v)); }
      out.push(ED.section("Input", rows));
    }
    const mk = (icon, text, title, fn, cls = "") => { const b = h("button", "btn " + cls, ED.icon(icon, 14) + text); b.title = title; b.onclick = fn; return b; };
    const hidden = getComputedStyle(el).visibility === "hidden", acts = h("div", "mrow2");
    acts.append(
      mk("copy", "Duplicate", "Live-only copy next to this element", () => ED.duplicate()),
      mk(hidden ? "eye" : "eyeoff", hidden ? "Show" : "Hide", "Toggle visibility (keeps its space)", () => ED.toggleHidden()),
      mk("trash", "Remove", "Hide with display:none", () => ED.removeSel(), "danger"),
      mk("chevU", "Parent", "Select parent  [", () => ED.nav("parent")), mk("chevD", "Child", "Select first child  ]", () => ED.nav("child")),
      mk("copy", "Selector", "Copy a CSS selector for this element", async () => ED.toast((await PT.copy(sel)) ? "Selector copied." : "Copy failed.")));
    out.push(ED.section("Element", acts, ED.note(`<code>${U.esc(sel)}</code>`)));
    return frag(out);
  };

  // ------------------------------------------------------------ CSS
  const parseDecls = (text) => {
    const ok = {}, bad = [];
    U.splitTop(text.replace(/\/\*[\s\S]*?\*\//g, ""), ";").forEach((d) => {
      const i = d.indexOf(":"); if (i < 1) { if (d.trim()) bad.push(d.trim()); return; }
      const p = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).replace(/!important\s*$/i, "").trim();
      if (!/^[a-z-]+$/.test(p) || !v || !CSS.supports(p, v)) bad.push(d.trim()); else ok[p] = v;
    });
    return { ok, bad };
  };
  P.css = () => {
    const el = ED.sel[0], r = PT.rules[ED.targetSel(el)], cur = (r && r.s[ED.state]) || {};
    const ta = h("textarea"); ta.spellcheck = false; ta.style.height = "140px"; ta.value = Object.entries(cur).map(([k, v]) => `${k}: ${v};`).join("\n");
    ta.placeholder = "color: #333;\npadding: 12px 20px;\nbackground: linear-gradient(...);";
    const apply = () => {
      const { ok, bad } = parseDecls(ta.value), state = ED.state;
      PT.commit("Edit CSS", null, ED.targets(), (rule, sel) => { rule.label = ED.labels()[sel] || sel; if (Object.keys(ok).length) rule.s[state] = { ...ok }; else delete rule.s[state]; });
      if (bad.length) ED.toast("Skipped invalid lines: " + bad.slice(0, 3).join(" | ") + (bad.length > 3 ? "…" : ""), "err", 5000); else ED.toast("CSS applied.", "good");
      ED.renderBody(); ED.draw();
    };
    ta.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") apply(); });
    const ab = h("button", "btn pri", "Apply CSS"), cb = h("button", "btn", ED.icon("copy", 14) + "Copy"), row = h("div", "mrow2");
    ab.onclick = apply; cb.onclick = async () => ED.toast((await PT.copy(PT.genCSS({ [ED.targets()[0]]: r || { s: {} } }, { comments: true }))) ? "CSS copied." : "Copy failed.");
    row.append(ab, cb);
    const q = h("input"); q.placeholder = "Search computed styles (e.g. margin, color)"; const list = h("div"); list.style.marginTop = "6px";
    const draw = () => {
      list.innerHTML = ""; const cs = getComputedStyle(el), term = q.value.trim().toLowerCase(); if (!term) { list.append(ED.note("Type to filter every computed property of this element.")); return; }
      [...cs].filter((n) => n.includes(term)).slice(0, 40).forEach((n) => list.append(h("div", "li", `<span class="grow">${U.esc(n)}</span><small>${U.esc(cs.getPropertyValue(n).slice(0, 38))}</small>`)));
    };
    q.oninput = draw; draw();
    return frag(
      ED.section("Your CSS for the " + ED.state + " state", ta, row, ED.note("This lists only what you changed. Anything you write here is applied with !important and is saved and exported like every other edit. Ctrl+Enter applies.")),
      ED.section("Computed styles", q, list));
  };

  // ------------------------------------------------------------ Log (changes, history, versions, saving)
  const fmtTime = (t) => new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const armed = new Set();
  const confirmBtn = (label, id, fn, cls = "btn danger") => {
    const b = h("button", cls, label);
    b.onclick = () => { if (!armed.has(id)) { armed.add(id); b.textContent = "Click again to confirm"; setTimeout(() => { armed.delete(id); b.textContent = label; }, 3500); } else { armed.delete(id); fn(); } };
    return b;
  };
  P.log = () => {
    const out = [], rules = Object.entries(PT.rules), st = PT.stats();
    // modified elements
    const mod = h("div");
    if (!rules.length) mod.append(h("div", "empty", `<div class="big">${ED.icon("reset", 22)}</div><h4>No edits yet</h4>Select an element and change something. Every edited element is listed here and marked with an orange dot on the page.`));
    rules.forEach(([sel, r]) => {
      const n = Object.values(r.s || {}).reduce((a, b) => a + Object.keys(b).length, 0) + (r.html !== undefined ? 1 : 0) + Object.keys(r.attrs || {}).length;
      const li = h("div", "li", `<span class="grow" title="${U.esc(sel)}">${U.esc(r.label || sel)}</span><small>${r.removed ? "removed" : n + " change" + (n === 1 ? "" : "s")}</small>`);
      const go = h("button", "ibtn", ED.icon("select", 13)); go.title = "Select this element"; go.onclick = () => { try { const e = document.querySelector(sel); if (e) { e.scrollIntoView({ block: "center", behavior: "smooth" }); ED.select(e); ED.tab = "log"; } else ED.toast("That element isn't on the page right now.", "err"); } catch (e) { ED.toast("Selector no longer valid.", "err"); } };
      const rs = h("button", "ibtn", ED.icon("reset", 13)); rs.title = r.removed ? "Restore this element" : "Reset this element"; rs.onclick = () => { PT.resetRule([sel]); ED.renderBody(); };
      li.append(go, rs); mod.append(li);
    });
    out.push(ED.section(`Modified elements (${st.elements})`, mod));
    // history
    const hist = h("div"), H = PT.history;
    if (!H.entries.length) hist.append(ED.note("Nothing to undo yet."));
    else {
      for (let i = H.entries.length - 1; i >= 0; i--) {
        const e = H.entries[i], li = h("div", "li" + (i === H.ptr - 1 ? " cur" : "") + (i >= H.ptr ? " fut" : ""), `<span class="grow">${U.esc(e.label)}</span><small>${new Date(e.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</small>`);
        li.style.cursor = "pointer"; li.title = "Jump to the page as it was right after this step"; li.onclick = () => PT.jumpTo(i + 1); hist.append(li);
      }
      const o = h("div", "li" + (H.ptr === 0 ? " cur" : ""), `<span class="grow">Original page</span>`); o.style.cursor = "pointer"; o.onclick = () => PT.jumpTo(0); hist.append(o);
      hist.append(ED.note("Steps in grey were undone. Making a new edit clears them."));
    }
    out.push(ED.section("History", hist));
    // versions
    const ver = h("div"); ver.append(ED.note("Loading…"));
    PT.store.load().then((rec) => {
      ver.innerHTML = ""; const s = PT.store.sessionFor(rec, PT.scope), vs = (s && s.versions) || [];
      if (!vs.length) return ver.append(ED.note("No saved versions for this " + PT.scope + " yet. Each Save adds one."));
      vs.slice().reverse().forEach((v) => {
        const li = h("div", "li", `<span class="grow">${U.esc(v.name)}</span><small>${fmtTime(v.t)}</small>`), b = h("button", "btn", "Restore");
        b.onclick = () => { PT.replaceRules(v.rules, "Restore " + v.name); ED.toast(`Restored "${v.name}". Save to keep it.`); ED.renderBody(); }; li.append(b); ver.append(li);
      });
    }).catch(() => { ver.innerHTML = ""; ver.append(ED.note("Could not read saved versions.", true)); });
    out.push(ED.section("Saved versions", ver));
    // save settings
    const sv = h("div"), seg = h("div", "seg");
    [["page", "This page"], ["site", "Whole site"]].forEach(([k, l]) => { const b = h("button", PT.scope === k ? "on" : "", l); b.title = k === "page" ? "Re-apply on " + location.pathname : "Re-apply on every page of " + location.hostname; b.onclick = () => { PT.scope = k; ED.renderBody(); }; seg.append(b); });
    const en = h("label"); en.style.cssText = "display:flex;gap:6px;align-items:center;margin:8px 0;color:#9a9cab"; const cb = h("input"); cb.type = "checkbox"; cb.checked = true; en.append(cb, "Re-apply saved edits automatically when I visit");
    PT.store.load().then((rec) => { const s = PT.store.sessionFor(rec, PT.scope); cb.checked = !s || s.enabled !== false; cb.disabled = !s; });
    cb.onchange = async () => { await PT.store.setEnabled(PT.scope, cb.checked); ED.toast(cb.checked ? "Saved edits will be re-applied on future visits." : "Saved edits are kept but will no longer auto-apply."); };
    const row = h("div", "mrow2"), sb = h("button", "btn pri", ED.icon("save", 14) + "Save now"); sb.onclick = () => ED.saveFlow(true);
    row.append(sb, confirmBtn("Delete saved data", "delsaved", async () => { await PT.store.clear(PT.scope); ED.toast("Saved data for this " + PT.scope + " deleted. Your live edits are still on the page."); ED.renderBody(); }));
    sv.append(seg, en, row, ED.note("Saved edits live in this browser only (extension storage). They are not uploaded anywhere and never change the website's server."));
    out.push(ED.section("Saving", sv));
    // locked + reset
    const misc = h("div"), lockN = [...ED.locked].filter((e) => e.isConnected).length;
    misc.append(ED.note(lockN ? `${lockN} locked element${lockN === 1 ? "" : "s"} are ignored by hover and click.` : "No locked elements. Lock an element to protect it from accidental selection."));
    const mr = h("div", "mrow2"); const ul = h("button", "btn", ED.icon("unlock", 14) + "Unlock all"); ul.disabled = !lockN; ul.onclick = () => { ED.locked.clear(); ED.renderBody(); ED.draw(); };
    mr.append(ul, confirmBtn("Restore original appearance", "resetall", () => { PT.resetAll(); ED.select(null); ED.toast("Everything reset. Undo brings your edits back."); }));
    misc.append(mr); out.push(ED.section("Lock & reset", misc));
    return frag(out);
  };

  // ------------------------------------------------------------ Save / Export / Help
  ED.saveFlow = async (force) => {
    if (!Object.keys(PT.rules).length) return ED.toast("Nothing to save yet. Make an edit first.");
    const doSave = async (scope, o) => {
      try {
        await PT.store.save(scope, o);
        ED.toast(`Saved for ${scope === "site" ? location.hostname : location.pathname}. Re-applied automatically on your next visit. Stored in this browser only.`, "good", 4500);
      } catch (e) { ED.toast("Could not save: " + (e.message || e) + (/quota/i.test(String(e.message)) ? " (try removing large uploaded images)" : ""), "err", 6000); }
      ED.renderStatus();
    };
    if (PT.savedOnce || force) return doSave(PT.scope);
    const b = h("div");
    b.append(h("div", "note", `Your edits are stored <b>in this browser</b> and re-applied whenever you visit. They don't change the real website or anyone else's view of it.`));
    let scope = PT.scope || "page"; const seg = h("div", "seg");
    [["page", `This page only (${U.esc(location.pathname)})`], ["site", `Whole site (${U.esc(location.hostname)})`]].forEach(([k, l]) => { const x = h("button", scope === k ? "on" : "", l); x.onclick = () => { scope = k; seg.querySelectorAll("button").forEach((y) => y.classList.toggle("on", y === x)); }; seg.append(x); });
    const name = h("input"); name.placeholder = "Version name (optional)"; name.style.marginTop = "10px";
    const go = h("button", "btn pri", ED.icon("save", 14) + "Save"); go.style.marginTop = "12px"; go.onclick = async () => { ED.closeModal && ED.closeModal(); await doSave(scope, { name: name.value.trim() || undefined, enabled: true }); };
    b.append(seg, name, go); ED.modal("Save your edits", b);
  };

  ED.openExport = () => {
    const b = h("div"), st = PT.stats();
    b.append(h("div", "note", `<b>Live changes vs. exported files.</b> What you see on the page is a temporary, local change to your browser's copy. To use these edits elsewhere, export them below and add the CSS to your own site, a user-style extension, or a "custom CSS" box. Nothing here is written to the website's server.`));
    const imp = h("label"); imp.style.cssText = "display:flex;gap:6px;align-items:center;margin:8px 0;color:#9a9cab"; const cb = h("input"); cb.type = "checkbox"; cb.checked = true; imp.append(cb, "Add !important (recommended: beats the site's own CSS)");
    const ta = h("textarea"); ta.readOnly = true; ta.style.height = "200px";
    const refresh = () => { ta.value = PT.exportCSS({ important: cb.checked }); }; cb.onchange = refresh; refresh();
    const cc = PT.contentChanges();
    const row = h("div", "mrow2"), mk = (icon, t, fn, cls = "") => { const x = h("button", "btn " + cls, ED.icon(icon, 14) + t); x.onclick = fn; return x; };
    const host = location.hostname.replace(/[^a-z0-9.-]/gi, "_") || "page";
    row.append(
      mk("copy", "Copy CSS", async () => ED.toast((await PT.copy(ta.value)) ? "CSS copied to the clipboard." : "Copy failed: select the text and copy manually.", "good"), "pri"),
      mk("export", "Download .css", () => PT.download(host + "-pagetweak.css", ta.value, "text/css")),
      mk("export", "Download JSON", () => PT.download(host + "-pagetweak.json", PT.exportJSON(), "application/json")),
      mk("export", "HTML snapshot", () => PT.download(host + "-edited.html", PT.cleanHTML(), "text/html")));
    const file = h("input"); file.type = "file"; file.accept = ".json,application/json"; file.style.display = "none";
    file.onchange = async () => { try { const n = PT.importJSON(await file.files[0].text()); ED.toast(`Imported ${n} edited element${n === 1 ? "" : "s"}. Undo reverts it.`, "good"); ED.closeModal && ED.closeModal(); ED.renderPanel(); } catch (e) { ED.toast(e.message, "err", 5000); } };
    row.append(mk("plus", "Import JSON…", () => file.click()), file);
    b.append(h("div", "note", `${st.elements} element${st.elements === 1 ? "" : "s"} · ${st.props} style change${st.props === 1 ? "" : "s"}${cc.length ? ` · ${cc.length} text/image/link change${cc.length === 1 ? "" : "s"} (included in JSON and HTML, not expressible as CSS)` : ""}`), imp, ta, row,
      h("div", "note", "The HTML snapshot is a copy of the page as it looks now. Images and scripts still point at the original site, and some pages render differently when opened from a file."));
    ED.modal("Export your changes", b);
  };

  ED.openHelp = () => {
    const b = h("div"), k = (x) => `<span class="kbd">${x}</span>`;
    b.innerHTML = `<div class="note"><b>Select</b>: click · ${k("Shift")}+click multi-select · double-click to edit text · ${k("[")} parent · ${k("]")} child · ${k(",")} ${k(".")} siblings · ${k("Esc")} deselect.</div>
      <div class="note"><b>Tools</b>: ${ED.TOOLS.map((t) => `${k(t[1])} ${t[2]}`).join(" · ")}. Arrow keys adjust values for the active tool (${k("Shift")} = ×10).</div>
      <div class="note"><b>Edit</b>: ${k("Ctrl")}+${k("Z")} undo · ${k("Ctrl")}+${k("Shift")}+${k("Z")} redo · ${k("Ctrl")}+${k("S")} save · ${k("Ctrl")}+${k("D")} duplicate · ${k("Delete")} remove (hide) · ${k("K")} lock · hold ${k("Alt")} to measure distance to the selection · ${k("Alt")}+${k("Shift")}+${k("E")} toggle the editor.</div>
      <div class="note"><b>States</b>: use Hover / Active / Focus at the top of the panel to style those states. Use <i>All similar</i> to restyle every matching element at once (for example all buttons).</div>
      <div class="note"><b>Good to know</b>: edits are local to your browser until you export them. Sites that draw their UI inside Shadow DOM or iframes can't be edited. Responsive preview shows a live snapshot of the page at phone, tablet or laptop width inside the editor (your browser window is not resized): click an element in it to select it, and it refreshes as you edit. Page scripts don't run inside the snapshot. Duplicates are live-only. Uploaded images are stored in your browser and shrunk to fit.</div>`;
    const about = h("div", "li", `${PT.BRAND && PT.BRAND.avatar ? `<img data-avatar alt="Laks Soni" src="${PT.BRAND.avatar}" style="width:44px;height:44px;border-radius:10px;background:#f4f5f8">` : ""}<span class="grow"><b style="color:#fff">PageTweak Pro</b><br><small>Created by <b style="color:#fff">Laks Soni</b> (Soniji) · Copyright © 2026 · MIT License</small></span>`);
    about.style.marginTop = "12px"; b.append(about); ED.wireAvatars(about);
    ED.modal("PageTweak help", b);
  };
})();
