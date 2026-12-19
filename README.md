<p align="center">
  <img src="assets/logo.png" alt="Laks Soni (Soniji), creator of PageTweak Pro" width="190">
</p>

<h1 align="center">PageTweak Pro</h1>
<p align="center"><b>Created by Laks Soni (Soniji)</b><br>
Visual website editor for Chrome &amp; Edge · Manifest V3 · MIT License</p>

> **Created by Laks Soni (Soniji)** · Copyright © 2026 Laks Soni (Soniji) · [MIT License](LICENSE)

PageTweak Pro is an original browser extension designed and built by **Laks Soni (Soniji)**.
If you use, fork, or redistribute it, please keep the copyright notice and credit **Laks Soni (Soniji)** as the original author.

Version 2.0

Visual website editor for Chrome / Edge (Manifest V3). Select any element, restyle it live,
undo/redo everything, save edits per site, and export clean CSS.

## Install

1. `chrome://extensions` → enable **Developer mode** → **Load unpacked** → choose this folder.
2. Open any http(s) page and click the toolbar icon (or press **Alt+Shift+E**).

## Live changes vs. exported changes
   
Everything you do is a **temporary, local change in your browser**. It does not touch the real site's
source or server. Use **Save** to keep edits in this browser (re-applied on your next visit) and **Export**
to take them elsewhere (CSS file, JSON, HTML snapshot).

## Layout
- **Left toolbar** – Select, Guides, Inspector, Accessibility, Move, Margin, Padding, Align, Resize, Hue,
  Shadow, Font, Edit text, Search, Extract (hotkeys shown in tooltips) + text/background/border color circles.
- **Top bar** – Undo, Redo, Compare original, Save, Export, responsive preview, help, panel toggle, close.
- **Properties panel** (drag, resize from the left edge, collapse) – Layout · Text · Style · Effects · Content · CSS · Log.
  Edit the **Normal / Hover / Active / Focus** state, apply to **This element** or **All similar**.
- **Bottom bar** – selected element, size, edited/unsaved status, hint for the active tool.

## Key shortcuts
Click select · Shift+click multi · double-click edit text · `[` `]` `,` `.` navigate parent/child/siblings ·
Alt = measure distance · Ctrl+Z / Ctrl+Shift+Z · Ctrl+S save · Ctrl+D duplicate · Delete remove ·
K lock · ? help.

## Responsive preview (in the page, not the window)
The device buttons (phone / tablet / laptop, or any width you type) open a **live preview inside the editor**:
a snapshot of the page, including your edits, rendered in a frame of that width, so real `@media` rules apply.
Your browser window is **never resized**. Click an element in the preview to select it; changes you make in the
panel refresh the preview automatically; `Esc` closes it. It is a static snapshot, so page scripts do not run in it.
On small screens the device buttons live in the **"…" menu**.

## Search tool (S)
Type a **class** (`card`), an **#id**, any **CSS selector** (`.btn`, `h2`) or **text** from the page. You get a
results list showing how each match was found; click a result to jump to it, or **Edit all in panel**.
When the query is a selector/class, edits apply to every match as **one clean CSS rule** (for example `.card { … }`).

## Tooltips
Hover any tool or button for a large tooltip with its name, shortcut and a plain-language explanation.

## Design (sticker theme)
Dark-navy panels with cream rings, a scalloped "die-cut" sticker look, colour-coded tool circles, and the
PageTweak sticker logo (drawn in code, so it stays sharp at any size).
- **Top bar:** logo · undo · redo · compare · Save · Export · device previews · dock · help · panel · close.
  The bar spans the page width, so the **dock** button moves it to the bottom (remembered) if it covers a site's header.
- **Use your own logo image instead of the drawn sticker:** put it in `assets/` (e.g. `assets/logo-badge.png`),
  set `BADGE_FILE = "assets/logo-badge.png"` in `editor/brand.js`, and add that path to
  `web_accessible_resources` in `manifest.json`. Then reload the extension.
- **Browser toolbar icon / portrait:** `assets/icon-16|32|48|128.png` (portrait avatar is shown in the Help dialog).
- Colours live in the `:host{--blue:…}` variables at the top of the "Sticker theme" block in `editor/ui.js`.

## Permissions (why each is needed)
- `activeTab` + `scripting` – inject the editor into the tab when you click the icon.
- `storage` – keep saved edits and panel position in the browser.
- content script on http/https at `document_start` – only to **re-apply your own saved edits**. It reads
  this site's saved data and adds one `<style>` tag; it makes no network requests.

## Code map
- `lib/core.js` – change model, undo/redo history, CSS generation, DOM application, persistence, export
- `lib/autoload.js` – re-applies saved edits on page load
- `editor/ui.js` – shadow-DOM shell, theme, top bar, panel chrome, toasts, modal
- `editor/controls.js` – edit plumbing + widgets (color, spacing, shadow, gradient, filters, transform, motion)
- `editor/panels.js` – the seven tabs, Save / Export / Help dialogs
- `editor/overlay.js` – hover/selection/measure overlay, toolbar tools, drag + snapping, keyboard, events
- `editor/preview.js` – in-page responsive preview
- `editor/main.js` – toggle / lifecycle · `background.js` – injection only

## Known limits
- Sites that render inside Shadow DOM or cross-origin iframes can't be edited.
- The responsive preview is a static snapshot (no page scripts, lazy-loaded images may be missing).
- Eyedropper needs Chrome 95+ on a secure (https) page.
- Duplicated elements are live-only (not saved/exported as CSS). Lock state is per session.
- Web fonts can't be loaded; the font picker uses fonts installed on the device or already on the page.

## Author & license
- **Author:** Laks Soni (Soniji)
- **Copyright:** © 2026 Laks Soni (Soniji). All rights reserved under the terms of the MIT License.
- **License:** MIT (see `LICENSE`). Anyone may use and modify the code, but the copyright notice and the
  author credit "Laks Soni (Soniji)" must stay in every copy or substantial portion.
- Every source file carries an author header, the editor shows "created by Laks Soni (Soniji)" in Help, and exported
  CSS/JSON mention the tool and author.

## Clone
```bash
git clone https://github.com/YOUR-USERNAME/pagetweak.git
```
> Replace `YOUR-USERNAME` with your GitHub username (search this repo for it: README and the file headers).
