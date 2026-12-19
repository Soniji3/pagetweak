/*!
 * PageTweak Pro — Visual Website Editor
 * Created by Laks Soni (Soniji)
 * Copyright (c) 2026 Laks Soni (Soniji). All rights reserved under the MIT License (see LICENSE).
 * You may use and modify this code, but this copyright notice must be kept in all copies.
 */
/* PageTweak entry: runs each time the toolbar icon is clicked. First run initialises, later runs toggle. */
(() => {
  const PT = window.PT, ED = PT && PT.ed;
  if (!ED || !ED.uiLoaded || !ED.controlsLoaded || !ED.panelsLoaded || !ED.overlayLoaded) { console.warn("[PageTweak] editor modules missing"); return; }
  if (ED.mainLoaded) { ED.toggle(); return; }
  ED.mainLoaded = true;

  PT.on("timetravel", () => { if (!ED.on) return; ED.refreshSel(); ED.renderPanel(); ED.syncColors(); ED.draw(); });
  PT.on("history", () => { if (ED.on && ED.tab === "log" && !ED.root.querySelector("#pbody :focus")) ED.renderBody(); });
  PT.on("change", () => { if (ED.on) ED.draw(); });

  let closeWarned = false;
  ED.toggle = async () => {
    if (!ED.on) {
      try { await PT.ensureLoaded(); } catch (e) { console.warn("[PageTweak]", e); }
      PT.watch(); PT.forced = true;
      ED.build();
      if (!ED.styleTag) { ED.styleTag = document.createElement("style"); ED.styleTag.id = "pt-editor-style"; ED.styleTag.textContent = "html.pt-on,html.pt-on *{cursor:var(--pt-cur,default)!important}"; }
      ED.on = true; closeWarned = false;
      document.documentElement.append(ED.host, ED.styleTag); document.documentElement.classList.add("pt-on");
      ED.attach(); PT.render(); ED.setTool(ED.tool); ED.renderPanel(); ED.applyPanelPos();
      const n = Object.keys(PT.rules).length;
      ED.toast(n ? `Loaded ${n} saved edit${n === 1 ? "" : "s"} for this ${PT.scope}. Click any element to keep editing.` : "Click any element to start editing. Press ? for help.", "", 4200);
    } else {
      if (PT.dirty && !closeWarned) { closeWarned = true; ED.toast("You have unsaved edits. Click Save, or close again to leave without saving (edits stay on the page until you reload).", "err", 5000); return; }
      if (ED.editing) ED.editing.blur();
      ED.closePreview && ED.closePreview();
      ED.on = false; ED.detach(); ED.select(null);
      PT.forced = false; PT.render();
      document.querySelectorAll(".pt-f-hover,.pt-f-active,.pt-f-focus").forEach((e) => e.classList.remove("pt-f-hover", "pt-f-active", "pt-f-focus"));
      ED.host.remove(); ED.styleTag.remove(); document.documentElement.classList.remove("pt-on"); document.documentElement.style.removeProperty("--pt-cur");
    }
  };
  ED.toggle();
})();
