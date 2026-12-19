/*!
 * PageTweak Pro — Visual Website Editor
 * Created by Laks Soni (Soniji)
 * Copyright (c) 2026 Laks Soni (Soniji). All rights reserved under the MIT License (see LICENSE).
 * You may use and modify this code, but this copyright notice must be kept in all copies.
 */
/* PageTweak core: utilities, change model, undo/redo history, CSS generation,
 * DOM application, persistence and export. Runs on every page (tiny) and in the editor. */
(() => {
  if (window.PT && window.PT.core) return;
  const PT = (window.PT = window.PT || {});
  PT.core = true;
  PT.author = "Laks Soni (Soniji)";
  PT.BRAND = { product: "PageTweak Pro", name: "Laks Soni", handle: "Soniji", year: 2026, license: "MIT" };
  PT.product = "PageTweak Pro";

  // ------------------------------------------------------------------ utils
  const U = (PT.util = {});
  U.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  U.px = (v) => parseFloat(v) || 0;
  U.clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  U.same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  U.uid = () => Math.random().toString(36).slice(2, 9);
  U.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  U.round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
  U.splitTop = (str, sep = ",") => {
    const out = []; let depth = 0, cur = "", q = "";
    for (const ch of String(str)) {
      if (q) { cur += ch; if (ch === q) q = ""; continue; }
      if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
      if (ch === "(") depth++; if (ch === ")") depth--;
      if (ch === sep && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out;
  };

  // colors: normalise anything the browser understands through a canvas context
  let cv;
  U.parseColor = (str) => {
    str = String(str || "").trim(); if (!str) return null;
    if (str === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
    cv = cv || document.createElement("canvas").getContext("2d");
    cv.fillStyle = "#000"; cv.fillStyle = str; const a = cv.fillStyle;
    cv.fillStyle = "#fff"; cv.fillStyle = str; const b = cv.fillStyle;
    if (a !== b) return null;
    let m;
    if ((m = /^#([0-9a-f]{6})$/i.exec(a))) { const n = parseInt(m[1], 16); return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 }; }
    if ((m = /^rgba?\(([^)]+)\)/.exec(a))) { const p = m[1].split(",").map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] }; }
    return null;
  };
  U.rgb2hsl = ({ r, g, b }) => {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; }
    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
  };
  const hx = (n) => Math.round(n).toString(16).padStart(2, "0");
  U.hex6 = (c) => "#" + hx(c.r) + hx(c.g) + hx(c.b);
  U.fmtColor = (c, fmt = "hex") => {
    if (!c) return "";
    const a = +c.a.toFixed(2);
    if (fmt === "rgb") return a < 1 ? `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${a})` : `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`;
    if (fmt === "hsl") { const h = U.rgb2hsl(c); return a < 1 ? `hsla(${h.h}, ${h.s}%, ${h.l}%, ${a})` : `hsl(${h.h}, ${h.s}%, ${h.l}%)`; }
    return U.hex6(c) + (a < 1 ? hx(a * 255) : "");
  };
  U.lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  U.contrast = (a, b) => { const x = U.lum(a), y = U.lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  // shadows (single shadow round trip)
  U.parseShadow = (str) => {
    if (!str || str === "none") return null;
    const parts = U.splitTop(str);
    const first = parts[0].trim(), inset = /\binset\b/.test(first), rest = first.replace(/\binset\b/, "").trim();
    const cm = rest.match(/(?:rgba?|hsla?|color|oklch|lab|lch|oklab)\([^)]*\)|#[0-9a-f]{3,8}\b/i);
    const color = cm ? cm[0] : ((rest.match(/(?:^|\s)([a-z]+)(?=\s|$)/i) || [])[1] || "rgba(0,0,0,0.25)");
    const nums = (rest.replace(color, "").match(/-?[\d.]+/g) || []).map(parseFloat);
    return { inset, x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0, color, multi: parts.length > 1 };
  };
  U.composeShadow = (s) => `${s.inset ? "inset " : ""}${s.x}px ${s.y}px ${s.blur}px ${s.spread}px ${s.color}`;

  // selectors
  U.label = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
    (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).filter((c) => !/^pt-/.test(c)).slice(0, 2).join(".") : "");
  // Classes worth anchoring a selector on (skips state/utility/generated names that change at runtime)
  const stableClasses = (el) => [...el.classList].filter((c) => !/^pt-/.test(c) && /^[a-zA-Z_-][\w-]{0,40}$/.test(c) && !/\d{3,}/.test(c) && !/^(active|open|opened|show|shown|hide|hidden|visible|selected|current|focus|focused|hover|disabled|loading|loaded|is-|has-|js-|ng-|css-|sc-|svelte-)/i.test(c)).slice(0, 3);
  const unique = (sel, el) => { try { const l = document.querySelectorAll(sel); return l.length === 1 && l[0] === el; } catch (e) { return false; } };
  // Readable, stable, unique selector: #id > tag.class > short chain anchored on the nearest unique ancestor.
  U.cssPath = (el) => {
    if (el === document.documentElement) return "html";
    if (el === document.body) return "body";
    const seg = (n, withNth) => {
      let s = n.tagName.toLowerCase();
      if (n.id && /^[A-Za-z][\w-]*$/.test(n.id)) s += "#" + CSS.escape(n.id);
      else s += stableClasses(n).map((c) => "." + CSS.escape(c)).join("");
      const p = n.parentElement;
      if (withNth && p && p.children.length > 1) s += `:nth-child(${[...p.children].indexOf(n) + 1})`;
      return s;
    };
    if (el.id && unique("#" + CSS.escape(el.id), el)) return "#" + CSS.escape(el.id);
    const own = seg(el, false); if (own !== el.tagName.toLowerCase() && unique(own, el)) return own;
    const parts = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (n === document.body) { parts.unshift("body"); break; }
      if (n === document.documentElement) { parts.unshift("html"); break; }
      if (n !== el && n.id && unique("#" + CSS.escape(n.id), n)) { parts.unshift("#" + CSS.escape(n.id)); break; }
      parts.unshift(seg(n, true));
      const cand = parts.join(" > ");
      if (n !== el && cand.indexOf(" > ") > 0 && unique(cand, el)) return cand;
    }
    const path = parts.join(" > ");
    if (unique(path, el)) return path;
    // last resort: pure structural path
    const pure = []; for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) { const p = n.parentElement; pure.unshift(n.tagName.toLowerCase() + (p ? `:nth-child(${[...p.children].indexOf(n) + 1})` : "")); }
    return "body > " + pure.join(" > ");
  };
  U.similarSel = (el) => {
    const cls = stableClasses(el);
    if (!cls.length) return null;
    const s = el.tagName.toLowerCase() + cls.map((c) => "." + CSS.escape(c)).join("");
    try { return document.querySelectorAll(s).length ? s : null; } catch (e) { return null; }
  };

  // ------------------------------------------------------------------ events
  const listeners = {};
  PT.on = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
  PT.off = (ev, fn) => { listeners[ev] = (listeners[ev] || []).filter((f) => f !== fn); };
  const emit = (PT.emit = (ev, d) => (listeners[ev] || []).forEach((f) => { try { f(d); } catch (e) { console.error("[PageTweak]", e); } }));

  // ------------------------------------------------------------------ model
  // rules: { selector: { label, s:{normal:{prop:val}, hover:{}, active:{}, focus:{}}, html?, attrs?:{}, removed? } }
  PT.rules = {};
  PT.dirty = false;
  PT.paused = false;
  PT.forced = false; // editor sets true so preview classes (.pt-f-hover) are emitted
  PT.STATES = { normal: "", hover: ":hover", active: ":active", focus: ":focus" };
  PT.KEYFRAMES = {
    "pt-fadeIn": "@keyframes pt-fadeIn{from{opacity:0}to{opacity:1}}",
    "pt-slideUp": "@keyframes pt-slideUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}",
    "pt-pulse": "@keyframes pt-pulse{0%,100%{scale:1}50%{scale:1.06}}",
    "pt-spin": "@keyframes pt-spin{to{rotate:360deg}}",
    "pt-bounce": "@keyframes pt-bounce{0%,100%{translate:0 0}50%{translate:0 -12px}}",
    "pt-shake": "@keyframes pt-shake{0%,100%{translate:0 0}25%{translate:-6px 0}75%{translate:6px 0}}",
  };

  const isEmpty = (r) => !r || (!Object.values(r.s || {}).some((st) => Object.keys(st).length) && r.html === undefined && !(r.attrs && Object.keys(r.attrs).length));
  const prune = (sel) => { if (isEmpty(PT.rules[sel])) delete PT.rules[sel]; };

  PT.genCSS = (rules, o = {}) => {
    const imp = o.important === false ? "" : " !important";
    let out = ""; const used = new Set();
    for (const [sel, r] of Object.entries(rules)) {
      let block = "";
      for (const [st, pseudo] of Object.entries(PT.STATES)) {
        const props = r.s && r.s[st]; if (!props) continue;
        const decl = Object.entries(props).filter(([, v]) => v !== "" && v != null).map(([p, v]) => {
          const m = /pt-\w+/.exec(v); if (p === "animation" && m) used.add(m[0]);
          return `  ${p}: ${v}${imp};`;
        }).join("\n");
        if (!decl) continue;
        const fsel = o.forced && st !== "normal" ? `${sel}${pseudo}, ${sel}.pt-f-${st}` : `${sel}${pseudo}`;
        block += `${fsel} {\n${decl}\n}\n`;
      }
      if (block) out += (o.comments ? `/* ${(r.label || sel).replace(/\*\//g, "")} */\n` : "") + block + "\n";
    }
    const kf = [...used].map((n) => PT.KEYFRAMES[n]).filter(Boolean).join("\n");
    return (kf ? kf + "\n\n" : "") + out;
  };

  // ---- applying to the DOM
  const origs = new WeakMap(), touched = new Set();
  let styleEl = null;
  PT.origOf = (el) => { let o = origs.get(el); if (!o) { o = { html: el.innerHTML, attrs: {}, applied: {}, hasHtml: false, lastSet: null }; origs.set(el, o); } return o; };
  PT.safeHTML = (html) => {
    const t = document.createElement("template"); t.innerHTML = html;
    t.content.querySelectorAll("script,iframe,object,embed").forEach((n) => n.remove());
    t.content.querySelectorAll("*").forEach((n) => [...n.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name);
    }));
    return t.innerHTML;
  };
  function restoreEl(el) {
    const o = PT.origOf(el);
    if (o.hasHtml) { el.innerHTML = o.html; o.hasHtml = false; }
    Object.keys(o.applied).forEach((n) => restoreAttr(el, o, n));
  }
  function restoreAttr(el, o, n) {
    const v = o.attrs[n];
    if (v === null || v === undefined) el.removeAttribute(n); else el.setAttribute(n, v);
    delete o.attrs[n]; delete o.applied[n];
  }
  function applyDom(rules) {
    const want = new Map();
    for (const [sel, r] of Object.entries(rules)) {
      if (r.html === undefined && !(r.attrs && Object.keys(r.attrs).length)) continue;
      let els; try { els = document.querySelectorAll(sel); } catch (e) { continue; }
      els.forEach((el) => {
        const w = want.get(el) || { attrs: {} };
        if (r.html !== undefined) w.html = r.html;
        Object.assign(w.attrs, r.attrs || {});
        want.set(el, w);
      });
    }
    touched.forEach((el) => { if (!want.has(el)) { restoreEl(el); touched.delete(el); } });
    want.forEach((w, el) => {
      const o = PT.origOf(el); touched.add(el);
      if (w.html !== undefined) {
        if (el !== PT.editingEl && el.innerHTML !== w.html && el.innerHTML !== o.lastSet) { el.innerHTML = PT.safeHTML(w.html); o.lastSet = el.innerHTML; }
        o.hasHtml = true;
      } else if (o.hasHtml) { el.innerHTML = o.html; o.hasHtml = false; }
      Object.keys(o.applied).forEach((n) => { if (!(n in w.attrs)) restoreAttr(el, o, n); });
      Object.entries(w.attrs).forEach(([n, v]) => {
        if (!(n in o.attrs)) o.attrs[n] = el.getAttribute(n);
        if (v === null) el.removeAttribute(n); else if (el.getAttribute(n) !== v) el.setAttribute(n, v);
        o.applied[n] = 1;
      });
    });
    if (PT.observer) PT.observer.takeRecords();
  }

  PT.render = () => {
    const rules = PT.paused ? {} : PT.rules;
    const parent = document.head || document.documentElement;
    if (!parent) { // extremely early: try again once the document has a root
      if (!PT._waiting) { PT._waiting = true; document.addEventListener("readystatechange", () => { PT._waiting = false; PT.render(); }, { once: true }); }
      return;
    }
    if (!styleEl) { styleEl = document.createElement("style"); styleEl.id = "pt-applied"; }
    if (!styleEl.isConnected) parent.appendChild(styleEl);
    styleEl.textContent = PT.genCSS(rules, { forced: PT.forced });
    try { applyDom(rules); } catch (e) { console.error("[PageTweak] applyDom", e); }
    emit("render");
  };
  PT.setPaused = (b) => { PT.paused = !!b; PT.render(); emit("paused", PT.paused); };
  PT.hasDomOps = () => Object.values(PT.rules).some((r) => r.html !== undefined || (r.attrs && Object.keys(r.attrs).length));
  PT.watch = () => {
    if (PT.observer) return;
    if (!document.documentElement) { document.addEventListener("readystatechange", PT.watch, { once: true }); return; }
    let queued = false;
    PT.observer = new MutationObserver(() => {
      if (styleEl && !styleEl.isConnected) (document.head || document.documentElement).appendChild(styleEl);
      if (!PT.hasDomOps() || queued) return;
      queued = true; // microtask: runs before the browser paints, so re-rendered text never flashes back to the original
      queueMicrotask(() => { queued = false; applyDom(PT.paused ? {} : PT.rules); });
    });
    PT.observer.observe(document.documentElement, { childList: true, subtree: true });
  };

  // ---- history + commit
  const H = (PT.history = { entries: [], ptr: 0 });
  const applyChanges = (changes, which) => changes.forEach((c) => {
    const v = U.clone(c[which]); if (v == null) delete PT.rules[c.sel]; else PT.rules[c.sel] = v;
  });
  const sameSels = (a, b) => a.changes.length === b.changes.length && b.changes.every((c) => a.changes.some((x) => x.sel === c.sel));
  function pushHistory(e) {
    const now = (e.t = Date.now()), last = H.entries[H.ptr - 1];
    if (e.key && last && last.key === e.key && now - last.t < 700 && H.ptr === H.entries.length && last.changes && sameSels(last, e)) {
      e.changes.forEach((c) => { last.changes.find((x) => x.sel === c.sel).after = c.after; });
      last.t = now; emit("history"); return;
    }
    H.entries.length = H.ptr; H.entries.push(e); H.ptr = H.entries.length;
    if (H.entries.length > 300) { H.entries.shift(); H.ptr--; }
    emit("history");
  }
  PT.commit = (label, key, sels, fn) => {
    sels = [...new Set(sels)];
    const changes = sels.map((sel) => ({ sel, before: U.clone(PT.rules[sel]) ?? null }));
    changes.forEach((c) => {
      const r = PT.rules[c.sel] || (PT.rules[c.sel] = { s: {} });
      fn(r, c.sel); if (!r.s) r.s = {};
      prune(c.sel); c.after = U.clone(PT.rules[c.sel]) ?? null;
    });
    const real = changes.filter((c) => !U.same(c.before, c.after));
    if (!real.length) return false;
    pushHistory({ label, key, changes: real });
    PT.dirty = true; PT.render(); emit("change"); return true;
  };
  PT.pushCustom = (label, undo, redo) => { pushHistory({ label, custom: { undo, redo } }); PT.dirty = true; emit("change"); };
  const settle = () => { PT.dirty = true; PT.render(); emit("change"); emit("history"); emit("timetravel"); };
  PT.undo = () => {
    if (H.ptr <= 0) return false;
    const e = H.entries[--H.ptr];
    if (e.custom) e.custom.undo(); else applyChanges(e.changes, "before");
    settle(); return true;
  };
  PT.redo = () => {
    if (H.ptr >= H.entries.length) return false;
    const e = H.entries[H.ptr++];
    if (e.custom) e.custom.redo(); else applyChanges(e.changes, "after");
    settle(); return true;
  };
  PT.jumpTo = (i) => { while (H.ptr > i && PT.undo()); while (H.ptr < i && PT.redo()); };

  // ---- edit helpers
  const badVal = (v) => /[{}]|<\/style/i.test(v);
  PT.setProps = (sels, state, props, o = {}) => PT.commit(o.label || "Style change", o.key, sels, (r, sel) => {
    if (o.labels && o.labels[sel]) r.label = o.labels[sel];
    const p = typeof props === "function" ? props(sel) : props;
    const st = (r.s[state] = r.s[state] || {});
    for (const [k, v] of Object.entries(p || {})) {
      if (v == null || v === "") delete st[k]; else if (!badVal(String(v))) st[k] = String(v);
    }
    if (!Object.keys(st).length) delete r.s[state];
    if (o.removed !== undefined) { if (o.removed) r.removed = true; else delete r.removed; }
  });
  PT.setHTML = (sels, html, o = {}) => PT.commit(o.label || "Edit text", o.key, sels, (r, sel) => {
    if (o.labels && o.labels[sel]) r.label = o.labels[sel];
    if (html === undefined) delete r.html; else r.html = html;
  });
  PT.setAttr = (sels, name, val, o = {}) => PT.commit(o.label || "Edit " + name, o.key, sels, (r, sel) => {
    if (o.labels && o.labels[sel]) r.label = o.labels[sel];
    r.attrs = r.attrs || {};
    if (val === undefined) delete r.attrs[name]; else r.attrs[name] = val;
    if (!Object.keys(r.attrs).length) delete r.attrs;
  });
  PT.resetRule = (sels, label = "Reset element") => PT.commit(label, null, sels, (r) => { r.s = {}; delete r.html; delete r.attrs; delete r.removed; });
  PT.resetAll = () => PT.resetRule(Object.keys(PT.rules), "Reset all changes");
  PT.replaceRules = (next, label = "Restore version") => {
    const sels = [...new Set([...Object.keys(PT.rules), ...Object.keys(next)])];
    return PT.commit(label, null, sels, (r, sel) => {
      Object.keys(r).forEach((k) => delete r[k]);
      if (next[sel]) Object.assign(r, U.clone(next[sel]));
    });
  };
  PT.stats = () => {
    let props = 0;
    Object.values(PT.rules).forEach((r) => Object.values(r.s || {}).forEach((st) => (props += Object.keys(st).length)));
    return { elements: Object.keys(PT.rules).length, props };
  };

  // ------------------------------------------------------------------ persistence
  const KEY = () => "pt:v1:" + location.origin;
  const store = (PT.store = {
    async load() {
      try { const o = await chrome.storage.local.get(KEY()); return o[KEY()] || {}; }
      catch (e) { console.warn("[PageTweak] load failed", e); return {}; }
    },
    sessionFor(rec, scope) { return scope === "site" ? rec.site : rec.pages && rec.pages[location.pathname]; },
    merged(rec) {
      const out = {};
      const put = (s) => { if (s && s.enabled !== false) for (const [k, v] of Object.entries(s.rules || {})) out[k] = U.clone(v); };
      put(rec.site); put(rec.pages && rec.pages[location.pathname]);
      return out;
    },
    detectScope(rec) { return rec.pages && rec.pages[location.pathname] ? "page" : rec.site ? "site" : "page"; },
    // Throws on quota errors; callers surface the message.
    async save(scope, o = {}) {
      const rec = await store.load(); rec.pages = rec.pages || {};
      const prev = store.sessionFor(rec, scope);
      const sess = { rules: U.clone(PT.rules), updated: Date.now(), enabled: o.enabled ?? (prev ? prev.enabled : true) !== false, versions: (prev && prev.versions) || [] };
      sess.versions.push({ id: U.uid(), name: o.name || "Version " + (sess.versions.length + 1), t: Date.now(), rules: U.clone(PT.rules) });
      sess.versions = sess.versions.slice(-15);
      if (scope === "site") { rec.site = sess; delete rec.pages[location.pathname]; } // avoid a stale page copy overriding the site copy
      else rec.pages[location.pathname] = sess;
      await chrome.storage.local.set({ [KEY()]: rec });
      PT.record = rec; PT.scope = scope; PT.dirty = false; PT.savedOnce = true; emit("saved");
      return sess;
    },
    async setEnabled(scope, enabled) {
      const rec = await store.load(); const s = store.sessionFor(rec, scope); if (!s) return false;
      s.enabled = enabled; await chrome.storage.local.set({ [KEY()]: rec }); PT.record = rec; return true;
    },
    async clear(scope) {
      const rec = await store.load();
      if (scope === "site") delete rec.site; else if (rec.pages) delete rec.pages[location.pathname];
      await chrome.storage.local.set({ [KEY()]: rec }); PT.record = rec; emit("saved");
    },
  });
  PT.ensureLoaded = async () => {
    if (PT.loaded) return PT.record;
    PT.loaded = true;
    PT.record = await store.load(); PT.scope = store.detectScope(PT.record);
    if (!Object.keys(PT.rules).length) { PT.rules = store.merged(PT.record); }
    return PT.record;
  };

  // ------------------------------------------------------------------ export
  PT.contentChanges = () => Object.entries(PT.rules).flatMap(([sel, r]) => [
    ...(r.html !== undefined ? [{ sel, type: "text/html", value: r.html }] : []),
    ...Object.entries(r.attrs || {}).map(([n, v]) => ({ sel, type: "attribute:" + n, value: v === null ? "(removed)" : String(v).slice(0, 120) })),
  ]);
  PT.exportCSS = (o = {}) => {
    const head = `/* PageTweak Pro export — created with PageTweak Pro by Laks Soni (Soniji)\n   Page: ${location.href}\n   Date: ${new Date().toISOString()}\n   These rules came from live edits made in your browser. They do not change the website's source code or server;\n   add them to your own stylesheet or a "custom CSS" setting to make them permanent. */\n\n`;
    const css = PT.genCSS(PT.rules, { important: o.important !== false, comments: true });
    const cc = PT.contentChanges();
    const notes = cc.length ? "\n/* Content changes (text/attributes) cannot be expressed as CSS. They are in the JSON export:\n" + cc.map((c) => `   ${c.sel}  [${c.type}]`).join("\n") + "\n*/\n" : "";
    return head + (css || "/* No style changes yet. */\n") + notes;
  };
  PT.exportJSON = () => JSON.stringify({ tool: "PageTweak Pro", author: "Laks Soni (Soniji)", version: 1, url: location.href, origin: location.origin, exportedAt: new Date().toISOString(), stats: PT.stats(), rules: PT.rules }, null, 2);
  PT.importJSON = (text) => {
    let d; try { d = JSON.parse(text); } catch (e) { throw new Error("That file is not valid JSON."); }
    const rules = d && d.rules;
    if (!rules || typeof rules !== "object") throw new Error("No PageTweak rules found in that file.");
    const clean = {};
    for (const [sel, r] of Object.entries(rules)) {
      if (!r || typeof r !== "object" || typeof r.s !== "object") continue;
      try { document.querySelector(sel); } catch (e) { continue; }
      const nr = { label: String(r.label || sel).slice(0, 120), s: {} };
      for (const [st, props] of Object.entries(r.s)) {
        if (!(st in PT.STATES) || typeof props !== "object") continue;
        nr.s[st] = {};
        for (const [p, v] of Object.entries(props)) if (/^[a-z-]+$/.test(p) && typeof v === "string" && !badVal(v)) nr.s[st][p] = v;
      }
      if (typeof r.html === "string") nr.html = r.html;
      if (r.attrs && typeof r.attrs === "object") { nr.attrs = {}; for (const [n, v] of Object.entries(r.attrs)) if (/^[a-z-]+$/.test(n) && (v === null || typeof v === "string")) nr.attrs[n] = v; }
      if (r.removed) nr.removed = true;
      clean[sel] = nr;
    }
    if (!Object.keys(clean).length) throw new Error("The file contained no usable rules for this page.");
    PT.replaceRules(clean, "Import JSON");
    return Object.keys(clean).length;
  };
  PT.cleanHTML = () => {
    const c = document.documentElement.cloneNode(true);
    c.querySelector("#pt-host")?.remove(); c.querySelector("#pt-editor-style")?.remove();
    c.querySelectorAll("[contenteditable]").forEach((e) => e.removeAttribute("contenteditable"));
    c.querySelectorAll("[data-pt-clone]").forEach((e) => e.removeAttribute("data-pt-clone"));
    [c, ...c.querySelectorAll("[class]")].forEach((e) => {
      [...e.classList].filter((k) => /^pt-/.test(k)).forEach((k) => e.classList.remove(k));
      if (!e.getAttribute("class")) e.removeAttribute("class");
    });
    c.style.removeProperty("--pt-cur"); if (!c.getAttribute("style")) c.removeAttribute("style");
    return "<!DOCTYPE html>\n" + c.outerHTML;
  };
  PT.download = (name, text, type = "text/plain") => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.documentElement.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  PT.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0";
      document.documentElement.appendChild(t); t.select(); let ok = false;
      try { ok = document.execCommand("copy"); } catch (e2) { /* ignore */ }
      t.remove(); return ok;
    }
  };
})();
