/*!
 * PageTweak Pro — Visual Website Editor
 * Created by Laks Soni (Soniji)
 * Copyright (c) 2026 Laks Soni (Soniji). All rights reserved under the MIT License (see LICENSE).
 * You may use and modify this code, but this copyright notice must be kept in all copies.
 */
/* PageTweak editor shell: shadow-DOM UI, design tokens, panel chrome, top bar, status, toast, modal. */
(() => {
  const PT = window.PT;
  if (!PT || !PT.core) return;
  const ED = (PT.ed = PT.ed || {});
  if (ED.uiLoaded) return;
  ED.uiLoaded = true;
  const U = PT.util;

  Object.assign(ED, {
    on: false,
    tool: "select",
    sel: [],
    hov: null,
    state: "normal",
    scope: "one",
    tab: "layout",
    locked: new Set(),
    showMods: true,
    colorFmt: "hex",
    linked: { margin: true, padding: true, radius: true },
    closedSecs: new Set(),
    guides: [],
    alt: false,
    viewport: null,
    prefs: {
      x: null,
      y: null,
      w: 348,
      collapsed: false,
      hidden: false,
      bar: "top",
    },
  });

  // ------------------------------------------------------------ helpers & icons
  ED.h = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const h = ED.h;
  ED.ICON = {
    select: '<path d="M5 3l14 8-6 2-3 6z"/>',
    guides:
      '<rect x="2" y="8" width="20" height="8" rx="1"/><path d="M6 8v4M10 8v3M14 8v4M18 8v3"/>',
    inspector: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    a11y: '<circle cx="12" cy="5" r="2"/><path d="M5 9h14M12 9v6M9 21l3-6 3 6"/>',
    move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
    margin:
      '<rect x="3" y="3" width="18" height="18" rx="2" stroke-dasharray="3 2"/><rect x="8" y="8" width="8" height="8"/>',
    padding:
      '<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="8" y="8" width="8" height="8" stroke-dasharray="2 2"/>',
    align: '<path d="M4 6h10M4 12h16M4 18h7"/>',
    resize: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    color:
      '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7" r="1"/><circle cx="16" cy="10" r="1"/>',
    shadow:
      '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
    font: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',
    text: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>',
    extract: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    save: '<path d="M5 3h12l4 4v14H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
    export: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff:
      '<path d="M3 3l18 18M10.6 6.1A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.7A17 17 0 0 0 2 12s4 7 10 7a9.6 9.6 0 0 0 4-.9"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock:
      '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-1.9"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    chevD: '<path d="M6 9l6 6 6-6"/>',
    chevR: '<path d="M9 6l6 6-6 6"/>',
    chevU: '<path d="M6 15l6-6 6 6"/>',
    close: '<path d="M5 5l14 14M19 5L5 19"/>',
    phone:
      '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    tablet:
      '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M11 17h2"/>',
    laptop:
      '<rect x="4" y="5" width="16" height="11" rx="1"/><path d="M2 20h20"/>',
    desktop:
      '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    dropper:
      '<path d="M14 6l4 4M5 19l1-4 9-9 3 3-9 9zM15 5l1-1a2 2 0 0 1 3 3l-1 1"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    unlink:
      '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/><path d="M3 3l18 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>',
    panel:
      '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
    image:
      '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 16l-5-5-8 8"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    fill: '<path d="M12 3l6 8.2a7.2 7.2 0 1 1-12 0z"/>',
    dock: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15h18"/>',
    more: '<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>',
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  };
  ED.icon = (n, s = 16) =>
    `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ED.ICON[n] || ""}</svg>`;

  // ------------------------------------------------------------ styles
  const CSS = `
  :host{all:initial}
  *{box-sizing:border-box;font:12px/1.4 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:0}
  button{cursor:pointer;color:inherit;border:0;background:none;padding:0}
  input,select,textarea{color:#e6e7ec;background:#13141a;border:1px solid #2f303a;border-radius:6px;padding:5px 7px;outline:none;min-width:0;width:100%}
  input:focus,select:focus,textarea:focus{border-color:#4f8cff;box-shadow:0 0 0 2px rgba(79,140,255,.22)}
  input.bad{border-color:#ff5d73}
  select{padding:5px 4px}
  input[type=range]{padding:0;height:18px;accent-color:#4f8cff;background:none;border:0;box-shadow:none}
  input[type=checkbox]{width:auto}
  textarea{resize:vertical;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.5}
  ::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:#33343f;border-radius:8px}
  #layer{position:fixed;inset:0;pointer-events:none;overflow:hidden}
  .b{position:absolute;border:1.5px solid #4f8cff;background:rgba(79,140,255,.07)}
  .b.hov{border-style:dashed;background:rgba(79,140,255,.04)}
  .b.lock{border-color:#ff9f1a;background:rgba(255,159,26,.08)}
  .r{position:absolute}
  .tag{position:absolute;top:-21px;left:-2px;background:#4f8cff;color:#fff;padding:1px 6px;border-radius:4px;white-space:nowrap;font-size:11px}
  .b.lock .tag{background:#ff9f1a;color:#1a1100}
  .gl{position:absolute;background:rgba(255,77,141,.6)}
  .ml{position:absolute;background:#ff4d8d}
  .ml-l{position:absolute;background:#ff4d8d;color:#fff;font-size:10px;padding:0 4px;border-radius:3px;transform:translate(-50%,-130%)}
  .snap{position:absolute;background:#ff4d8d}
  .dot{position:absolute;width:9px;height:9px;border-radius:50%;background:#ff9f1a;border:1.5px solid #fff;transform:translate(-50%,-50%);box-shadow:0 1px 4px rgba(0,0,0,.4)}
  .hd{position:absolute;width:10px;height:10px;background:#fff;border:1.5px solid #4f8cff;border-radius:2px;pointer-events:auto;transform:translate(-50%,-50%)}
  .tip{position:absolute;background:#1b1c22;color:#ddd;padding:8px 10px;border-radius:9px;box-shadow:0 8px 28px rgba(0,0,0,.5);border:1px solid #2c2d37;line-height:1.55}
  .tip b{color:#fff}.tip small{color:#8b8d99}
  .swd{display:inline-block;width:10px;height:10px;border-radius:2px;border:1px solid #666;margin-right:4px;vertical-align:-1px}
  .ok{color:#4ade80}.bad-t{color:#ff7c8f}
  .glass{background:rgba(27,28,34,.96);border:1px solid #2c2d37;box-shadow:0 10px 34px rgba(0,0,0,.5);backdrop-filter:blur(8px)}
  /* toolbar */
  #tools{position:fixed;left:12px;top:64px;bottom:60px;display:flex;flex-direction:column;gap:8px;align-items:center;overflow-y:auto;scrollbar-width:none;pointer-events:none}
  #bar{display:flex;flex-direction:column;gap:2px;padding:5px;border-radius:22px;pointer-events:auto}
  #bar button{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;color:#c4c6d2;transition:background .12s,color .12s}
  #bar button:hover{background:#2c2d38;color:#fff}
  #bar button.act{color:#fff;background:#4f8cff;box-shadow:0 2px 10px rgba(79,140,255,.45)}
  .cir{position:relative;width:34px;height:34px;border-radius:50%;background:#f4f5f8;border:2px solid #1b1c22;display:grid;place-items:center;pointer-events:auto;cursor:pointer;flex:none;color:#222;box-shadow:0 2px 10px rgba(0,0,0,.35)}
  .cir::after{content:"";position:absolute;bottom:4px;left:9px;right:9px;height:3px;border-radius:2px;background:var(--c,#000)}
  .cir input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer;padding:0}
  /* top bar */
  #top{position:fixed;top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:5px 6px;border-radius:14px;pointer-events:auto;max-width:calc(100vw - 24px)}
  #top button{height:30px;min-width:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;gap:6px;color:#c9cad6;padding:0 7px;white-space:nowrap}
  #top button:hover:not(:disabled){background:#2c2d38;color:#fff}
  #top button:disabled{opacity:.32;cursor:default}
  #top button.on{background:#2c3a5e;color:#8fb4ff}
  #top .pri{background:#4f8cff;color:#fff;padding:0 11px}#top .pri:hover:not(:disabled){background:#6a9cff}
  .sep{width:1px;height:18px;background:#2f303a;margin:0 5px;flex:none}
  .brand{font-weight:700;color:#fff;padding:0 8px 0 6px;letter-spacing:.2px;display:flex;align-items:center;gap:6px}
  .brand i{width:9px;height:9px;border-radius:3px;background:linear-gradient(135deg,#4f8cff,#9b6bff);display:block}
  .brand img{width:24px;height:24px;border-radius:7px;display:block;object-fit:cover;background:#f4f5f8}
  /* panel */
  #panel{position:fixed;top:56px;display:flex;flex-direction:column;border-radius:14px;pointer-events:auto;max-height:calc(100vh - 124px);overflow:hidden}
  #panel.hidden,#top .hide-sm.hidden{display:none}
  #phead,#pmode,#crumbs,#tabs,#pfoot{flex:none}
  #phead{display:flex;align-items:center;gap:6px;padding:9px 10px 9px 8px;cursor:grab;border-bottom:1px solid #26272f;user-select:none}
  #phead b{color:#fff;font-weight:600;flex:1}
  #phead button{width:24px;height:24px;border-radius:6px;display:grid;place-items:center;color:#9a9cab}
  #phead button:hover{background:#2c2d38;color:#fff}
  #pmode{display:flex;flex-direction:column;gap:7px;padding:9px 12px;border-bottom:1px solid #26272f}
  .mrow{display:flex;align-items:center;gap:8px}.mrow>span{width:52px;color:#8b8d99;flex:none}
  #crumbs{display:flex;gap:2px;align-items:center;padding:7px 10px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid #26272f;white-space:nowrap;min-height:34px}
  .crumb{padding:2px 6px;border-radius:5px;color:#9a9cab;flex:none}.crumb:hover:not(:disabled){background:#2c2d38;color:#fff}.crumb.cur{background:#2c3a5e;color:#9bbcff}.crumb.kid{color:#6f7180;border:1px dashed #33343f}
  .crumb:disabled{opacity:.45;cursor:not-allowed}.csep{color:#4a4b57;flex:none}
  #tabs{display:flex;border-bottom:1px solid #26272f;padding:0 4px;overflow-x:auto;scrollbar-width:none}
  #tabs button{flex:1;padding:8px 6px;color:#8b8d99;border-bottom:2px solid transparent;font-weight:500;white-space:nowrap}
  #tabs button:hover{color:#e6e7ec}#tabs button.on{color:#fff;border-color:#4f8cff}
  #pbody{overflow-y:auto;flex:1;min-height:80px}
  #pfoot{display:flex;gap:4px;padding:7px 8px;border-top:1px solid #26272f;justify-content:space-between}
  #pfoot button{flex:1;height:30px;border-radius:7px;display:flex;align-items:center;justify-content:center;gap:5px;color:#b4b6c4;background:#22232b}
  #pfoot button:hover:not(:disabled){background:#2f313c;color:#fff}#pfoot button:disabled{opacity:.35;cursor:default}
  #pfoot button.danger:hover:not(:disabled){background:#4a2530;color:#ff9aa9}
  #panel.collapsed #pmode,#panel.collapsed #crumbs,#panel.collapsed #tabs,#panel.collapsed #pbody,#panel.collapsed #pfoot{display:none}
  #panel.collapsed #phead{border-bottom:0}
  #rz{position:absolute;left:-3px;top:20px;bottom:20px;width:7px;cursor:ew-resize}
  .sec{border-bottom:1px solid #26272f;padding:9px 12px 8px}
  .sec>h5{margin:0 0 6px;color:#8b8d99;font-weight:600;font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;cursor:pointer;display:flex;align-items:center;gap:5px;user-select:none}
  .sec>h5:hover{color:#c4c6d2}.sec.closed>h5 svg{transform:rotate(-90deg)}.sec.closed>.sbody{display:none}
  .row{display:grid;grid-template-columns:78px 1fr 18px;align-items:center;gap:6px;margin:5px 0}
  .row>label{color:#9a9cab;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .row.mod>label{color:#8fb4ff}
  .ctl{min-width:0}
  .mini{display:grid;grid-template-columns:54px 1fr 54px;gap:6px;align-items:center;margin:4px 0}.mini>span{color:#9a9cab}
  .stop{display:flex;gap:4px;align-items:center;margin:4px 0}.stop input[type=number]{width:54px;flex:none}
  .rst{width:18px;height:18px;border-radius:5px;display:grid;place-items:center;color:#8b8d99;opacity:0;pointer-events:none}
  .row.mod .rst{opacity:.85;pointer-events:auto}.rst:hover{background:#2c2d38;color:#fff}
  .blk{margin:6px 0}.blk>.cap{display:flex;justify-content:space-between;color:#9a9cab;margin-bottom:4px}.blk.mod>.cap{color:#8fb4ff}
  .num{display:flex;gap:4px}.num select{width:54px;flex:none}
  .rng{display:flex;align-items:center;gap:6px}.rng input[type=number]{width:62px;flex:none}
  .seg{display:flex;background:#13141a;border:1px solid #2f303a;border-radius:7px;padding:2px;gap:2px;flex:1}
  .seg button{flex:1;padding:4px 2px;border-radius:5px;color:#9a9cab;display:grid;place-items:center;white-space:nowrap}
  .seg button:hover{color:#fff}.seg button.on{background:#323547;color:#fff}.seg button:disabled{opacity:.35;cursor:not-allowed}
  .col{display:flex;gap:4px;align-items:center}
  .swatch{position:relative;width:28px;height:28px;border-radius:7px;border:1px solid #3a3b46;flex:none;overflow:hidden;cursor:pointer;background:conic-gradient(#555 25%,#888 0 50%,#555 0 75%,#888 0) 0 0/8px 8px}
  .swatch i{position:absolute;inset:0}.swatch input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer;padding:0}
  .ibtn{width:28px;height:28px;border-radius:7px;display:grid;place-items:center;background:#22232b;color:#b4b6c4;flex:none}
  .ibtn:hover:not(:disabled){background:#2f313c;color:#fff}.ibtn:disabled{opacity:.35;cursor:not-allowed}
  .btn{padding:6px 10px;border-radius:7px;background:#272832;color:#d6d8e3;display:inline-flex;align-items:center;gap:6px}
  .btn:hover:not(:disabled){background:#33354a;color:#fff}.btn:disabled{opacity:.4;cursor:not-allowed}
  .btn.pri{background:#4f8cff;color:#fff}.btn.pri:hover{background:#6a9cff}.btn.danger:hover{background:#4a2530;color:#ff9aa9}
  .chips{display:flex;flex-wrap:wrap;gap:4px}.chip{padding:3px 8px;border-radius:12px;background:#22232b;color:#b4b6c4}.chip:hover{background:#33354a;color:#fff}
  .boxw{display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:auto auto auto;gap:4px;align-items:center;justify-items:center;padding:8px;border:1px dashed #3a3b46;border-radius:9px;background:#15161c}
  .boxw input{text-align:center;padding:4px 2px;width:54px}.boxw .mid{grid-column:2;grid-row:2;display:grid;place-items:center}
  .boxw .t{grid-column:2;grid-row:1}.boxw .l{grid-column:1;grid-row:2}.boxw .rr{grid-column:3;grid-row:2}.boxw .bt{grid-column:2;grid-row:3}
  .empty{padding:26px 18px;color:#8b8d99;text-align:center}.empty h4{color:#fff;margin:6px 0;font-size:14px}.empty ul{text-align:left;margin:12px 0 0;padding:0 0 0 16px;line-height:1.9}
  .empty .big{width:46px;height:46px;border-radius:14px;background:#22232b;display:grid;place-items:center;margin:0 auto 6px;color:#8fb4ff}
  .note{color:#8b8d99;font-size:11.5px;line-height:1.5;margin:6px 0}.note.warn{color:#ffb454}
  .li{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:7px;margin:2px 0;background:#1a1b21}
  .li:hover{background:#22232b}.li.cur{background:#232b44}.li.fut{opacity:.45}.li .grow{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.li small{color:#8b8d99}
  .kbd{font:11px ui-monospace,Menlo,monospace;background:#22232b;border:1px solid #33343f;border-radius:4px;padding:0 5px;color:#c4c6d2}
  /* bottom bar, toast, modal, ctx */
  #status{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:12px;align-items:center;padding:7px 14px;border-radius:12px;pointer-events:auto;max-width:calc(100vw - 100px);white-space:nowrap;overflow:hidden;color:#b4b6c4}
  #status b{color:#fff;font-weight:600}.sdot{width:7px;height:7px;border-radius:50%;background:#ff9f1a;display:inline-block;margin-right:5px}.sdot.ok{background:#4ade80}
  #status .hint{color:#8b8d99;overflow:hidden;text-overflow:ellipsis}
  #toast{position:fixed;bottom:58px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none}
  .toastm{background:#272832;color:#fff;padding:8px 14px;border-radius:10px;box-shadow:0 8px 26px rgba(0,0,0,.5);border:1px solid #373845;max-width:min(520px,90vw);animation:tin .18s ease-out}
  .toastm.err{background:#4a2530;border-color:#7a3345}.toastm.good{background:#173a2b;border-color:#25694b}
  @keyframes tin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
  #modal{position:fixed;inset:0;background:rgba(5,6,10,.55);display:none;place-items:center;pointer-events:auto}
  #modal.open{display:grid}
  .mcard{width:min(620px,94vw);max-height:86vh;display:flex;flex-direction:column;border-radius:16px;overflow:hidden}
  .mhead{display:flex;align-items:center;padding:14px 16px;border-bottom:1px solid #26272f}.mhead b{flex:1;color:#fff;font-size:14px}
  .mbody{padding:14px 16px;overflow:auto}.mbody textarea{height:180px}
  .mrow2{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;align-items:center}
  #ctx{position:fixed;left:58px;top:64px;width:272px;max-height:calc(100vh - 130px);overflow:auto;border-radius:12px;padding:12px;pointer-events:auto;display:none}
  #ctx h4{margin:12px 0 4px;color:#8fb4ff}#ctx .g{margin:8px 0}#ctx .g small{display:block;color:#8b8d99;margin-bottom:3px}
  #ctx .rowx{display:flex;align-items:center;gap:6px;margin:3px 0;word-break:break-all}
  #ctx .rowx img{width:36px;height:36px;object-fit:cover;border-radius:4px;background:#333}
  #ctx .swb{display:inline-block;width:20px;height:20px;border-radius:5px;border:1px solid #555;margin:2px;padding:0}
  :host([data-bar=bottom]) #top{top:auto;bottom:12px}
  :host([data-bar=bottom]) #tools{top:12px;bottom:92px}
  :host([data-bar=bottom]) #status{bottom:92px}
  :host([data-bar=bottom]) #toast{bottom:140px}
  :host([data-bar=bottom]) #panel{max-height:calc(100vh - 170px)}
  :host([data-bar=bottom]) #ctx{top:12px}
  @media (max-width:1100px){#top .lbl{display:none}}
  @media (max-width:760px){#top .hide-sm{display:none}#status .hint{display:none}}

  /* ================= Sticker theme (v3) ================= */
  :host{--navy:#0d1130;--navy2:#151b45;--navy3:#1c2358;--line:#2a3270;--cream:#f3f0e6;--blue:#2447ff;--yellow:#ffd60a;--orange:#ff6a00;--red:#ee2b3a;--green:#8be000;--pink:#ff4fa3;--ink:#12112b;--mut:#9aa2d4}
  .c-blue{--bg:var(--blue);--fg:#fff}.c-yellow{--bg:var(--yellow);--fg:var(--ink)}.c-orange{--bg:var(--orange);--fg:var(--ink)}.c-red{--bg:var(--red);--fg:#fff}.c-green{--bg:var(--green);--fg:var(--ink)}.c-pink{--bg:var(--pink);--fg:var(--ink)}.c-cream{--bg:var(--cream);--fg:var(--ink)}
  .glass{background:var(--navy);border:0;backdrop-filter:none;box-shadow:0 0 0 3px var(--cream),0 18px 48px rgba(0,0,0,.5)}
  input,select,textarea{background:var(--navy);border:2px solid #dcd8cc;border-radius:11px;padding:6px 10px;color:#fff}
  input:focus,select:focus,textarea:focus{border-color:var(--yellow);box-shadow:0 0 0 3px rgba(255,214,10,.22)}
  input:not([type=range]):not([type=checkbox]):not([type=color]):not([type=file]),select{height:34px}
  select{padding:0 4px 0 8px}.num select{width:62px}
  input[type=range]{accent-color:var(--yellow);border:0;background:none;height:18px}
  ::-webkit-scrollbar-thumb{background:#2a3270}
  /* scalloped die-cut stickers (clip-path set from script) */
  .scl{position:relative;isolation:isolate;border:0!important;background:var(--ring,var(--cream))!important;box-shadow:none!important}
  .scl>.sf{position:absolute;inset:0;z-index:-1;background:var(--bg,var(--blue))}
  /* top bar */
  #top{left:12px;right:12px;top:12px;transform:none;max-width:none;height:62px;padding:0 14px 0 12px;border-radius:16px;gap:0;overflow:visible}
  #top .tg{display:flex;align-items:center;gap:9px}#top .tg.l{flex:1;min-width:0}#top .tg.rt{flex:1;justify-content:flex-end}
  #top .sep{background:#2f3770;margin:0 6px;height:26px}
  .brand{padding:0;gap:0;position:relative;z-index:2}
  .brand .logo{height:92px;width:auto;margin:-15px 8px -15px -4px;display:block;filter:drop-shadow(0 3px 4px rgba(0,0,0,.4))}
  #top .tb{width:40px;height:40px;min-width:40px;padding:0;border-radius:12px;background:var(--bg);color:var(--fg);border:3px solid #ebe8de;display:grid;place-items:center;transition:transform .12s,filter .12s}
  #top .tb.rd{border-radius:50%}
  #top .tb.pl{width:auto;display:flex;gap:8px;padding:0 20px;border-radius:999px;font-weight:600;font-size:14px}
  #top .tb:hover:not(:disabled){background:var(--bg);color:var(--fg);transform:translateY(-1px);filter:brightness(1.1)}
  #top .tb:disabled{opacity:.38;filter:grayscale(.5)}
  #top .tb.on{box-shadow:0 0 0 3px var(--navy),0 0 0 5px #fff}
  #top .tb.scl:hover:not(:disabled){background:var(--cream)!important}
  /* left tools */
  #tools{left:10px;top:92px;bottom:10px;padding:3px 6px 8px 3px}
  #bar.glass{box-shadow:0 0 0 3px var(--cream),0 4px 10px rgba(0,0,0,.35)}
  #bar{align-items:center;gap:0;padding:10px 7px;border-radius:28px}
  #tbtns{display:flex;flex-direction:column;gap:7px;align-items:center}
  #bar .tool{width:34px;height:34px;border-radius:50%;background:var(--bg);color:var(--fg);border:2.5px solid var(--cream);display:grid;place-items:center;transition:transform .12s}
  #bar .tool:hover{background:var(--bg);color:var(--fg);transform:scale(1.1)}
  #bar .tool.act{width:42px;height:42px;margin:1px 0;border:3.5px solid #fff;box-shadow:0 0 0 3px var(--bg);background:var(--bg);color:var(--fg)}
  .bdiv{width:30px;height:2px;background:#2f3770;margin:10px 0 9px;border-radius:2px}
  #bar .cir{width:34px;height:34px;background:var(--cream);border:2.5px solid #fff;margin:3px 0;box-shadow:none;color:var(--ink)}
  /* panel */
  #panel{top:92px;border-radius:20px;max-height:calc(100vh - 160px)}
  #phead{padding:13px 14px;border-bottom:1px solid var(--line)}#phead b{font-size:15px}
  #pmode{gap:9px;padding:12px 14px;border-bottom:1px solid var(--line)}
  .mrow>span{width:58px;color:var(--mut)}
  .seg{background:var(--navy);border:1.5px solid var(--line);border-radius:13px;padding:4px;gap:3px}
  .seg button{padding:7px 4px;border-radius:9px;color:#aab2e0;font-weight:500}.seg button:hover{color:#fff}
  .seg button.on{background:var(--blue);color:#fff;box-shadow:0 0 0 2px var(--yellow)}
  .seg.or button.on{background:var(--orange);color:var(--ink);box-shadow:0 0 0 2px var(--yellow)}
  #crumbs{border-bottom:1px solid var(--line);padding:8px 12px;min-height:38px}
  .crumb{color:#b9c0ee}.crumb:hover:not(:disabled){background:var(--navy3);color:#fff}
  .crumb.cur{background:var(--blue);color:#fff;padding:3px 10px}.crumb.cur.scl{background:var(--cream)!important}
  .crumb.kid{border:1.5px dashed #3a4390;color:var(--mut)}
  #tabs{border-bottom:1px solid var(--line);padding:0 8px}
  #tabs button{padding:11px 6px;color:var(--mut);border-bottom:0;background:none}
  #tabs button.on{color:#fff;background:linear-gradient(90deg,var(--yellow),var(--pink)) bottom/calc(100% - 10px) 3px no-repeat}
  .sec{border-bottom:1px solid var(--line);padding:11px 14px 9px}
  .sec>h5{color:#b7bdea;font-size:11px}
  .row{grid-template-columns:84px 1fr 18px}.row>label{color:#b2b9e6}.row.mod>label{color:var(--yellow)}
  .blk>.cap{color:#b2b9e6}.blk.mod>.cap{color:var(--yellow)}
  .boxw{background:var(--navy2);border:2px dashed #3a4390;border-radius:14px}
  .boxw input{border-radius:10px;width:58px}
  .ibtn{background:var(--navy3);color:#cfd4f7;border-radius:9px}.ibtn:hover:not(:disabled){background:#2a3270}
  .swatch{border:2px solid #dcd8cc;border-radius:9px}
  #pfoot{border-top:1px solid var(--line);padding:11px 10px;gap:6px}
  #pfoot button{height:34px;border-radius:999px;background:var(--bg);color:var(--fg);font-weight:600;font-size:12px;gap:4px;padding:0 11px;min-width:0;white-space:nowrap;flex:1 1 auto}
  #pfoot button svg{width:13px;height:13px;flex:none}
  #pfoot button:hover:not(:disabled){background:var(--bg);color:var(--fg);filter:brightness(1.08)}
  #pfoot button:disabled{opacity:.38;filter:grayscale(.6)}
  .btn{--bg:var(--blue);--fg:#fff;background:var(--bg);color:var(--fg);border:2.5px solid var(--cream);border-radius:999px;padding:5px 14px;font-weight:600}
  .btn:hover:not(:disabled){background:var(--bg);color:var(--fg);filter:brightness(1.1)}
  .btn.scl{padding:7px 16px}
  .btn.pri{--bg:var(--orange);--fg:var(--ink);background:var(--bg);color:var(--fg)}.btn.danger{--bg:var(--red);--fg:#fff;background:var(--bg);color:var(--fg)}
  .btn.pri:hover:not(:disabled),.btn.danger:hover:not(:disabled){background:var(--bg);color:var(--fg)}
  .btn.c-blue{--bg:var(--blue);--fg:#fff}.btn.c-orange{--bg:var(--orange);--fg:var(--ink)}.btn.c-yellow{--bg:var(--yellow);--fg:var(--ink)}.btn.c-green{--bg:var(--green);--fg:var(--ink)}.btn.c-pink{--bg:var(--pink);--fg:var(--ink)}.btn.c-red{--bg:var(--red);--fg:#fff}
  .chip{background:var(--bg,var(--yellow));color:var(--fg,var(--ink));border:2px solid var(--cream);font-weight:600}
  .chip:hover{background:var(--bg,var(--yellow));color:var(--fg,var(--ink));filter:brightness(1.1)}
  .chips .chip:nth-child(6n+1){--bg:var(--yellow);--fg:var(--ink)}.chips .chip:nth-child(6n+2){--bg:var(--orange);--fg:var(--ink)}.chips .chip:nth-child(6n+3){--bg:var(--pink);--fg:var(--ink)}
  .chips .chip:nth-child(6n+4){--bg:var(--green);--fg:var(--ink)}.chips .chip:nth-child(6n+5){--bg:var(--blue);--fg:#fff}.chips .chip:nth-child(6n){--bg:var(--red);--fg:#fff}
  .li{background:var(--navy2)}.li:hover{background:var(--navy3)}.li.cur{background:#243088}
  .kbd{background:var(--navy3);border:1px solid #3a4390;color:#e4e7ff}
  .empty{color:var(--mut)}.empty h4{font-size:15px}
  .empty .big{width:56px;height:56px;border-radius:50%;background:var(--navy2);border:2.5px solid var(--cream);color:#fff}
  .note{color:var(--mut)}
  #status{background:var(--navy);border-radius:14px;color:#c4caf2}
  .toastm{background:var(--navy);border:2px solid var(--cream);border-radius:12px}.toastm.err{background:#4a1220;border-color:var(--red)}.toastm.good{background:#10381f;border-color:var(--green)}
  .mhead{border-bottom:1px solid var(--line)}.mcard{border-radius:20px}
  .tag{background:var(--blue)}.b{border-color:var(--blue);background:rgba(36,71,255,.08)}.b.hov{background:rgba(36,71,255,.04)}
  .hd{border-color:var(--blue)}
  .mini{grid-template-columns:54px 1fr 62px}.mini input[type=number],.stop input[type=number],.rng input[type=number]{padding:0 4px;width:62px;text-align:center}
  #ctx{border-radius:18px;left:68px;top:92px}

  /* ================= v3.1: compact + responsive + tooltips + preview ================= */
  :host{--barh:46px}
  #top{top:8px;height:var(--barh);padding:0 10px 0 8px;border-radius:14px}
  #top .tg{gap:6px}#top .sep{height:20px;margin:0 3px}
  .brand .logo{height:62px;margin:-10px 4px -10px -2px}
  #top .tb{width:30px;height:30px;min-width:30px;border-radius:9px;border-width:2px}
  #top .tb svg{width:16px;height:16px}
  #top .tb.pl{height:30px;padding:0 13px;font-size:13px;gap:6px}
  #top .tb.more{display:none}
  #tools{top:62px;bottom:8px;left:8px;padding:3px 6px 8px 3px}
  #bar{padding:7px 5px;border-radius:22px}
  #tbtns{gap:5px}
  #bar .tool{width:28px;height:28px;border-width:2px}#bar .tool svg{width:15px;height:15px}
  #bar .tool.act{width:34px;height:34px;margin:1px 0;border-width:3px;box-shadow:0 0 0 2.5px var(--bg)}
  .bdiv{margin:7px 0 6px;width:24px}
  #bar .cir{width:28px;height:28px;margin:2px 0}#bar .cir svg{width:15px;height:15px}
  #panel{top:62px;max-height:calc(100vh - 62px - 48px)}
  #ctx{top:62px;left:58px;max-height:calc(100vh - 62px - 48px)}
  #status{bottom:8px;padding:5px 12px;border-radius:12px;font-size:11.5px}
  #toast{bottom:50px}
  :host([data-bar=bottom]) #top{top:auto;bottom:8px}
  :host([data-bar=bottom]) #tools{top:8px;bottom:62px}
  :host([data-bar=bottom]) #status{bottom:62px}
  :host([data-bar=bottom]) #toast{bottom:104px}
  :host([data-bar=bottom]) #panel{max-height:calc(100vh - 62px - 12px)}
  :host([data-bar=bottom]) #ctx{top:8px}
  /* "more" menu (small screens) */
  #tmenu{position:fixed;top:60px;right:10px;display:none;flex-direction:column;gap:6px;padding:10px;border-radius:14px;pointer-events:auto;min-width:210px}
  #tmenu.open{display:flex}
  #tmenu{z-index:30}
  :host([data-bar=bottom]) #tmenu{top:auto;bottom:60px}
  #tmenu .btn{justify-content:flex-start;gap:9px;font-size:13px}
  /* responsive top bar: progressively drop labels, then groups, so nothing ever overlaps */
  @media (max-width:1100px){#top .lbl{display:none}#top .tb.pl{padding:0;width:30px;justify-content:center}}
  @media (max-width:900px){.brand .logo{height:52px;margin:-6px 2px -6px -2px}#top .tg{gap:4px}#top .sep{margin:0 1px}}
  @media (max-width:760px){#top .tg.c,#top #tdock,#top #thelp{display:none}#top .tb.more{display:grid}}
  @media (max-width:520px){#top #tcmp,#top .sep{display:none}.brand .logo{height:44px;margin:-4px 0 -4px -2px}#status{display:none}}
  #top{overflow:visible;min-width:0}#top .tg.l,#top .tg.rt{min-width:0}#top .tg>*{flex:none}

    /* ===== FLAT COMPACT NAV BAR ===== */
  :host{--barh:40px}
  #top{top:8px;height:40px;padding:0 10px 0 8px;border-radius:12px;background:#15161c;box-shadow:0 0 0 1px #2e303b,0 8px 24px rgba(0,0,0,.4)}
  #top .tg{gap:2px}
  #top .sep{height:18px;margin:0 6px;background:#2e303b}
  .brand{gap:8px;font-weight:700;color:#fff;font-size:13px;padding:0 6px 0 2px}
  .brand .logo{display:none}
  .brand img{width:22px;height:22px;border-radius:6px;display:block;object-fit:cover;background:#f4f5f8}
  #top .tb{width:30px;height:30px;min-width:30px;border:0;border-radius:8px;background:transparent;color:#c4c6d2;box-shadow:none}
  #top .tb svg{width:16px;height:16px}
  #top .tb:hover:not(:disabled){background:#2a2c38;color:#fff;transform:none;filter:none}
  #top .tb.on{background:#26345f;color:#9bbcff;box-shadow:none}
  #top .scl{clip-path:none!important;background:transparent!important}
  #top .scl>.sf{display:none}
  #top .tb.pl{width:auto;height:30px;padding:0 12px;gap:6px;font-size:13px;font-weight:500;border-radius:8px}
  #top #tsave{background:#5b8cff!important;color:#fff;margin-left:2px}
  #top #tsave:hover:not(:disabled){background:#6f9aff!important}
  #top #tpanel{background:#26345f;color:#9bbcff}
  #top #tclose:hover{background:#4a2530;color:#ff9aa9}
  /* centered pill instead of full width */
  #top{left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 16px)}
  #top .tg.l,#top .tg.rt{flex:none}
  #top #tdock{display:none}
  @media (max-width:520px){.brand .bn{display:none}}
  @media (max-width:400px){#top #texp{display:none}}
  /* move the tool column, panel and search box up under the slimmer bar */
  #tools{top:56px}#panel{top:56px;max-height:calc(100vh - 56px - 48px)}#ctx{top:56px}
  :host([data-bar=bottom]) #tools{top:8px;bottom:56px}


  /* readable tooltips */
  #tt{position:fixed;left:0;top:0;z-index:60;pointer-events:none;opacity:0;transform:translateY(4px);transition:opacity .12s,transform .12s;max-width:330px;padding:11px 15px 12px;border-radius:13px;background:var(--navy);color:#e9ebff;box-shadow:0 0 0 2.5px var(--cream),0 14px 32px rgba(0,0,0,.55)}
  #tt.show{opacity:1;transform:none}
  #tt .tt-t{display:flex;gap:10px;align-items:center;font-size:15px;line-height:1.3;font-weight:700;color:#fff}
  #tt .tt-k{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;font-weight:700;background:var(--yellow);color:var(--ink);border-radius:7px;padding:1px 8px;line-height:1.5}
  #tt .tt-d{font-size:13.5px;line-height:1.5;color:#cdd2f8;margin-top:5px}
  #tt .tt-t+.tt-d{margin-top:5px}#tt>.tt-d:first-child{margin-top:0;color:#e9ebff}
  /* responsive preview overlay */
  #preview{position:fixed;inset:0;background:rgba(6,9,26,.93);display:none;pointer-events:auto}
  #preview.open{display:block}
  .pv-stage{position:absolute;display:flex;flex-direction:column;align-items:center;gap:8px}
  .pv-bar{display:flex;align-items:center;gap:10px;color:#dfe2ff;font-size:13px;white-space:nowrap;max-width:100%}
  .pv-bar b{color:#fff;font-size:14px}.pv-bar .pv-sub{color:var(--mut);overflow:hidden;text-overflow:ellipsis}
  .pv-bar input{width:76px;height:28px;text-align:center;padding:0 6px}
  .pv-wrap{position:relative;flex:none;border-radius:16px;box-shadow:0 0 0 3px var(--cream),0 20px 60px rgba(0,0,0,.6);overflow:hidden;background:#fff}
  .pv-frame{position:absolute;left:0;top:0;transform-origin:0 0;background:#fff}
  .pv-frame iframe{display:block;border:0;width:100%;height:100%;background:#fff}
  .pv-ov{position:absolute;inset:0;pointer-events:none}
  .pv-ov .b{border-width:calc(2px / var(--s,1))}
  .pv-ov .tag{transform:scale(calc(1 / var(--s,1)));transform-origin:0 100%;top:calc(-21px / var(--s,1))}
  /* search results */
  .qrow{cursor:pointer;margin:2px 0}.qrow small{max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #ctx .qinfo{color:#cdd2f8;font-size:12.5px;line-height:1.5;margin:6px 0}
  `;

  // ------------------------------------------------------------ shell
  ED.build = () => {
    if (ED.host) return;
    const host = (ED.host = document.createElement("div"));
    host.id = "pt-host";
    host.style.cssText =
      "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;color:#e6e7ec;";
    const root = (ED.root = host.attachShadow({ mode: "open" }));
    root.innerHTML = `<style>${CSS}</style>
      <div id="layer"></div>
      <div id="tools"><div id="bar" class="glass"><div id="tbtns"></div><div class="bdiv"></div>
          <label class="cir" title="Text color of the selection"><b style="font-size:16px;font-weight:700">A</b><input type="color" id="fg"></label>
          <label class="cir" title="Background color of the selection">${ED.icon("fill", 17)}<input type="color" id="bg"></label>
          <label class="cir" title="Border color of the selection">${ED.icon("padding", 17)}<input type="color" id="bd"></label>
        </div>
      </div>
      <div id="top" class="glass"></div>
      <div id="tmenu" class="glass"></div>
      <div id="ctx" class="glass"></div>
      <div id="panel" class="glass">
        <div id="rz" title="Drag to resize"></div>
        <div id="phead"><span style="color:#5a5c6a;display:grid">${ED.icon("grip", 14)}</span><b>Properties</b>
          <button id="pcol" title="Collapse / expand panel">${ED.icon("chevU", 14)}</button></div>
        <div id="pmode"></div><div id="crumbs"></div><div id="tabs"></div><div id="pbody"></div><div id="pfoot"></div>
      </div>
      <div id="status" class="glass"></div><div id="toast"></div><div id="tt"></div>
      <div id="modal"><div class="mcard glass" id="mcard"></div></div>`;
    const $ = (ED.$ = (s) => root.querySelector(s));
    [
      "keydown",
      "keyup",
      "keypress",
      "mousedown",
      "mouseup",
      "click",
      "pointerdown",
      "dblclick",
      "contextmenu",
    ].forEach((t) => host.addEventListener(t, (e) => e.stopPropagation()));
    ED.buildTopBar();
    ED.buildPanelChrome();
    ED.initTips();
    ED.loadPrefs();
  };

  // ------------------------------------------------------------ toast + modal
  ED.toast = (msg, kind = "", ms = 3400) => {
    const t = h("div", "toastm " + kind);
    t.textContent = msg;
    ED.$("#toast").appendChild(t);
    setTimeout(() => t.remove(), ms);
  };
  ED.modal = (title, body, onClose) => {
    const m = ED.$("#modal"),
      card = ED.$("#mcard");
    card.innerHTML = `<div class="mhead"><b>${U.esc(title)}</b><button class="ibtn" id="mx" title="Close (Esc)">${ED.icon("close", 14)}</button></div>`;
    const b = h("div", "mbody");
    b.append(body);
    card.append(b);
    const close = () => {
      m.classList.remove("open");
      ED.closeModal = null;
      onClose && onClose();
    };
    ED.closeModal = close;
    ED.$("#mx").onclick = close;
    m.onmousedown = (e) => {
      if (e.target === m) close();
    };
    m.classList.add("open");
    return close;
  };

  // ------------------------------------------------------------ preferences
  const savePrefs = U.debounce(() => {
    try {
      chrome.storage.local.set({ "pt:ui2": ED.prefs });
    } catch (e) {
      /* ignore */
    }
  }, 400);
  ED.loadPrefs = async () => {
    try {
      const o = await chrome.storage.local.get("pt:ui2");
      if (o["pt:ui2"]) Object.assign(ED.prefs, o["pt:ui2"]);
    } catch (e) {
      /* ignore */
    }
    if (innerWidth < 900 && !ED.prefsLoadedOnce) {
      ED.prefs.collapsed = true;
      ED.prefs.w = Math.min(ED.prefs.w, 280);
    }
    ED.prefsLoadedOnce = true;
    ED.applyPanelPos();
  };
  ED.applyPanelPos = () => {
    const p = ED.$("#panel"),
      pr = ED.prefs;
    const w = Math.max(280, Math.min(pr.w, innerWidth - 80));
    pr.w = w;
    p.style.width = w + "px";
    const left = pr.x == null ? innerWidth - w - 12 : pr.x;
    p.style.left = Math.max(60, Math.min(left, innerWidth - w - 8)) + "px";
    const defY = pr.bar === "bottom" ? 8 : 62;
    p.style.top =
      (pr.y == null ? defY : Math.max(8, Math.min(pr.y, innerHeight - 120))) +
      "px";
    if (ED.host)
      ED.host.setAttribute("data-bar", pr.bar === "bottom" ? "bottom" : "top");
    p.classList.toggle("collapsed", !!pr.collapsed);
    p.classList.toggle("hidden", !!pr.hidden);
    ED.onLayout && ED.onLayout();
    const c = ED.$("#pcol");
    if (c) c.innerHTML = ED.icon(pr.collapsed ? "chevD" : "chevU", 14);
    const tb = ED.$("#tpanel");
    if (tb) tb.classList.toggle("on", !pr.hidden);
  };

  // ---- sticker logo (drawn in code; or set BADGE_FILE in editor/brand.js to use your own image)
  ED.logoSVG = () => {
    let rays = "";
    for (let a = 0; a < 360; a += 9) {
      const r = (a * Math.PI) / 180;
      rays += `<line x1="150" y1="100" x2="${(150 + Math.cos(r) * 190).toFixed(1)}" y2="${(100 + Math.sin(r) * 190).toFixed(1)}"/>`;
    }
    return `<svg class="logo" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="PageTweak Pro">
      <defs><radialGradient id="ptg" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="#ffa322"/><stop offset="1" stop-color="#ff5a00"/></radialGradient>
        <clipPath id="ptc"><ellipse cx="150" cy="100" rx="130" ry="82"/></clipPath></defs>
      <ellipse cx="152" cy="104" rx="146" ry="94" fill="#000" opacity=".2"/>
      <ellipse cx="150" cy="100" rx="146" ry="94" fill="#ffd60a" stroke="#fff" stroke-width="4"/>
      <ellipse cx="150" cy="100" rx="130" ry="82" fill="url(#ptg)"/>
      <g clip-path="url(#ptc)" stroke="#ffc861" stroke-width="3" opacity=".5">${rays}</g>
      <ellipse cx="150" cy="100" rx="130" ry="82" fill="none" stroke="#c23d00" stroke-width="2"/>
      <g transform="rotate(-6 150 100)"><path d="M14 66 Q150 40 286 66 L286 134 Q150 110 14 134 Z" fill="#ffd23a" stroke="#1d3bd8" stroke-width="5" stroke-linejoin="round"/>
        <text x="150" y="112" text-anchor="middle" textLength="236" lengthAdjust="spacingAndGlyphs" fill="#1d3bd8" stroke="#1d3bd8" stroke-width="3" stroke-linejoin="round" paint-order="stroke" font-size="60" font-weight="900" font-family="Impact,'Arial Narrow','Arial Black',Arial,sans-serif">PAGETWEAK</text></g>
      <g transform="translate(150 178)"><rect x="-62" y="-15" width="124" height="28" rx="3" fill="#fff" stroke="#1d3bd8" stroke-width="2.5"/>
        <text y="6" text-anchor="middle" font-size="18" font-weight="700" fill="#1d3bd8" font-family="ui-monospace,Menlo,Consolas,monospace">PLU 4082</text></g>
      <path d="M24 50 Q40 26 78 18 Q66 46 48 66 Z" fill="#fff4cf" opacity=".92"/></svg>`;
  };
  ED.logoHTML = () =>
    PT.BRAND && PT.BRAND.badge
      ? `<img class="logo" data-badge alt="PageTweak Pro" src="${PT.BRAND.badge}">`
      : ED.logoSVG();
  ED.wireAvatars = (root) => {
    root.querySelectorAll("img[data-avatar]").forEach((img) =>
      img.addEventListener(
        "error",
        () => {
          const fb = PT.BRAND && PT.BRAND.avatarFallback;
          if (fb && img.src !== fb) img.src = fb;
        },
        { once: true },
      ),
    );
    root.querySelectorAll("img[data-badge]").forEach((img) =>
      img.addEventListener(
        "error",
        () => {
          img.outerHTML = ED.logoSVG();
        },
        { once: true },
      ),
    );
  };

  // ---- scalloped (die-cut sticker) edges: clip-path polygon generated from the element's real size
  ED.wavy = (w, h, inset, amp, period = 11) => {
    const m = inset + amp,
      W = w - 2 * m,
      H = h - 2 * m;
    if (W <= 0 || H <= 0) return "";
    const r = Math.min(W, H) / 2,
      str = Math.max(0, W - 2 * r),
      arc = Math.PI * r,
      L = 2 * str + 2 * arc,
      bumps = Math.max(6, Math.round(L / period)),
      N = Math.max(24, Math.ceil(L / 2.5)),
      pts = [];
    for (let i = 0; i < N; i++) {
      const s = (i * L) / N;
      let x, y, nx, ny;
      if (s < str) {
        x = m + r + s;
        y = m;
        nx = 0;
        ny = -1;
      } else if (s < str + arc) {
        const t = -Math.PI / 2 + (s - str) / r;
        x = m + r + str + r * Math.cos(t);
        y = m + r + r * Math.sin(t);
        nx = Math.cos(t);
        ny = Math.sin(t);
      } else if (s < 2 * str + arc) {
        x = m + r + str - (s - str - arc);
        y = m + 2 * r;
        nx = 0;
        ny = 1;
      } else {
        const t = Math.PI / 2 + (s - 2 * str - arc) / r;
        x = m + r + r * Math.cos(t);
        y = m + r + r * Math.sin(t);
        nx = Math.cos(t);
        ny = Math.sin(t);
      }
      const d = amp * Math.abs(Math.sin((Math.PI * bumps * s) / L));
      pts.push(`${(x + nx * d).toFixed(1)}px ${(y + ny * d).toFixed(1)}px`);
    }
    return `polygon(${pts.join(",")})`;
  };
  ED.scallop = (el) => {
    el.classList.add("scl");
    if (!el.querySelector(":scope > .sf")) {
      const f = document.createElement("i");
      f.className = "sf";
      el.prepend(f);
    }
    el.__sc = () => {
      const w = el.offsetWidth,
        hh = el.offsetHeight;
      if (!w || !hh) return;
      const A = Math.min(2.6, hh / 13);
      el.style.clipPath = ED.wavy(w, hh, 0, A);
      el.firstChild.style.clipPath = ED.wavy(w, hh, 2.8, A * 0.9);
    };
    ED.sro =
      ED.sro ||
      new ResizeObserver((es) =>
        es.forEach((e) => {
          if (!e.target.isConnected) ED.sro.unobserve(e.target);
          else if (e.target.__sc) e.target.__sc();
        }),
      );
    ED.sro.observe(el);
    el.__sc();
  };
  ED.sc = (root) =>
    root.querySelectorAll("[data-scl]").forEach((el) => {
      if (!el.__sc) ED.scallop(el);
    });

  // ------------------------------------------------------------ tooltips: large, structured (name · shortcut · explanation)
  ED.initTips = () => {
    const root = ED.root,
      tt = ED.$("#tt"),
      esc = U.esc;
    let timer = null,
      cur = null;
    const hide = () => {
      clearTimeout(timer);
      cur = null;
      tt.classList.remove("show");
    };
    const parts = (el) => {
      if (el.dataset.tipTitle)
        return {
          t: el.dataset.tipTitle,
          k: el.dataset.tipKey,
          d: el.dataset.tipText,
        };
      const raw = el.dataset.tip || "";
      let m;
      if ((m = /^(.*?)\s+\(([^)]+)\)\s+[—-]\s+(.*)$/s.exec(raw)))
        return { t: m[1], k: m[2], d: m[3] };
      if ((m = /^(.*?)\s+[—-]\s+(.*)$/s.exec(raw))) return { t: m[1], d: m[2] };
      if ((m = /^(.*?)\s+\(([^)]+)\)$/.exec(raw))) return { t: m[1], k: m[2] };
      return raw.length > 48 ? { d: raw } : { t: raw };
    };
    const show = (el) => {
      if (!el.isConnected) return;
      const p = parts(el);
      if (!p.t && !p.d) return;
      tt.innerHTML =
        (p.t
          ? `<div class="tt-t"><span>${esc(p.t)}</span>${p.k ? `<span class="tt-k">${esc(p.k)}</span>` : ""}</div>`
          : "") + (p.d ? `<div class="tt-d">${esc(p.d)}</div>` : "");
      tt.classList.add("show");
      const r = el.getBoundingClientRect(),
        w = tt.offsetWidth,
        h = tt.offsetHeight,
        inTools = !!el.closest("#tools"),
        inTop = !!el.closest("#top,#tmenu");
      let x, y;
      if (inTools) {
        x = r.right + 14;
        y = r.top + r.height / 2 - h / 2;
      } else {
        x = r.left + r.width / 2 - w / 2;
        y = ED.prefs.bar === "bottom" && inTop ? r.top - h - 12 : r.bottom + 12;
        if (y + h > innerHeight - 8) y = r.top - h - 12;
      }
      tt.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + "px";
      tt.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + "px";
    };
    root.addEventListener("mouseover", (e) => {
      const el =
        e.target.closest &&
        e.target.closest("[title],[data-tip],[data-tip-title]");
      if (!el || el.closest("#tt")) {
        if (!el) hide();
        return;
      }
      if (el.hasAttribute("title")) {
        el.dataset.tip = el.getAttribute("title");
        el.removeAttribute("title");
      }
      if (el === cur) return;
      hide();
      cur = el;
      timer = setTimeout(() => show(el), 120);
    });
    root.addEventListener("mouseout", (e) => {
      if (!e.relatedTarget || !root.contains(e.relatedTarget)) hide();
    });
    ["mousedown", "wheel", "keydown", "scroll"].forEach((t) =>
      root.addEventListener(t, hide, true),
    );
  };

  // ------------------------------------------------------------ top bar-------------------------------
  
  ED.buildTopBar = () => {
    const top = ED.$("#top");
    const b = (id, icon, title, shape, color, label = "", scl = false) =>
      `<button id="${id}" class="tb ${shape} c-${color}${id === "tmore" ? " more" : ""}" ${scl ? "data-scl" : ""} title="${title}">${ED.icon(icon, shape === "pl" ? 18 : 19)}${label ? `<span class="lbl">${label}</span>` : ""}</button>`;

    top.innerHTML = `<div class="tg l"><span class="brand" title="PageTweak Pro, created by Lakshya Soni (Soniji)">${PT.BRAND && PT.BRAND.avatar ? `<img data-avatar alt="Laks Soni" src="${PT.BRAND.avatar}">` : ""}<span class="bn">PageTweak</span></span>


        ${b("tundo", "undo", "Undo (Ctrl+Z)", "rd", "yellow", "", true)}${b("tredo", "redo", "Redo (Ctrl+Shift+Z)", "rd", "orange", "", true)}
        ${b("tcmp", "eye", "Compare: toggle between your edits and the original page", "rd", "blue")}<span class="sep"></span>
        ${b("tsave", "save", "Save edits in this browser for this site (Ctrl+S)", "pl", "blue", "Save", true)}${b("texp", "export", "Export CSS / JSON / HTML", "pl", "orange", "Export")}</div>
      <div class="tg c hide-sm" id="vps">${b("vp375", "phone", "Preview ~375px wide (browser may enforce a minimum window width)", "sq", "green")}${b("vp768", "tablet", "Preview ~768px wide", "sq", "pink")}${b("vp1280", "laptop", "Preview ~1280px wide", "sq", "yellow")}${b("vp0", "desktop", "Restore original window size", "sq", "orange")}</div>
      <div class="tg rt">${b("tdock", "dock", "Move this toolbar to the bottom of the screen (or back to the top) so it never covers the page header", "sq", "pink")}${b("thelp", "help", "Help & shortcuts (?)", "rd", "yellow")}${b("tmore", "more", "More — device previews, dock toolbar and help", "sq", "cream", "")}${b("tpanel", "panel", "Show / hide the properties panel", "sq", "blue")}${b("tclose", "close", "Close editor (your edits stay applied until reload)", "rd", "red")}</div>`;
    ED.wireAvatars(top);
    ED.sc(top);
    const $ = ED.$;
    $("#tundo").onclick = () => PT.undo();
    $("#tredo").onclick = () => PT.redo();
    $("#tcmp").onclick = () => PT.setPaused(!PT.paused);
    $("#tsave").onclick = () => ED.saveFlow();
    $("#texp").onclick = () => ED.openExport();
    [
      ["vp375", 375],
      ["vp768", 768],
      ["vp1280", 1280],
      ["vp0", 0],
    ].forEach(
      ([id, w]) =>
        ($("#" + id).onclick = () =>
          w ? ED.togglePreview(w) : ED.closePreview()),
    );
    // overflow menu for small screens
    const menu = $("#tmenu"),
      mk = (icon, label, color, fn) => {
        const x = h(
          "button",
          "btn c-" + color,
          ED.icon(icon, 16) + `<span>${label}</span>`,
        );
        x.onclick = () => {
          menu.classList.remove("open");
          fn();
        };
        menu.append(x);
        return x;
      };
    menu.innerHTML = "";
    mk("phone", "Preview · Mobile 375", "green", () => ED.togglePreview(375));
    mk("tablet", "Preview · Tablet 768", "pink", () => ED.togglePreview(768));
    mk("laptop", "Preview · Laptop 1280", "yellow", () =>
      ED.togglePreview(1280),
    );
    mk("desktop", "Close preview", "orange", () => ED.closePreview());
    mk("dock", "Move toolbar to bottom / top", "blue", () =>
      $("#tdock").onclick(),
    );
    mk("help", "Help & shortcuts", "yellow", () => ED.openHelp());
    $("#tmore").onclick = () => menu.classList.toggle("open");
    ED.root.addEventListener("mousedown", (e) => {
      if (
        menu.classList.contains("open") &&
        !e.composedPath().some((n) => n === menu || n === $("#tmore"))
      )
        menu.classList.remove("open");
    });
    $("#tdock").onclick = () => {
      ED.prefs.bar = ED.prefs.bar === "bottom" ? "top" : "bottom";
      ED.prefs.x = null;
      ED.prefs.y = null;
      ED.applyPanelPos();
      savePrefs();
      ED.toast(
        ED.prefs.bar === "bottom"
          ? "Toolbar moved to the bottom."
          : "Toolbar moved to the top.",
      );
    };
    $("#thelp").onclick = () => ED.openHelp();
    $("#tpanel").onclick = () => {
      ED.prefs.hidden = !ED.prefs.hidden;
      ED.applyPanelPos();
      savePrefs();
    };
    $("#tclose").onclick = () => ED.toggle();
    const upd = () => {
      $("#tundo").disabled = PT.history.ptr <= 0;
      $("#tredo").disabled = PT.history.ptr >= PT.history.entries.length;
    };
    PT.on("history", upd);
    PT.on("timetravel", upd);
    upd();
    PT.on("paused", (p) => {
      const c = $("#tcmp");
      c.innerHTML = ED.icon(p ? "eyeoff" : "eye", 19);
      c.classList.toggle("on", p);
      ED.renderStatus();
    });
  };

  // ------------------------------------------------------------ panel chrome
  const TABS = [
    ["layout", "Layout"],
    ["type", "Text"],
    ["style", "Style"],
    ["fx", "Effects"],
    ["content", "Content"],
    ["css", "CSS"],
    ["log", "Log"],
  ];
  ED.buildPanelChrome = () => {
    const $ = ED.$,
      panel = $("#panel");
    $("#pcol").onclick = () => {
      ED.prefs.collapsed = !ED.prefs.collapsed;
      ED.applyPanelPos();
      savePrefs();
    };
    // drag
    $("#phead").addEventListener("mousedown", (e) => {
      if (e.target.closest("button")) return;
      e.preventDefault();
      const r = panel.getBoundingClientRect(),
        dx = e.clientX - r.left,
        dy = e.clientY - r.top;
      const mv = (ev) => {
        ED.prefs.x = ev.clientX - dx;
        ED.prefs.y = ev.clientY - dy;
        ED.applyPanelPos();
      };
      const up = () => {
        removeEventListener("mousemove", mv, true);
        removeEventListener("mouseup", up, true);
        savePrefs();
      };
      addEventListener("mousemove", mv, true);
      addEventListener("mouseup", up, true);
    });
    $("#phead").addEventListener("dblclick", () => $("#pcol").click());
    // resize from left edge
    $("#rz").addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const right = panel.getBoundingClientRect().right;
      const mv = (ev) => {
        ED.prefs.w = Math.min(560, Math.max(280, right - ev.clientX));
        ED.prefs.x = right - ED.prefs.w;
        ED.applyPanelPos();
      };
      const up = () => {
        removeEventListener("mousemove", mv, true);
        removeEventListener("mouseup", up, true);
        savePrefs();
      };
      addEventListener("mousemove", mv, true);
      addEventListener("mouseup", up, true);
    });
    addEventListener("resize", () => ED.on && ED.applyPanelPos());
    ED.applyPanelPos();
  };

  ED.renderMode = () => {
    const el = ED.$("#pmode");
    el.innerHTML = "";
    const states = [
      ["normal", "Normal"],
      ["hover", "Hover"],
      ["active", "Active"],
      ["focus", "Focus"],
    ];
    const r1 = h(
      "div",
      "mrow",
      `<span title="Which state of the element you are editing">Editing</span>`,
    );
    const seg = h("div", "seg blue");
    states.forEach(([k, l]) => {
      const b = h("button", ED.state === k ? "on" : "", l);
      b.title =
        k === "normal"
          ? "Default appearance"
          : `Style how the element looks on :${k}. A live preview is forced while you edit.`;
      b.onclick = () => {
        ED.state = k;
        ED.syncForce();
        ED.renderPanel();
        ED.renderStatus();
      };
      seg.append(b);
    });
    r1.append(seg);
    const r2 = h(
      "div",
      "mrow",
      `<span title="Whether edits apply to one element or every similar element">Apply to</span>`,
    );
    const seg2 = h("div", "seg or");
    const el0 = ED.sel[0];
    const sim = el0 ? U.similarSel(el0) : null,
      n = sim ? document.querySelectorAll(sim).length : 0;
    const b1 = h("button", ED.scope === "one" ? "on" : "", "This element");
    b1.title = "Only the selected element(s)";
    const b2 = h(
      "button",
      ED.scope === "similar" ? "on" : "",
      sim ? `All similar · ${n}` : "All similar",
    );
    b2.disabled = !sim;
    b2.title = sim
      ? `Every element matching "${sim}" (${n} on this page)`
      : "This element has no usable class names to match similar elements";
    b1.onclick = () => {
      ED.scope = "one";
      ED.syncForce();
      ED.renderPanel();
    };
    b2.onclick = () => {
      ED.scope = "similar";
      ED.syncForce();
      ED.renderPanel();
    };
    seg2.append(b1, b2);
    r2.append(seg2);
    el.append(r1, r2);
    if (ED.querySel) {
      let n = 0;
      try {
        n = document.querySelectorAll(ED.querySel).length;
      } catch (e) {
        /* ignore */
      }
      el.append(
        h(
          "div",
          "note",
          `Editing <b style="color:#ffd60a">all ${n} elements</b> that match <b>${U.esc(ED.querySel)}</b> as one CSS rule. Click an element on the page to edit just that one.`,
        ),
      );
    }
  };

  ED.renderCrumbs = () => {
    const el = ED.$("#crumbs");
    el.innerHTML = "";
    const cur = ED.sel[ED.sel.length - 1];
    if (!cur) {
      el.append(h("span", "csep", "No element selected"));
      return;
    }
    const chain = [];
    for (let n = cur; n && n.nodeType === 1; n = n.parentElement)
      chain.unshift(n);
    const shown = chain.length > 6 ? chain.slice(-6) : chain;
    if (shown.length < chain.length) {
      el.append(h("span", "csep", "…"));
    }
    shown.forEach((n, i) => {
      if (i || shown.length < chain.length)
        el.append(h("span", "csep", ED.icon("chevR", 10)));
      const b = h(
        "button",
        "crumb" + (n === cur ? " cur c-blue" : ""),
        U.esc(n.tagName.toLowerCase() + (n.id ? "#" + n.id : "")),
      );
      if (n === cur) b.dataset.scl = "";
      b.title = U.label(n);
      if (ED.isLocked(n)) {
        b.disabled = true;
        b.title += " (locked)";
      }
      b.onclick = () => ED.select(n);
      el.append(b);
    });
    const kids = [...cur.children]
      .filter((k) => !ED.host.contains(k))
      .slice(0, 5);
    if (kids.length) {
      el.append(h("span", "csep", ED.icon("chevR", 10)));
      kids.forEach((k) => {
        const b = h("button", "crumb kid", U.esc(k.tagName.toLowerCase()));
        b.title = "Select child: " + U.label(k);
        if (ED.isLocked(k)) b.disabled = true;
        b.onclick = () => ED.select(k);
        el.append(b);
      });
      if (cur.children.length > 5)
        el.append(h("span", "csep", "+" + (cur.children.length - 5)));
    }
    el.scrollLeft = el.scrollWidth;
    ED.sc(el);
  };

  ED.renderTabs = () => {
    const el = ED.$("#tabs");
    el.innerHTML = "";
    TABS.forEach(([k, l]) => {
      const b = h("button", ED.tab === k ? "on" : "", l);
      b.onclick = () => {
        ED.tab = k;
        ED.renderTabs();
        ED.renderBody();
        ED.draw && ED.draw();
      };
      el.append(b);
    });
  };

  ED.renderBody = () => {
    const body = ED.$("#pbody"),
      st = body.scrollTop;
    body.innerHTML = "";
    if (!ED.sel.length && ED.tab !== "log") {
      body.append(
        h(
          "div",
          "empty",
          `<div class="big">${ED.icon("select", 22)}</div><h4>Select an element to edit it</h4>
        Hover over the page to preview, then click.<ul>
        <li>Click any element to select it; <span class="kbd">Shift</span>+click adds more</li>
        <li>Double-click text to edit it in place</li>
        <li><span class="kbd">[</span> parent · <span class="kbd">]</span> child · <span class="kbd">,</span> <span class="kbd">.</span> siblings</li>
        <li>Hold <span class="kbd">Alt</span> over another element to measure distance</li>
        <li><span class="kbd">?</span> shows every shortcut</li></ul>`,
        ),
      );
      return;
    }
    try {
      body.append(ED.panels[ED.tab]());
    } catch (e) {
      console.error("[PageTweak] panel error", e);
      body.append(
        h("div", "empty", "This tab hit an error: " + U.esc(e.message)),
      );
    }
    body.scrollTop = st;
    ED.refreshMarks();
    ED.sc(body);
  };

  ED.renderFoot = () => {
    const f = ED.$("#pfoot");
    f.innerHTML = "";
    const has = ED.sel.length > 0;
    const mk = (icon, text, title, fn, color) => {
      const b = h(
        "button",
        "c-" + color,
        ED.icon(icon, 14) + `<span>${text}</span>`,
      );
      b.dataset.scl = "";
      b.title = title;
      b.disabled = !has;
      b.onclick = fn;
      f.append(b);
    };
    mk(
      "reset",
      "Reset",
      "Reset every change on the selected element",
      () => {
        PT.resetRule(ED.targets());
        ED.renderBody();
      },
      "red",
    );
    mk(
      "copy",
      "Duplicate",
      "Duplicate (live only, not saved or exported)  Ctrl+D",
      () => ED.duplicate(),
      "yellow",
    );
    const locked = has && ED.sel.every((e) => ED.locked.has(e));
    mk(
      locked ? "unlock" : "lock",
      locked ? "Unlock" : "Lock",
      "Lock = ignore this element so it can't be selected or edited by accident  K",
      () => ED.toggleLock(),
      "green",
    );
    mk(
      "trash",
      "Remove",
      "Hide the element with display:none (reversible, saved and exported as CSS)  Delete",
      () => ED.removeSel(),
      "pink",
    );
    ED.sc(f);
  };

  ED.renderPanel = () => {
    ED.renderMode();
    ED.renderCrumbs();
    ED.renderTabs();
    ED.renderBody();
    ED.renderFoot();
    ED.renderStatus();
  };

  ED.renderStatus = () => {
    const s = ED.$("#status");
    if (!s) return;
    const el = ED.sel[ED.sel.length - 1],
      r = el && el.getBoundingClientRect();
    const st = PT.stats(),
      parts = [];
    parts.push(
      el
        ? `<span><b>${U.esc(U.label(el))}</b>${ED.sel.length > 1 ? ` +${ED.sel.length - 1}` : ""} · ${Math.round(r.width)} × ${Math.round(r.height)}</span>`
        : `<span>No selection</span>`,
    );
    if (ED.state !== "normal")
      parts.push(`<span><b>:${ED.state}</b> state</span>`);
    parts.push(
      `<span title="${PT.dirty ? "Edits not saved yet" : "All edits saved"}"><i class="sdot ${PT.dirty ? "" : "ok"}"></i>${st.elements} edited · ${PT.dirty ? "unsaved" : "saved"}</span>`,
    );
    if (PT.paused) parts.push(`<b style="color:#ffb454">Showing original</b>`);
    if (ED.viewport) parts.push(`<span>${ED.viewport}px viewport</span>`);
    const tool = ED.TOOLS && ED.TOOLS.find((t) => t[0] === ED.tool);
    if (tool) parts.push(`<span class="hint">${U.esc(tool[3])}</span>`);
    s.innerHTML = parts.join("");
  };
  PT.on(
    "change",
    () => ED.on && (ED.renderStatus(), ED.refreshMarks && ED.refreshMarks()),
  );
  PT.on("saved", () => ED.on && ED.renderStatus());
})();
