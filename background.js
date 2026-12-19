/*! PageTweak Pro | Copyright (c) 2026 Laks Soni (Soniji) | MIT License | https://github.com/YOUR-USERNAME/pagetweak */
// Injects the editor into the current tab when the toolbar icon (or Alt+Shift+E) is used.
// The responsive preview now runs inside the page (editor/preview.js), so the browser window is never resized.
const FILES = [
  "lib/core.js",
  "editor/brand.js",
  "editor/ui.js",
  "editor/controls.js",
  "editor/panels.js",
  "editor/overlay.js",
  "editor/preview.js",
  "editor/main.js",
];

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: FILES });
  } catch (e) {
    console.warn("PageTweak can't run on this page:", e.message);
  }
});
