/*!
 * PageTweak Pro — Visual Website Editor
 * Created by Laks Soni (Soniji)
 * Copyright (c) 2026 Laks Soni (Soniji). All rights reserved under the MIT License (see LICENSE).
 * You may use and modify this code, but this copyright notice must be kept in all copies.
 */
/* Runs on every page at document_start. Re-applies the user's saved edits for this site.
 * It only reads this origin's own saved data; it never talks to the network. */
(async () => {
  if (window.__ptAutoloaded || !window.PT || !PT.store) return;
  window.__ptAutoloaded = true;
  try {
    const rec = await PT.ensureLoaded();
    if (Object.keys(PT.rules).length) { PT.render(); PT.watch(); }
    // DOM-dependent edits (text, images) need the elements to exist
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => PT.render(), { once: true });
    void rec;
  } catch (e) { console.warn("[PageTweak] autoload failed", e); }
})();
