/*!
 * PageTweak Pro — Visual Website Editor
 * Created by Laks Soni (Soniji)
 * Copyright (c) 2026 Laks Soni (Soniji). All rights reserved under the MIT License (see LICENSE).
 * You may use and modify this code, but this copyright notice must be kept in all copies.
 */
/* PageTweak controls: editing plumbing (targets, read/write, reset, marks) + reusable widgets. */
(() => {
  const PT = window.PT, ED = PT && PT.ed;
  if (!ED || ED.controlsLoaded) return;
  ED.controlsLoaded = true;
  const U = PT.util, h = ED.h;

  // ------------------------------------------------------------ plumbing
  ED.isLocked = (el) => { for (let n = el; n; n = n.parentElement) if (ED.locked.has(n)) return true; return false; };
  ED.pathSel = (el) => U.cssPath(el);
  // Frameworks (React, Vue…) replace DOM nodes. If a selected element was detached, follow it via the selector it had.
  ED.selKeys = new WeakMap();
  ED.refreshSel = () => {
    let changed = false;
    ED.sel = ED.sel.map((e) => {
      if (e.isConnected) return e;
      const k = ED.selKeys.get(e); let n = null;
      try { n = k ? document.querySelector(k) : null; } catch (err) { /* ignore */ }
      if (n) { ED.selKeys.set(n, k); changed = true; }
      return n;
    }).filter(Boolean);
    if (changed) ED.syncForce();
    return changed;
  };
  ED.querySel = null; // set by the Search tool: every match is edited through this single CSS selector
  ED.targetSel = (el) => {
    if (ED.querySel) { try { if (el.matches(ED.querySel)) return ED.querySel; } catch (e) { /* invalid */ } }
    return ED.scope === "similar" ? U.similarSel(el) || U.cssPath(el) : U.cssPath(el);
  };
  ED.targets = () => { ED.refreshSel(); return [...new Set(ED.sel.map(ED.targetSel))]; };
  ED.labels = () => { const o = {}; ED.sel.forEach((el) => { const s = ED.targetSel(el); o[s] = ED.querySel && s === ED.querySel ? s + " (all matches)" : ED.scope === "similar" ? s + " (all similar)" : U.label(el); }); return o; };
  ED.ruleVal = (prop, state) => { const el = ED.sel[0]; if (!el) return ""; const r = PT.rules[ED.targetSel(el)]; return (r && r.s[state || ED.state] && r.s[state || ED.state][prop]) || ""; };
  ED.cur = (prop, readAs) => {
    ED.refreshSel(); const el = ED.sel[0]; if (!el) return "";
    const v = ED.ruleVal(prop); if (v) return v;
    return getComputedStyle(el).getPropertyValue(readAs || prop);
  };
  ED.isMod = (props) => { const sels = ED.targets(); return [].concat(props).some((p) => sels.some((s) => { const r = PT.rules[s]; return r && r.s[ED.state] && r.s[ED.state][p] != null; })); };
  ED.refreshMarks = () => { if (!ED.root) return; ED.root.querySelectorAll("[data-props]").forEach((r) => r.classList.toggle("mod", ED.isMod(r.dataset.props.split(",")))); };

  ED.set = (props, label, key, state) => {
    state = state || ED.state;
    for (const [p, v] of Object.entries(props)) if (v != null && v !== "" && !/^--/.test(p) && !CSS.supports(p, String(v))) return false;
    PT.setProps(ED.targets(), state, props, { label: label || "Style change", key: key || "p:" + Object.keys(props).join(",") + ":" + state, labels: ED.labels() });
    ED.refreshMarks(); ED.draw && ED.draw(); ED.renderStatus(); return true;
  };
  ED.reset = (props) => {
    props = [].concat(props);
    PT.setProps(ED.targets(), ED.state, Object.fromEntries(props.map((p) => [p, null])), { label: "Reset " + props[0], labels: ED.labels() });
    ED.renderBody(); ED.draw && ED.draw();
  };
  ED.syncForce = () => {
    document.querySelectorAll(".pt-f-hover,.pt-f-active,.pt-f-focus").forEach((e) => e.classList.remove("pt-f-hover", "pt-f-active", "pt-f-focus"));
    if (ED.on && ED.state !== "normal") ED.sel.forEach((e) => e.classList.add("pt-f-" + ED.state));
  };
  ED.stepKeys = (inp, fire, step = 1) => inp.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault(); const base = parseFloat(inp.value) || 0, st = step * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1);
    inp.value = U.round(base + (e.key === "ArrowUp" ? st : -st)); fire();
  });

  // ------------------------------------------------------------ actions
  ED.duplicate = () => {
    const els = ED.sel.filter((e) => e !== document.body && e !== document.documentElement); if (!els.length) return;
    const clones = els.map((e) => { const c = e.cloneNode(true); c.setAttribute("data-pt-clone", ""); e.after(c); return c; });
    PT.pushCustom("Duplicate element", () => clones.forEach((c) => c.remove()), () => els.forEach((e, i) => e.after(clones[i])));
    ED.select(clones); ED.toast("Duplicated. Duplicates exist only on this page view: they are not saved or exported as CSS.");
  };
  ED.removeSel = () => {
    const els = ED.sel.filter((e) => e !== document.body && e !== document.documentElement); if (!els.length) return;
    PT.setProps([...new Set(els.map(ED.targetSel))], "normal", { display: "none" }, { label: "Remove element", labels: ED.labels(), removed: true });
    ED.select(null); ED.toast("Element hidden with display:none. Undo with Ctrl+Z or restore it from the Log tab.");
  };
  ED.toggleHidden = () => {
    const hidden = ED.cur("visibility") === "hidden";
    ED.set({ visibility: hidden ? null : "hidden" }, hidden ? "Show element" : "Hide element", "vis"); ED.renderBody();
  };
  ED.toggleLock = () => {
    if (!ED.sel.length) return;
    const all = ED.sel.every((e) => ED.locked.has(e));
    ED.sel.forEach((e) => (all ? ED.locked.delete(e) : ED.locked.add(e)));
    ED.toast(all ? "Unlocked." : "Locked. It will be ignored when you hover or click. Unlock from the Log tab.");
    if (!all) ED.select(null); else ED.renderPanel();
  };
  ED.startEdit = (el) => {
    if (ED.editing) ED.editing.blur();
    if (/^(IMG|VIDEO|INPUT|SELECT|TEXTAREA|IFRAME|CANVAS|SVG|HR|BR)$/i.test(el.tagName)) { ED.toast("This element has no editable text. Use the Content tab for images and inputs."); return; }
    PT.origOf(el);
    const before = el.innerHTML, sel = ED.pathSel(el);
    el.contentEditable = "true"; el.focus(); ED.editing = el; PT.editingEl = el;
    const done = () => {
      el.removeEventListener("blur", done); el.removeAttribute("contenteditable"); ED.editing = null; PT.editingEl = null;
      if (el.innerHTML !== before) PT.setHTML([sel], el.innerHTML, { label: "Edit text", labels: { [sel]: U.label(el) } });
      ED.draw && ED.draw(); ED.renderBody && ED.renderBody();
    };
    el.addEventListener("blur", done);
  };
  ED.readImage = (file, max = 1600) => new Promise((ok, no) => {
    if (!/^image\//.test(file.type)) return no(new Error("Please choose an image file."));
    const fr = new FileReader();
    fr.onerror = () => no(new Error("Could not read the file."));
    fr.onload = () => {
      if (file.type === "image/svg+xml" || file.type === "image/gif") { return fr.result.length > 1.5e6 ? no(new Error("That image is too large to store (1.5 MB max).")) : ok(fr.result); }
      const img = new Image();
      img.onerror = () => no(new Error("Could not decode that image."));
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const out = c.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.85);
        out.length > 1.8e6 ? no(new Error("That image is too large to store even after resizing.")) : ok(out);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });

  // ------------------------------------------------------------ layout helpers
  ED.section = (title, ...nodes) => {
    const key = ED.tab + ":" + title, s = h("div", "sec" + (ED.closedSecs.has(key) ? " closed" : ""));
    const hd = h("h5", "", ED.icon("chevD", 11) + U.esc(title));
    hd.onclick = () => { s.classList.toggle("closed"); s.classList.contains("closed") ? ED.closedSecs.add(key) : ED.closedSecs.delete(key); };
    const b = h("div", "sbody"); nodes.filter(Boolean).forEach((n) => b.append(n)); s.append(hd, b); return s;
  };
  ED.row = (label, props, ctl, tip) => {
    props = [].concat(props);
    const r = h("div", "row"); r.dataset.props = props.join(",");
    const l = h("label", "", U.esc(label)); l.title = tip || label;
    const c = h("div", "ctl"); c.append(ctl);
    const b = h("button", "rst", ED.icon("reset", 11)); b.title = "Reset " + label; b.onclick = () => ED.reset(props);
    r.append(l, c, b); return r;
  };
  ED.block = (label, props, node, tip) => {
    props = [].concat(props);
    const b = h("div", "blk"); b.dataset.props = props.join(",");
    const cap = h("div", "cap", `<span title="${U.esc(tip || label)}">${U.esc(label)}</span>`);
    const rb = h("button", "rst", ED.icon("reset", 11)); rb.style.cssText = "opacity:inherit"; rb.title = "Reset " + label; rb.onclick = () => ED.reset(props);
    cap.append(rb); b.append(cap, node); return b;
  };
  ED.note = (t, warn) => h("div", "note" + (warn ? " warn" : ""), t);
  ED.mini = (label, val, min, max, step, cb, unit = "") => {
    const w = h("div", "mini", `<span>${U.esc(label)}</span>`);
    const r = h("input"); r.type = "range"; r.min = min; r.max = max; r.step = step; r.value = val;
    const n = h("input"); n.type = "number"; n.step = step; n.value = U.round(val);
    r.oninput = () => { n.value = r.value; cb(parseFloat(r.value)); };
    n.oninput = () => { if (n.value !== "") { r.value = n.value; cb(parseFloat(n.value)); } };
    n.title = unit ? "Value in " + unit : ""; w.append(r, n); return w;
  };

  // ------------------------------------------------------------ simple widgets
  const NUM = /^-?\d*\.?\d+$/;
  ED.num = (prop, o = {}) => {
    const units = o.units === undefined ? ["px", "%", "em", "rem", "vw", "vh"] : o.units;
    const w = h("div", "num"), inp = h("input"); inp.spellcheck = false; if (o.ph) inp.placeholder = o.ph;
    let sel = null; if (units.length) { sel = h("select"); units.forEach((u) => sel.append(new Option(u, u))); }
    const v0 = String(ED.cur(prop, o.readAs)).trim(), m = /^(-?\d*\.?\d+)([a-z%]*)$/i.exec(v0);
    if (m) { inp.value = U.round(+m[1]); if (sel) { if (m[2] && ![...sel.options].some((x) => x.value === m[2])) sel.append(new Option(m[2], m[2])); sel.value = m[2] || units[0]; } }
    else inp.value = v0 === "normal" || v0 === "none" ? "" : v0;
    if (v0 === "normal" || v0 === "none") inp.placeholder = v0;
    const apply = () => {
      let v = inp.value.trim();
      if (v === "") return ED.set({ [prop]: null }, o.label);
      if (NUM.test(v)) { if (o.min !== undefined) v = String(Math.max(o.min, +v)); if (o.max !== undefined) v = String(Math.min(o.max, +v)); v += sel ? sel.value : o.unit || ""; }
      inp.classList.toggle("bad", !ED.set({ [prop]: v, ...(o.also ? o.also(v) : {}) }, o.label, "p:" + prop));
    };
    inp.addEventListener("input", apply); ED.stepKeys(inp, apply, o.step || 1);
    if (sel) sel.addEventListener("change", () => NUM.test(inp.value.trim()) && apply());
    w.append(inp); if (sel) w.append(sel); return w;
  };
  ED.text = (prop, o = {}) => {
    const i = h("input"); i.spellcheck = false; i.value = ED.cur(prop, o.readAs) || ""; if (o.ph) i.placeholder = o.ph;
    if (o.list) { const dl = h("datalist"); dl.id = "dl" + U.uid(); o.list.forEach((x) => dl.append(new Option(x))); i.setAttribute("list", dl.id); const f = h("div"); f.append(i, dl); i.oninput = () => i.classList.toggle("bad", !ED.set({ [prop]: i.value.trim() || null }, o.label, "p:" + prop)); return f; }
    i.oninput = () => i.classList.toggle("bad", !ED.set({ [prop]: i.value.trim() || null }, o.label, "p:" + prop)); return i;
  };
  ED.dd = (prop, options, o = {}) => {
    const s = h("select"), cur = String(ED.cur(prop, o.readAs)).trim(); let found = false;
    options.forEach((op) => { const [v, l] = Array.isArray(op) ? op : [op, op]; const x = new Option(l, v); if (v === cur) { x.selected = true; found = true; } s.append(x); });
    if (!found && cur) s.insertBefore(new Option(cur.length > 26 ? cur.slice(0, 26) + "…" : cur, cur, true, true), s.firstChild);
    s.onchange = () => { ED.set({ [prop]: s.value || null }, o.label, "p:" + prop); o.after && o.after(s.value); };
    return s;
  };
  ED.seg = (prop, opts, o = {}) => {
    const s = h("div", "seg"), cur = String(ED.cur(prop, o.readAs)).trim();
    opts.forEach(([v, l, t]) => {
      const b = h("button", cur === v ? "on" : "", l); b.title = t || v;
      b.onclick = () => { ED.set({ [prop]: v }, o.label, "p:" + prop); s.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); o.after && o.after(v); };
      s.append(b);
    });
    return s;
  };
  ED.slider = (prop, o) => {
    const scale = o.scale || 1, m = /^(-?\d*\.?\d+)/.exec(String(ED.cur(prop)).trim());
    const val = m ? parseFloat(m[1]) * scale : o.def ?? o.min;
    const w = ED.mini("", val, o.min, o.max, o.step || 1, (v) => ED.set({ [prop]: o.off !== undefined && v === o.off ? null : U.round(v / scale, 3) + (o.unit || "") }, o.label, "p:" + prop), o.unit);
    w.style.gridTemplateColumns = "1fr 54px"; w.firstChild.remove(); return w;
  };

  // ------------------------------------------------------------ color
  ED.colorWidget = (initial, onChange, o = {}) => {
    let c = U.parseColor(initial) || { r: 0, g: 0, b: 0, a: 0 };
    const w = h("div", "col"), sw = h("label", "swatch"), fill = h("i"), nat = h("input"), txt = h("input"), fmt = h("button", "ibtn"), dr = h("button", "ibtn", ED.icon("dropper", 14));
    nat.type = "color"; sw.append(fill, nat); txt.spellcheck = false; txt.placeholder = "none"; txt.title = "Type any CSS color: #hex, rgb(), hsl(), or a name";
    fmt.style.cssText = "width:36px;font-size:10px;font-weight:700"; fmt.title = "Switch between HEX, RGB and HSL";
    const show = () => { fill.style.background = c.a ? U.fmtColor(c, "rgb") : "transparent"; nat.value = U.hex6(c); txt.value = c.a === 0 ? "" : U.fmtColor(c, ED.colorFmt); fmt.textContent = ED.colorFmt.toUpperCase(); };
    nat.oninput = () => { const n = parseInt(nat.value.slice(1), 16); c = { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: c.a === 0 ? 1 : c.a }; onChange(U.fmtColor(c, ED.colorFmt)); show(); };
    txt.oninput = () => {
      const v = txt.value.trim(); if (!v) { txt.classList.remove("bad"); c = { r: 0, g: 0, b: 0, a: 0 }; fill.style.background = "transparent"; return onChange(null); }
      const p = U.parseColor(v); txt.classList.toggle("bad", !p); if (!p) return;
      c = p; fill.style.background = U.fmtColor(c, "rgb"); nat.value = U.hex6(c); onChange(v);
    };
    fmt.onclick = () => { const order = ["hex", "rgb", "hsl"]; ED.colorFmt = order[(order.indexOf(ED.colorFmt) + 1) % 3]; show(); };
    if ("EyeDropper" in window) dr.onclick = () => new window.EyeDropper().open().then((r) => { c = U.parseColor(r.sRGBHex); onChange(U.fmtColor(c, ED.colorFmt)); show(); }).catch(() => {});
    else { dr.disabled = true; dr.title = "Eyedropper is unavailable here (needs Chrome 95+ and a secure https page)"; }
    dr.title = dr.title || "Pick a color from anywhere on the page";
    show(); w.append(sw, txt, fmt, dr); return w;
  };
  ED.color = (prop, o = {}) => ED.colorWidget(ED.cur(prop, o.readAs), (v) => ED.set({ [prop]: v }, o.label || prop, "p:" + prop));

  // ------------------------------------------------------------ spacing boxes
  const SIDES = ["top", "right", "bottom", "left"];
  function fourSides(kind, names, o = {}) {
    const w = h("div", "boxw"), inputs = {}, cls = { top: "t", right: "rr", bottom: "bt", left: "l" };
    SIDES.forEach((sd, i) => {
      const prop = names[i], inp = h("input", cls[sd]); inp.spellcheck = false; inp.title = prop;
      const v = String(ED.cur(prop)).trim(); inp.value = /^-?[\d.]+px$/.test(v) ? U.round(parseFloat(v)) : v; inputs[sd] = inp;
      const fire = () => {
        const val = inp.value.trim(), out = NUM.test(val) ? val + "px" : val;
        if (ED.linked[kind]) { const props = {}; SIDES.forEach((s2, j) => { props[names[j]] = out; if (s2 !== sd) inputs[s2].value = inp.value; }); ED.set(props, o.label || kind, "box:" + kind); }
        else ED.set({ [prop]: out }, o.label || kind, "box:" + kind + sd);
      };
      inp.oninput = fire; ED.stepKeys(inp, fire); w.append(inp);
    });
    const mid = h("div", "mid"), lk = h("button", "ibtn", ED.icon(ED.linked[kind] ? "link" : "unlink", 14));
    lk.title = "Link / unlink the four sides"; lk.onclick = () => { ED.linked[kind] = !ED.linked[kind]; lk.innerHTML = ED.icon(ED.linked[kind] ? "link" : "unlink", 14); };
    mid.append(lk); w.append(mid); return w;
  }
  ED.box = (kind) => ED.block(kind[0].toUpperCase() + kind.slice(1), SIDES.map((s) => `${kind}-${s}`), fourSides(kind, SIDES.map((s) => `${kind}-${s}`)), `${kind} on each side, in px (or type auto/em/%)`);
  ED.corners = () => {
    const names = ["border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius"];
    const w = h("div", "boxw"), inputs = [], pos = ["t", "rr", "bt", "l"];
    names.forEach((prop, i) => {
      const inp = h("input", pos[i]); inp.title = prop; const v = String(ED.cur(prop)).trim().split(" ")[0]; inp.value = /^-?[\d.]+px$/.test(v) ? U.round(parseFloat(v)) : v; inputs.push(inp);
      const fire = () => { const val = inp.value.trim(), out = NUM.test(val) ? val + "px" : val; if (ED.linked.radius) { const p = {}; names.forEach((n, j) => { p[n] = out; inputs[j].value = inp.value; }); ED.set(p, "Border radius", "radius"); } else ED.set({ [prop]: out }, "Border radius", "radius" + i); };
      inp.oninput = fire; ED.stepKeys(inp, fire); w.append(inp);
    });
    inputs[0].style.cssText = "grid-column:1;grid-row:1"; inputs[1].style.cssText = "grid-column:3;grid-row:1"; inputs[2].style.cssText = "grid-column:3;grid-row:3"; inputs[3].style.cssText = "grid-column:1;grid-row:3";
    const mid = h("div", "mid"), lk = h("button", "ibtn", ED.icon(ED.linked.radius ? "link" : "unlink", 14));
    lk.title = "Link / unlink the four corners"; lk.onclick = () => { ED.linked.radius = !ED.linked.radius; lk.innerHTML = ED.icon(ED.linked.radius ? "link" : "unlink", 14); };
    mid.append(lk); w.append(mid);
    return ED.block("Corner radius", names, w, "Roundness of each corner, in px");
  };

  // ------------------------------------------------------------ shadow
  const SHADOW_PRESETS = [["None", "none"], ["Soft", "0px 4px 12px 0px rgba(0,0,0,0.15)"], ["Medium", "0px 8px 24px 0px rgba(0,0,0,0.25)"], ["Strong", "0px 16px 40px 0px rgba(0,0,0,0.4)"], ["Glow", "0px 0px 20px 2px rgba(79,140,255,0.7)"], ["Inset", "inset 0px 2px 8px 0px rgba(0,0,0,0.3)"]];
  ED.shadowCtl = () => {
    const wrap = h("div"), s = U.parseShadow(ED.cur("box-shadow"));
    if (s && s.multi) wrap.append(ED.note("This element has several shadows. Pick a preset to replace them, or edit them in the CSS tab.", true));
    const st = s || { inset: false, x: 0, y: 4, blur: 12, spread: 0, color: "rgba(0,0,0,0.25)" };
    const push = () => ED.set({ "box-shadow": U.composeShadow(st) }, "Box shadow", "p:box-shadow");
    const chips = h("div", "chips"); chips.style.marginBottom = "6px";
    SHADOW_PRESETS.forEach(([n, v]) => { const c = h("button", "chip", n); c.onclick = () => { ED.set({ "box-shadow": v }, "Box shadow: " + n, "p:box-shadow-preset"); ED.renderBody(); }; chips.append(c); });
    wrap.append(chips);
    [["X", "x", -60, 60], ["Y", "y", -60, 60], ["Blur", "blur", 0, 100], ["Spread", "spread", -40, 60]].forEach(([l, k, mn, mx]) => wrap.append(ED.mini(l, st[k], mn, mx, 1, (v) => { st[k] = v; push(); }, "px")));
    const cr = h("div", "mini", "<span>Color</span>"); cr.style.gridTemplateColumns = "54px 1fr"; cr.append(ED.colorWidget(st.color, (v) => { st.color = v || "rgba(0,0,0,0.25)"; push(); })); wrap.append(cr);
    const ins = h("label", "", ""); ins.style.cssText = "display:flex;gap:6px;align-items:center;color:#9a9cab;margin-top:4px";
    const cb = h("input"); cb.type = "checkbox"; cb.checked = st.inset; cb.onchange = () => { st.inset = cb.checked; push(); }; ins.append(cb, "Inset (inner shadow)"); wrap.append(ins);
    return ED.block("Box shadow", ["box-shadow"], wrap, "Drop shadow around the element");
  };

  // ------------------------------------------------------------ gradient + background image
  const DIRS = { "to top": 0, "to right": 90, "to bottom": 180, "to left": 270 };
  function parseGradient(str) {
    const m = /^(linear|radial|conic)-gradient\((.*)\)$/s.exec(String(str).trim()); if (!m) return null;
    const args = U.splitTop(m[2]).map((a) => a.trim()); let angle = m[1] === "linear" ? 180 : 0;
    if (args.length && !U.parseColor(args[0].split(/\s+(?![^(]*\))/)[0])) {
      const a = args.shift(), d = /(-?[\d.]+)deg/.exec(a); if (d) angle = parseFloat(d[1]); else if (DIRS[a] !== undefined) angle = DIRS[a];
    }
    const stops = args.map((a, i) => { const pm = /\s(-?[\d.]+)%$/.exec(a); return { c: pm ? a.slice(0, pm.index).trim() : a, p: pm ? parseFloat(pm[1]) : Math.round((i / Math.max(1, args.length - 1)) * 100) }; });
    return stops.length >= 2 ? { type: m[1], angle, stops } : null;
  }
  const gradCSS = (g) => {
    const st = g.stops.map((s) => `${s.c} ${s.p}%`).join(", ");
    return g.type === "radial" ? `radial-gradient(circle, ${st})` : g.type === "conic" ? `conic-gradient(from ${g.angle}deg, ${st})` : `linear-gradient(${g.angle}deg, ${st})`;
  };
  const GRADS = [["Ocean", ["#4f8cff", "#00d4ff"]], ["Sunset", ["#ff7a59", "#ff3d8b"]], ["Aurora", ["#00e5a0", "#6a5cff"]], ["Dusk", ["#1d2b64", "#f8cdda"]], ["Mono", ["#232526", "#414345"]]];
  ED.gradientCtl = () => {
    const wrap = h("div"), bi = String(ED.cur("background-image")).trim(), parts = U.splitTop(bi);
    if (parts.length > 1) wrap.append(ED.note("This element has several background layers. Replace them with a preset, or edit in the CSS tab.", true));
    const g = parts.length === 1 ? parseGradient(bi) : null;
    const push = (rerender) => { ED.set({ "background-image": gradCSS(gr) }, "Gradient", "p:gradient"); rerender && ED.renderBody(); };
    let gr = g || { type: "linear", angle: 135, stops: [{ c: "#4f8cff", p: 0 }, { c: "#9b6bff", p: 100 }] };
    const chips = h("div", "chips"); chips.style.marginBottom = "6px";
    GRADS.forEach(([n, cs]) => { const c = h("button", "chip", n); c.style.cssText += `;background:linear-gradient(90deg,${cs[0]},${cs[1]});color:#fff`; c.onclick = () => { gr = { type: "linear", angle: 135, stops: [{ c: cs[0], p: 0 }, { c: cs[1], p: 100 }] }; push(true); }; chips.append(c); });
    wrap.append(chips);
    if (!g) { const b = h("button", "btn", ED.icon("plus", 14) + "Add gradient"); b.onclick = () => push(true); wrap.append(b); }
    else {
      const seg = h("div", "seg"); [["linear", "Linear"], ["radial", "Radial"], ["conic", "Conic"]].forEach(([k, l]) => { const b = h("button", gr.type === k ? "on" : "", l); b.onclick = () => { gr.type = k; push(true); }; seg.append(b); }); wrap.append(seg);
      if (gr.type !== "radial") wrap.append(ED.mini("Angle", gr.angle, 0, 360, 1, (v) => { gr.angle = v; push(); }, "deg"));
      gr.stops.forEach((s, i) => {
        const r = h("div", "stop"); r.append(ED.colorWidget(s.c, (v) => { s.c = v || "#000000"; push(); }));
        const p = h("input"); p.type = "number"; p.min = 0; p.max = 100; p.value = s.p; p.title = "Stop position %"; p.oninput = () => { s.p = Math.min(100, Math.max(0, +p.value || 0)); push(); }; r.append(p);
        if (gr.stops.length > 2) { const x = h("button", "ibtn", ED.icon("close", 12)); x.title = "Remove stop"; x.onclick = () => { gr.stops.splice(i, 1); push(true); }; r.append(x); }
        wrap.append(r);
      });
      const row = h("div", "mrow2"); const add = h("button", "btn", ED.icon("plus", 14) + "Stop"); add.onclick = () => { gr.stops.push({ c: "#ffffff", p: 100 }); push(true); };
      const rm = h("button", "btn danger", "Remove gradient"); rm.onclick = () => { ED.set({ "background-image": "none" }, "Remove gradient", "p:gradient"); ED.renderBody(); };
      row.append(add, rm); wrap.append(row);
    }
    return ED.block("Gradient", ["background-image"], wrap, "Gradient background (replaces any background image)");
  };
  ED.bgImageCtl = () => {
    const wrap = h("div"), cur = String(ED.cur("background-image")), um = /url\(["']?(.*?)["']?\)$/.exec(cur);
    const i = h("input"); i.placeholder = "Paste an image URL (https://…)"; i.value = um && !um[1].startsWith("data:") ? um[1] : um ? "(uploaded image)" : ""; i.spellcheck = false;
    i.onchange = () => { const v = i.value.trim(); if (!v) return; ED.set({ "background-image": `url("${v.replace(/"/g, "%22")}")` }, "Background image", "bgimg"); ED.renderBody(); };
    const row = h("div", "mrow2"), up = h("button", "btn", ED.icon("image", 14) + "Upload…"), clr = h("button", "btn danger", "Remove");
    const file = h("input"); file.type = "file"; file.accept = "image/*"; file.style.display = "none";
    up.onclick = () => file.click();
    file.onchange = async () => { try { const d = await ED.readImage(file.files[0]); ED.set({ "background-image": `url("${d}")` }, "Background image", "bgimg" + Date.now()); ED.renderBody(); } catch (e) { ED.toast(e.message, "err"); } };
    clr.onclick = () => { ED.set({ "background-image": "none" }, "Remove background image", "bgimg"); ED.renderBody(); };
    row.append(up, clr, file); wrap.append(i, row);
    wrap.append(ED.row("Size", "background-size", ED.dd("background-size", ["auto", "cover", "contain", "100% 100%"])), ED.row("Position", "background-position", ED.dd("background-position", [["0% 0%", "top left"], ["50% 0%", "top"], ["50% 50%", "center"], ["50% 100%", "bottom"], ["100% 100%", "bottom right"]])), ED.row("Repeat", "background-repeat", ED.dd("background-repeat", ["repeat", "no-repeat", "repeat-x", "repeat-y"])));
    return ED.block("Background image", ["background-image", "background-size", "background-position", "background-repeat"], wrap, "Use an image URL or upload a file (stored in your browser)");
  };

  // ------------------------------------------------------------ filters, transforms, motion
  const FDEF = { blur: [0, 0, 20, "px"], brightness: [100, 0, 200, "%"], contrast: [100, 0, 200, "%"], grayscale: [0, 0, 100, "%"], saturate: [100, 0, 300, "%"], "hue-rotate": [0, 0, 360, "deg"], sepia: [0, 0, 100, "%"], invert: [0, 0, 100, "%"] };
  ED.filterCtl = (fields = Object.keys(FDEF), title = "Filters") => {
    const cur = String(ED.cur("filter")), vals = {};
    Object.keys(FDEF).forEach((k) => { const m = new RegExp("(?:^|\\s)" + k + "\\(([-\\d.]+)(px|%|deg)?\\)").exec(cur); let v = FDEF[k][0]; if (m) { v = parseFloat(m[1]); if (FDEF[k][3] === "%" && !m[2]) v *= 100; } vals[k] = v; });
    const wrap = h("div"), push = () => { const parts = Object.keys(FDEF).filter((k) => vals[k] !== FDEF[k][0]).map((k) => `${k}(${U.round(vals[k])}${FDEF[k][3]})`); ED.set({ filter: parts.join(" ") || null }, "Filter", "p:filter"); };
    fields.forEach((k) => wrap.append(ED.mini(k.replace("-", " "), vals[k], FDEF[k][1], FDEF[k][2], 1, (v) => { vals[k] = v; push(); }, FDEF[k][3])));
    return ED.block(title, ["filter"], wrap, "Visual filters applied to the element and its children");
  };
  ED.backdropCtl = () => {
    const m = /blur\(([\d.]+)px\)/.exec(String(ED.cur("backdrop-filter")));
    const w = ED.mini("Blur", m ? parseFloat(m[1]) : 0, 0, 40, 1, (v) => ED.set({ "backdrop-filter": v ? `blur(${v}px)` : null, "-webkit-backdrop-filter": v ? `blur(${v}px)` : null }, "Backdrop blur", "p:backdrop"), "px");
    return ED.block("Backdrop blur", ["backdrop-filter"], w, "Blurs whatever is behind a translucent element (frosted glass)");
  };
  ED.transformCtl = () => {
    const wrap = h("div"), num = (v, d) => (v && v !== "none" ? parseFloat(v) : d);
    const rot = num(ED.cur("rotate"), 0), sc = num(ED.cur("scale"), 1) * 100, tr = String(ED.cur("translate")).split(/\s+/), tx = parseFloat(tr[0]) || 0, ty = parseFloat(tr[1]) || 0;
    const sk = ED.ruleVal("transform"), skx = parseFloat((/skewX\(([-\d.]+)deg\)/.exec(sk) || [])[1]) || 0, sky = parseFloat((/skewY\(([-\d.]+)deg\)/.exec(sk) || [])[1]) || 0;
    wrap.append(ED.mini("Rotate", rot, -180, 180, 1, (v) => ED.set({ rotate: v ? v + "deg" : null }, "Rotate", "p:rotate"), "deg"));
    wrap.append(ED.mini("Scale %", sc, 10, 300, 1, (v) => ED.set({ scale: v === 100 ? null : U.round(v / 100, 3) }, "Scale", "p:scale"), "%"));
    let X = tx, Y = ty; const t = () => ED.set({ translate: X || Y ? `${X}px ${Y}px` : null }, "Move", "p:translate");
    wrap.append(ED.mini("Move X", tx, -400, 400, 1, (v) => { X = v; t(); }, "px"), ED.mini("Move Y", ty, -400, 400, 1, (v) => { Y = v; t(); }, "px"));
    let SX = skx, SY = sky; const s = () => ED.set({ transform: SX || SY ? `skewX(${SX}deg) skewY(${SY}deg)` : null }, "Skew", "p:skew");
    wrap.append(ED.mini("Skew X", skx, -45, 45, 1, (v) => { SX = v; s(); }, "deg"), ED.mini("Skew Y", sky, -45, 45, 1, (v) => { SY = v; s(); }, "deg"));
    wrap.append(ED.row("Origin", "transform-origin", ED.dd("transform-origin", [["50% 50%", "center"], ["0% 0%", "top left"], ["50% 0%", "top"], ["100% 0%", "top right"], ["0% 100%", "bottom left"], ["50% 100%", "bottom"], ["100% 100%", "bottom right"]])));
    return ED.block("Transform", ["rotate", "scale", "translate", "transform", "transform-origin"], wrap, "Rotate, scale, move and skew without affecting layout");
  };
  const EASE = [["ease", "ease"], ["linear", "linear"], ["ease-in", "ease-in"], ["ease-out", "ease-out"], ["ease-in-out", "ease-in-out"], ["cubic-bezier(0.34, 1.56, 0.64, 1)", "spring"]];
  ED.transitionCtl = () => {
    const raw = ED.ruleVal("transition", "normal") || getComputedStyle(ED.sel[0]).transition;
    const m = /^(\S+)\s+([\d.]+)(ms|s)\s+(cubic-bezier\([^)]*\)|[\w-]+)\s+([\d.]+)(ms|s)/.exec(raw) || [];
    const ms = (v, u) => (v === undefined ? 0 : u === "s" ? parseFloat(v) * 1000 : parseFloat(v));
    const t = { prop: m[1] || "all", dur: ms(m[2], m[3]), ease: m[4] || "ease", delay: ms(m[5], m[6]) };
    const push = () => ED.set({ transition: t.dur ? `${t.prop} ${Math.round(t.dur)}ms ${t.ease} ${Math.round(t.delay)}ms` : null }, "Transition", "p:transition", "normal");
    const wrap = h("div"), pr = h("select");
    ["all", "color", "background-color", "opacity", "transform", "box-shadow", "border-color", "width", "height"].forEach((p) => pr.append(new Option(p, p, false, p === t.prop)));
    pr.onchange = () => { t.prop = pr.value; push(); };
    wrap.append(ED.row("Animate", [], pr), ED.mini("Duration", t.dur, 0, 2000, 10, (v) => { t.dur = v; push(); }, "ms"), ED.mini("Delay", t.delay, 0, 2000, 10, (v) => { t.delay = v; push(); }, "ms"));
    const ez = h("select"); EASE.forEach(([v, l]) => ez.append(new Option(l, v, false, v === t.ease))); ez.onchange = () => { t.ease = ez.value; push(); };
    wrap.append(ED.row("Easing", [], ez), ED.note("Transitions belong to the normal state: they smooth the change to and from your hover/active/focus styles."));
    return ED.block("Transition", ["transition"], wrap, "How smoothly changes happen");
  };
  const ANIMS = ["none", "fadeIn", "slideUp", "pulse", "spin", "bounce", "shake"];
  ED.animationCtl = () => {
    const raw = ED.ruleVal("animation", "normal"), m = /pt-(\w+)\s+([\d.]+)ms\s+(cubic-bezier\([^)]*\)|[\w-]+)\s+([\d.]+)ms\s+(\S+)/.exec(raw) || [];
    const a = { name: m[1] || "none", dur: +m[2] || 800, ease: m[3] || "ease", delay: +m[4] || 0, iter: m[5] || "1" };
    const push = () => ED.set({ animation: a.name === "none" ? null : `pt-${a.name} ${Math.round(a.dur)}ms ${a.ease} ${Math.round(a.delay)}ms ${a.iter} both` }, "Animation", "p:animation", "normal");
    const wrap = h("div"), sel = h("select"); ANIMS.forEach((n) => sel.append(new Option(n === "none" ? "None" : n, n, false, n === a.name))); sel.onchange = () => { a.name = sel.value; push(); };
    const it = h("select"); [["1", "once"], ["2", "twice"], ["3", "3 times"], ["infinite", "forever"]].forEach(([v, l]) => it.append(new Option(l, v, false, v === a.iter))); it.onchange = () => { a.iter = it.value; push(); };
    const ez = h("select"); EASE.forEach(([v, l]) => ez.append(new Option(l, v, false, v === a.ease))); ez.onchange = () => { a.ease = ez.value; push(); };
    wrap.append(ED.row("Preset", [], sel), ED.mini("Duration", a.dur, 100, 5000, 50, (v) => { a.dur = v; push(); }, "ms"), ED.mini("Delay", a.delay, 0, 3000, 50, (v) => { a.delay = v; push(); }, "ms"), ED.row("Repeat", [], it), ED.row("Easing", [], ez));
    const pv = h("button", "btn", ED.icon("play", 13) + "Replay"); pv.onclick = () => ED.sel.forEach((e) => e.getAnimations().forEach((x) => { x.cancel(); x.play(); }));
    wrap.append(pv);
    return ED.block("Animation", ["animation"], wrap, "Entrance and attention animations");
  };
  const HOVER = {
    Lift: { translate: "0px -4px", "box-shadow": "0px 10px 24px 0px rgba(0,0,0,0.25)" }, Grow: { scale: "1.06" }, Dim: { opacity: "0.7" },
    Brighten: { filter: "brightness(115%)" }, Glow: { "box-shadow": "0px 0px 18px 2px rgba(79,140,255,0.75)" }, Underline: { "text-decoration-line": "underline" },
  };
  ED.hoverPresets = () => {
    const wrap = h("div"), chips = h("div", "chips");
    Object.entries(HOVER).forEach(([n, props]) => {
      const c = h("button", "chip", n); c.title = `Adds a ${n.toLowerCase()} effect on hover with a smooth transition`;
      c.onclick = () => {
        PT.commit("Hover effect: " + n, null, ED.targets(), (r, sel) => {
          r.label = ED.labels()[sel] || sel; r.s.hover = { ...(r.s.hover || {}), ...props };
          r.s.normal = r.s.normal || {}; if (!r.s.normal.transition) r.s.normal.transition = "all 200ms ease 0ms";
        });
        ED.state = "hover"; ED.syncForce(); ED.renderPanel(); ED.toast(`"${n}" added to the Hover state. Fine-tune it with the controls.`);
      };
      chips.append(c);
    });
    wrap.append(chips, ED.note("One click adds a hover style plus a smooth transition. You can tweak it afterwards in the Hover state."));
    return ED.block("Hover effects", [], wrap, "Quick hover presets");
  };
})();
