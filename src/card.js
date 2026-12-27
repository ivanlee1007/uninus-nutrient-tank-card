/**
 * UNiNUS Nutrient Tank Card — main card element.
 *
 * DISPLAY ONLY. The single write path in this file is the user's own click on
 * a switch sub-card (→ switch.turn_on/turn_off). There is NO backend: all
 * data comes from the Lovelace card config + hass.states; the rule-engine
 * layer is a read-only fingerprint scan (docs/PLAN.zh-hant.md §1).
 *
 * Rendering pattern ported 1:1 from the shipped uninus-nutrient-tank card
 * (vanilla HTMLElement + shadow DOM + targeted updates that preserve CSS
 * animations).
 *
 * XSS note: every dynamic value interpolated into innerHTML/outerHTML passes
 * through esc() (or fmt() for numbers, which always yields a fixed-decimal
 * string); SVG/icon constants are static literals of this module. Same
 * discipline as the shipped card — innerHTML sinks here are builder-controlled,
 * never user-free-text without escaping.
 */
import {
  CARD_VERSION, MNAME, DP,
  fmt, fmtEpoch,
  evalCard, rbarGeom, rbarPos, relationText, boundEntities,
  scanEngine, matchEngineToTank,
} from "./model.js";

const DROP_SVG = `<svg viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;

const SW_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="14" r="5"/><path d="M10 9V5h6v4M15 14h5a2 2 0 0 1 2 2v3" stroke-linecap="round"/><path d="M3 19h6" stroke-linecap="round"/></svg>`;

const HEALTH_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.6-9.2-9A5 5 0 0 1 12 6.5 5 5 0 0 1 21.2 12c-2.2 4.4-9.2 9-9.2 9z" stroke-linejoin="round"/><path d="M7 12h2.5l1.5-3 2 6 1.5-3H17" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const ENGINE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const METRIC_ICONS = {
  ph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M12 3v6l-5.5 9A2 2 0 0 0 8.2 21h7.6a2 2 0 0 0 1.7-3L12 9V3"/><path d="M8 15h8" opacity=".5"/></svg>`,
  ec: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2 5 13h5l-1 9 8-12h-5l1-8z" stroke-linejoin="round"/></svg>`,
  do: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="14" r="4"/><circle cx="16" cy="8" r="3"/><circle cx="17" cy="17" r="2"/></svg>`,
  temp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4.5 4.5 0 1 1-4 0z"/><path d="M12 9v6" stroke-linecap="round"/></svg>`,
};

const esc = (s) => String(s === undefined || s === null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Number tween (ported 1:1 — 700ms cubic ease-out). */
function animate(el, from, to, dp) {
  if (!el) return;
  const t0 = performance.now();
  const dur = 700;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(from + (to - from) * e, dp);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ===================================================================== CSS
// Palette + vessel + metric-tile animation stack ported 1:1 from the shipped
// card (light/dark tokens, glass cylinder geometry, rbar/valdir layers).
// Layout changed: main card FULL WIDTH + sub-card grid (half width, 2 cols).
const CARD_CSS = `
.shell{
  --bg:#F4F6FA; --card:#FFFFFF; --ink:#202735; --muted:#8591A6; --muted-line:#6b7a8d;
  --line:#DCE3EF; --panel:#EDF1F7; --panel-line:#E6EBF3;
  --accent:#00AEEF; --cyan-bg:#DDF6FD; --good:#086352; --good-bg:#D9F4ED;
  --high:#FF3038; --high-bg:#F4DCDD; --high-border:#FF7078; --low:#175a92;
  --neutral:#5F6E82; --neutral-bg:#EDF1F7; --wait:#b45309; --wait-bg:#fbeed9;
  --ph:#6D5AE0; --ph-bg:#ECE9FB; --ec:#00AEEF; --ec-bg:#DDF6FD;
  --do:#0E9F6E; --do-bg:#D9F4ED; --temp:#D97706; --temp-bg:#FBEED9;
  container:card/inline-size;background:var(--bg);color:var(--ink);
  border:1px solid var(--line);border-radius:16px;
  padding:12px 14px 13px;box-shadow:0 14px 35px rgba(20,40,55,.16);
  transition:background .3s,color .3s;
  font:14px/1.45 system-ui,'Microsoft JhengHei',sans-serif;
  -webkit-font-smoothing:antialiased;position:relative;
}
.shell.dark{
  --bg:#17232e; --card:#243442; --ink:#e3eff9; --muted:#b5c7d8; --muted-line:#a3b7c9;
  --line:#496173; --panel:#233648; --panel-line:#39566e;
  --accent:#15638d; --cyan-bg:#25435c; --good:#b3efdc; --good-bg:#274c47;
  --high:#ffd1ca; --high-bg:#623635; --high-border:#8c4a4a; --low:#c3deff;
  --neutral:#d2e3f0; --neutral-bg:#354859; --wait:#ffe0aa; --wait-bg:#574127;
  --ph:#a99df5; --ph-bg:#33305a; --ec:#54c8f5; --ec-bg:#1d4459;
  --do:#4fd6a5; --do-bg:#1d4a41; --temp:#f5b455; --temp-bg:#4d3a20;
  box-shadow:0 14px 35px rgba(0,0,0,.45);
}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
h2,h3,p{margin:0}
button{font:inherit;cursor:pointer}
.shell :focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}

/* ===== header: identity left + anomaly pills right ===== */
.head{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:10px}
.dropicon{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--cyan-bg)}
.dropicon svg{width:15px;height:19px}
.dropicon svg path{stroke:#202735;stroke-width:1.4;stroke-linejoin:round;fill:#08B4EE}
.shell.dark .dropicon svg path{stroke:#0e1a24}
.head h2{font-size:17px;font-weight:800;letter-spacing:-.01em}
.head .sub{font-size:11px;color:var(--muted);overflow-wrap:anywhere}
.pill{font-size:10.5px;line-height:1.3;font-weight:700;padding:3px 9px;border-radius:999px;
  background:var(--neutral-bg);color:var(--neutral);white-space:nowrap}
.pill.good{background:var(--good-bg);color:var(--good)}
.pill.high{background:var(--high-bg);color:var(--high)}
.pill.lowv{background:#E3EDF7;color:var(--low)}
.shell.dark .pill.lowv{background:#27405c;color:var(--low)}
.pill.wait{background:var(--wait-bg);color:var(--wait)}
.pill.run{background:var(--cyan-bg);color:#0097d8}
.shell.dark .pill.run{color:#7fd4f5}
.anom-area{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;align-items:center;max-width:100%}

/* ===== config-error banner (degrade, never blank) ===== */
.cfgerr{background:var(--wait-bg);border:1px solid var(--wait);color:var(--wait);
  border-radius:10px;padding:7px 11px;font-size:11.5px;margin-bottom:9px}
.cfgerr b{font-weight:800}
.cfgerr ul{margin:4px 0 0;padding-left:18px}
.cfgerr li{overflow-wrap:anywhere}

/* ===== layout: main card full width; sub-card grid below (half width) =====
   Two columns are the normal case (a 4-column sections-view dashboard gives
   ~424px cards); stacking to one column is reserved for genuinely narrow
   containers (card <= ~349px, i.e. content box <= 319px). ================== */
.layout{display:flex;flex-direction:column;gap:9px}
.subgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
@container card (max-width:319px){.subgrid{grid-template-columns:1fr}}
.subgrid>.mpanel:only-child{grid-column:1/-1}

/* ===== panels ===== */
.panel,.mpanel{background:var(--card);border:1px solid var(--line);border-radius:14px;min-width:0;
  box-shadow:0 1px 3px rgba(20,40,55,.06),0 6px 18px rgba(20,40,55,.035)}

/* ===== tank hero (main card, full width) ===== */
.tank-hero{padding:11px 14px 12px}
.tank-hero.alarm{border-color:var(--high-border);box-shadow:0 0 0 1px rgba(255,112,120,.35),0 10px 28px rgba(20,40,55,.05)}
.tank-hero.refilling .th-ic{animation:drop-pulse 1.6s ease-in-out infinite, rise-flash .9s ease-out 1}
@keyframes drop-pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.88);opacity:.8}}
@keyframes rise-flash{0%{box-shadow:0 0 0 0 rgba(8,180,238,.55)}100%{box-shadow:0 0 0 12px rgba(8,180,238,0)}}
.th-head{display:flex;align-items:center;gap:8px;margin-bottom:2px}
.th-ic{width:27px;height:27px;border-radius:8px;background:var(--cyan-bg);display:grid;place-items:center;flex:none}
.th-ic svg{width:14px;height:18px}
.th-ic svg path{stroke:#202735;stroke-width:1.4;stroke-linejoin:round;fill:#08B4EE}
.shell.dark .th-ic svg path{stroke:#0e1a24}
.th-name{font-size:13.5px;font-weight:700;color:var(--muted-line)}
.th-head .pill{margin-left:auto}
.th-body{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.th-read{min-width:0;align-self:center}
.th-valrow{display:flex;align-items:baseline;gap:5px;font-variant-numeric:tabular-nums}
.th-valrow .value{font-size:38px;font-weight:800;letter-spacing:-.045em;line-height:1.05}
.th-valrow small{font-size:13px;font-weight:700;color:var(--muted)}
/* v0.1.7: value rows are more-info targets — click opens the bound sensor's
   HA history dialog. Cursor + hover dotted underline are the only
   affordances; geometry untouched so every height anchor still holds. */
[data-mi]{cursor:pointer}
[data-mi]:hover .value,[data-mi]:hover .mp-val{text-decoration:underline dotted;text-underline-offset:4px}
.relation{display:block;font-size:12px;font-weight:600;color:var(--neutral);margin-top:5px}
.relation[data-tone="alarm"]{color:var(--high);font-weight:800}
.relation[data-tone="limit"]{color:var(--low)}
.th-facts{display:flex;flex-direction:column;gap:3px;
  font-size:11.5px;color:var(--muted);font-variant-numeric:tabular-nums}
.th-facts b{color:var(--ink);font-weight:700}
@container card (min-width:720px){
  .th-body{flex-wrap:nowrap}
  .th-facts{margin-left:auto;align-self:center;text-align:right}
}

/* ===== metric / sub-card tiles (animation stack ported 1:1) ===== */
.mpanel{position:relative;padding:10px 13px 11px;overflow:hidden;display:flex;flex-direction:column;gap:7px;--band-c:var(--acc)}
.mpanel::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,var(--acc),transparent 88%)}
.mpanel[data-m="ph"]{--acc:var(--ph);--acc-bg:var(--ph-bg)}
.mpanel[data-m="ec"]{--acc:var(--ec);--acc-bg:var(--ec-bg)}
.mpanel[data-m="do"]{--acc:var(--do);--acc-bg:var(--do-bg)}
.mpanel[data-m="temp"]{--acc:var(--temp);--acc-bg:var(--temp-bg)}
.mpanel[data-m="switch"]{--acc:var(--neutral);--acc-bg:var(--neutral-bg)}
.mpanel[data-m="health"]{--acc:var(--do);--acc-bg:var(--do-bg)}
.mpanel[data-m="engine"]{--acc:var(--ph);--acc-bg:var(--ph-bg)}
.mpanel.alarm{border-color:var(--high-border);background:linear-gradient(180deg,var(--high-bg),var(--card) 55%);--band-c:var(--high)}
.mpanel.alarm .mp-val{color:var(--high)}
.mpanel.unbound{border-style:dashed}
.mp-top{display:flex;align-items:center;gap:7px}
.mp-ic{width:26px;height:26px;border-radius:8px;background:var(--acc-bg);color:var(--acc);display:grid;place-items:center;flex:none}
.mp-ic svg{width:15px;height:15px}
.mp-name{font-size:12.5px;font-weight:700;color:var(--muted-line);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.unbound-tag{font-size:9.5px;border:1px dashed var(--line);border-radius:5px;padding:0 4px;color:var(--muted)}
.mp-state{margin-left:auto;flex:none}
.mp-valrow{display:flex;align-items:baseline;gap:4px}
.mp-val{font-size:29px;font-weight:800;letter-spacing:-.045em;line-height:1;font-variant-numeric:tabular-nums}
.mp-unit{font-size:11px;font-weight:700;color:var(--muted)}

/* two-zone direction indicator (rise → green ▲ upper, fall → amber ▼ lower);
   collapsed until a direction is known; sticky with float loop */
.valdir{display:none;grid-template-rows:1fr 1fr;place-items:center;flex:none;
  width:22px;height:40px;align-self:center}
.valdir.show-up,.valdir.show-down{display:inline-grid}
.valdir i{font-style:normal;font-size:15px;font-weight:800;line-height:1;opacity:0;transition:opacity .25s}
.valdir i.up{color:var(--good)}
.valdir i.down{color:var(--wait)}
.valdir.show-up i.up{opacity:1;animation:vd-float-up 1.8s ease-in-out infinite}
.valdir.show-down i.down{opacity:1;animation:vd-float-down 1.8s ease-in-out infinite}
@keyframes vd-float-up{0%,100%{transform:translateY(0);opacity:1}50%{transform:translateY(-2.5px);opacity:.55}}
@keyframes vd-float-down{0%,100%{transform:translateY(0);opacity:1}50%{transform:translateY(2.5px);opacity:.55}}
.mpanel .valdir{width:17px;height:30px}
.mpanel .valdir i{font-size:12px}

/* range bar: ambient band flow + breathing mark + looping event flash */
.rbar{margin-top:auto}
.rbar-track{position:relative;height:8px;border-radius:4px;background:var(--panel);border:1px solid var(--panel-line)}
.rbar-band{position:absolute;top:0;bottom:0;border-radius:3px;opacity:.3;
  background:repeating-linear-gradient(115deg,color-mix(in srgb,var(--band-c) 36%,transparent) 0 5px,color-mix(in srgb,var(--band-c) 11%,transparent) 5px 11px);
  animation:rbar-band-flow 3.4s linear infinite}
@keyframes rbar-band-flow{to{background-position:-22px 0}}
.mpanel.alarm .rbar-band{opacity:.35}
.rbar-mark{position:absolute;top:50%;width:13px;height:13px;border-radius:50%;background:var(--acc);color:var(--acc);
  border:2.5px solid var(--card);box-shadow:0 1px 3px rgba(20,40,55,.4);
  transform:translate(-50%,-50%);transition:left .7s cubic-bezier(.2,.7,.25,1),background .3s;
  animation:rbar-mark-breath 2.6s ease-in-out infinite}
@keyframes rbar-mark-breath{0%,100%{box-shadow:0 1px 3px rgba(20,40,55,.4),0 0 0 0 color-mix(in srgb,currentColor 42%,transparent)}
  50%{box-shadow:0 1px 3px rgba(20,40,55,.4),0 0 0 5px color-mix(in srgb,currentColor 0%,transparent)}}
.mpanel.alarm .rbar-mark{background:var(--high);color:var(--high);
  box-shadow:0 0 0 3px var(--high-bg),0 1px 4px rgba(20,40,55,.35);
  animation:rbar-mark-alarm 1.35s ease-in-out infinite}
@keyframes rbar-mark-alarm{0%,100%{box-shadow:0 0 0 3px var(--high-bg),0 1px 4px rgba(20,40,55,.35),0 0 0 0 color-mix(in srgb,var(--high) 0%,transparent)}
  50%{box-shadow:0 0 0 3px var(--high-bg),0 1px 4px rgba(20,40,55,.35),0 0 0 6px color-mix(in srgb,var(--high) 32%,transparent)}}
.rbar-ends{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);font-variant-numeric:tabular-nums;margin-top:3px}
.mpanel.unbound .rbar{opacity:.4}
.mpanel.unbound .rbar-mark{animation:none}
.rbar-flash{position:absolute;inset:0;border-radius:inherit;background:var(--band-c);filter:brightness(.75);
  opacity:0;transform:scaleX(0);transform-origin:left;pointer-events:none}
.rbar-flash.run-inc{animation:rbar-flash-inc 4s ease-out infinite}
.rbar-flash.run-dec{animation:rbar-flash-dec 4s ease-out infinite}
@keyframes rbar-flash-inc{0%{opacity:.5;transform:scaleX(var(--from,.3))}100%{opacity:0;transform:scaleX(1)}}
@keyframes rbar-flash-dec{0%{opacity:0;transform:scaleX(1)}
  55%{opacity:.45;transform:scaleX(calc((1 + var(--to,.3)) / 2))}
  100%{opacity:0;transform:scaleX(var(--to,.3))}}

/* ===== switch sub-card (manual toggle — the ONLY write path) ===== */
.rt-row{align-items:center;gap:12px}
.rt-state{font-size:29px}
.mpanel[data-m="switch"].rt-on .rt-state{color:var(--good)}
.mpanel[data-m="switch"]:not(.rt-on) .rt-state{color:var(--muted-line)}
.rt-toggle{min-height:30px;margin-left:auto}
.rt-track{width:46px;height:26px;border-radius:13px}
.rt-track::after{width:20px;height:20px}
.mode-switch[aria-checked="true"] .rt-track::after{transform:translateX(20px);background:#fff}
.rt-entity{margin-top:auto;font-size:10px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.mode-switch{display:flex;align-items:center;gap:6px;border:0;background:transparent;padding:0;min-height:30px;flex:none}
.mode-switch:disabled{opacity:.45;cursor:not-allowed}
.switch-track{width:34px;height:20px;border-radius:12px;background:var(--line);position:relative;flex:none;transition:background .15s ease}
.switch-track::after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:var(--muted-line);transition:transform .15s ease,background .15s ease}
.mode-switch[aria-checked="true"] .switch-track{background:#155f55}
.mode-switch[aria-checked="true"] .switch-track::after{transform:translateX(14px);background:#fff}
.shell.dark .mode-switch[aria-checked="true"] .switch-track{background:#f4cf5a}
.shell.dark .mode-switch[aria-checked="true"] .switch-track::after{background:#10171b}

/* ===== health sub-card (v0.1.6: autofit inline reasons; name row pinned top) ===== */
.h-wrap{flex:1 0 auto;display:flex;align-items:center;justify-content:center;min-height:0}
.h-inline{font-size:11.5px;line-height:1.45;color:var(--muted-line);overflow-wrap:anywhere;text-align:center;max-width:100%}
.h-inline.warn{color:var(--high);font-weight:700}

/* ===== engine sub-card (read-only fingerprint layer) ===== */
.erows{display:flex;flex-direction:column;gap:4px;margin-top:2px}
.erow{display:flex;align-items:baseline;gap:6px;font-size:11.5px;min-width:0}
.erow .ek{flex:none;font-size:9px;font-weight:800;border-radius:4px;padding:1px 4px;
  background:var(--acc-bg);color:var(--acc)}
.erow .en{font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.erow .ev{margin-left:auto;flex:none;color:var(--muted-line);font-variant-numeric:tabular-nums;white-space:nowrap}
.erow.fault .en{color:var(--high)}
.erow.fault .ek{background:var(--high-bg);color:var(--high)}
.enote{margin-top:auto;padding-top:5px;font-size:9.5px;color:var(--muted);border-top:1px dashed var(--line)}
.eempty{font-size:11.5px;color:var(--muted);padding:6px 0}

/* ===== glass cylinder gauge — ported 1:1 (water-control lineage) ===== */
.vessel{--level:0%;
  position:relative; display:block; width:70px; height:88px; flex:none;
  border:1.6px solid #86a9af; border-radius:50%/9px;
  background:linear-gradient(180deg,#f8fcfc,#edf4f5);
  box-shadow:0 4px 10px rgba(30,60,70,.14),inset 0 1px 3px rgba(255,255,255,.65); }
.vclip{position:absolute; inset:0; border-radius:inherit; overflow:hidden; z-index:1;}
.water{--vt:#4abec6; --vm:#20a9b7; --vd:#0c768b;
  position:absolute; left:0; right:0; bottom:0;
  background:linear-gradient(180deg,var(--vt),var(--vm) 42%,var(--vd));
  transition:height .7s cubic-bezier(.2,.7,.25,1); }
.water.full{--vt:#2bc793; --vm:#10ae7a; --vd:#087955;}
.water.alert{--vt:#f8878a; --vm:#ee6166; --vd:#b53642;}
.water::before{content:''; position:absolute; inset:0; mix-blend-mode:screen; opacity:.45;
  background:radial-gradient(circle 10px at 34% 42%,rgba(255,255,255,.34),transparent 66%),
             radial-gradient(circle 8px at 68% 66%,rgba(255,255,255,.26),transparent 66%),
             radial-gradient(circle 13px at 50% 88%,rgba(255,255,255,.2),transparent 66%);
  animation:caustic-drift 7s ease-in-out infinite alternate;}
@keyframes caustic-drift{to{transform:translate(3px,-4px) scale(1.05);}}
.water::after{content:''; position:absolute; inset:0; opacity:0; transition:opacity .3s;
  background:repeating-linear-gradient(180deg,transparent 0 9px,rgba(255,255,255,.15) 9px 12px);}
.water.running::after{opacity:1; animation:flow-rise .75s linear infinite;}
@keyframes flow-rise{to{background-position:0 -24px;}}
.bub{position:absolute; left:26%; bottom:2%; width:3.6px; height:3.6px; border-radius:50%; opacity:0;
  background:radial-gradient(circle at 35% 35%,rgba(255,255,255,.95),rgba(255,255,255,.3) 65%,transparent 75%);
  animation:bub-rise 2.6s linear infinite; animation-play-state:paused;}
.bub.b2{left:60%; width:4.6px; height:4.6px; animation-duration:3.3s; animation-delay:-1.4s;}
.water.running .bub{animation-play-state:running;}
@keyframes bub-rise{
  0%{bottom:2%; transform:translateX(0); opacity:0;}
  12%{opacity:.9;}
  50%{transform:translateX(3px);}
  88%{opacity:.5;}
  100%{bottom:94%; transform:translateX(-2px); opacity:0;} }
.ripple{position:absolute; left:0; right:0; top:-6px; height:12px; border-radius:50%; z-index:1;
  background:radial-gradient(ellipse at 50% 38%,#c9f4f1,var(--vt) 74%);
  box-shadow:inset 0 -2px 3px rgba(0,0,0,.22),0 1px 0 rgba(255,255,255,.45);
  animation:surface-sheen 3s ease-in-out infinite alternate;
  transition:opacity .3s;}
.water.full .ripple{background:radial-gradient(ellipse at 50% 38%,#d9f9e8,var(--vt) 74%);}
.water.alert .ripple{background:radial-gradient(ellipse at 50% 38%,#ffe3e2,var(--vt) 74%);}
@keyframes surface-sheen{to{transform:scaleX(1.02); filter:brightness(1.07);}}
.vortex{position:absolute; left:50%; top:50%; width:38px; height:10px; margin:-5px 0 0 -19px; border-radius:50%;
  background:conic-gradient(from 0deg,rgba(255,255,255,0) 0 35deg,rgba(255,255,255,.6) 65deg,rgba(255,255,255,0) 110deg 175deg,rgba(255,255,255,.5) 205deg,rgba(255,255,255,0) 250deg 360deg);
  -webkit-mask:radial-gradient(ellipse 62% 62% at 50% 50%,#000 32%,transparent 78%);
  mask:radial-gradient(ellipse 62% 62% at 50% 50%,#000 32%,transparent 78%);
  animation:vortex-spin 1.15s linear infinite; opacity:0; transition:opacity .3s;}
.water.running .vortex{opacity:1;}
@keyframes vortex-spin{to{transform:rotate(360deg);}}
.sr{position:absolute; left:50%; top:50%; width:9px; height:3.4px; margin:-1.7px 0 0 -4.5px; border-radius:50%;
  border:1.3px solid rgba(255,255,255,.9); opacity:0;}
.water.running .sr{animation:sr-ping .9s ease-out infinite;}
.water.running .sr.s2{animation-delay:.45s;}
@keyframes sr-ping{0%{transform:scale(.4); opacity:.95;}100%{transform:scale(2.6); opacity:0;}}
.sheen{position:absolute; inset:0; border-radius:inherit; z-index:3; pointer-events:none;
  background:linear-gradient(90deg,rgba(255,255,255,.5) 2%,rgba(255,255,255,.06) 16%,transparent 40%,transparent 62%,rgba(255,255,255,.05) 84%,rgba(255,255,255,.42) 98%);}
.sheen::after{content:''; position:absolute; top:9%; bottom:12%; left:11%; width:1.8px; border-radius:2px; background:rgba(255,255,255,.65);}
.rim{position:absolute; left:0; right:0; top:-6.5px; height:14px; border-radius:50%; z-index:4; pointer-events:none;
  border:1.6px solid #86a9af;
  background:linear-gradient(180deg,rgba(255,255,255,.62),rgba(255,255,255,.1) 55%,rgba(140,180,188,.22));
  transition:box-shadow .3s,border-color .3s;}
.vessel.running .rim{border-color:#5fc8ec; box-shadow:0 0 9px rgba(0,174,239,.65);}
.stream{position:absolute; top:5px; left:50%; margin-left:-1.7px; width:3.4px; z-index:5; overflow:hidden;
  border-radius:0 0 2px 2px; opacity:0; transition:opacity .25s;
  background:linear-gradient(180deg,#bfeefc,#39b6e8);
  height:calc(100% - var(--level) + 3px); max-height:calc(100% - 6px);}
.vessel.running .stream{opacity:.95;}
.stream::after{content:''; position:absolute; inset:0;
  background:repeating-linear-gradient(180deg,transparent 0 3px,rgba(255,255,255,.75) 3px 5px,transparent 5px 8px);
  animation:stream-flow .4s linear infinite;}
@keyframes stream-flow{to{background-position:0 8px;}}
.vessel.dry .ripple{opacity:0;}
.vessel{
  --tick-start:6px; --stem-x:13px;
  --low-tick:clamp(1px, var(--low-mark), 100% - 1px);
  --high-tick:clamp(1px, var(--high-mark), 100% - 1px);
  --low-badge:clamp(9px, var(--low-mark), 100% - 9px);
  --high-badge-min:9px;
}
.vessel[data-both-markers]{
  --low-badge:clamp(9px, min(var(--low-mark), (var(--low-mark) + var(--high-mark)) / 2 - 9px), 100% - 27px);
  --high-badge-min:calc(var(--low-badge) + 18px);
}
.vessel .low{--ink:#a32938; --tick:var(--low-tick); --badge:var(--low-badge);}
.vessel .high{--ink:#086352; --tick:var(--high-tick); --badge:clamp(var(--high-badge-min), var(--high-mark), 100% - 9px);}
.vessel-marker{position:absolute; left:var(--tick-start); width:calc(var(--stem-x) - var(--tick-start) + 1px);
  height:2px; z-index:6; color:var(--ink); border-top:2px solid; bottom:calc(var(--tick) - 1px); pointer-events:none;}
.marker-connector{position:absolute; inset:0; z-index:6; pointer-events:none;}
.marker-connector::before,.marker-connector::after{content:''; position:absolute; left:var(--stem-x); background:var(--ink);}
.marker-connector::before{width:1px; bottom:min(var(--tick), var(--badge));
  height:calc(max(var(--tick), var(--badge)) - min(var(--tick), var(--badge)) + 1px);}
.marker-connector::after{right:50%; height:1px; bottom:var(--badge);}
.marker-label{position:absolute; left:50%; z-index:7; transform:translate(-50%,50%);
  font:700 8px/11px system-ui,sans-serif; font-variant-numeric:tabular-nums; color:white; padding:0 2px;
  border-radius:2px; white-space:nowrap; max-width:100%; box-sizing:border-box;
  bottom:var(--badge); background:var(--ink);}
.marker-label[data-value-length="6"]{font-size:8px;}
.marker-label[data-value-length="7"]{font-size:7px;}
.vessel.alert{border-color:var(--high-border); animation:vessel-throb 1.35s ease-in-out infinite;}
@keyframes vessel-throb{0%,100%{box-shadow:0 0 0 0 rgba(255,48,56,0);}50%{box-shadow:0 0 0 1px rgba(255,48,56,.55),0 0 14px rgba(255,48,56,.35);}}
/* Wrapper hugs the scaled vessel's true visual box (rim top -6.5 → base 88,
   ×1.6 = 151.2px); origin -18px lands the visual at 0.4–151.6px inside. */
.vessel-wrap{position:relative;width:116px;height:152px;flex:none;margin:0 2px 0 0}
.vessel-wrap .vessel{transform:scale(1.6);transform-origin:0 -18px}

/* ===== compact mode (v0.1.4: height tightening — vessel 96px, head/gaps trimmed) ===== */
.shell[data-display-mode="compact"]{padding:5px 11px 6px}
.shell[data-display-mode="compact"] .head{margin-bottom:3px}
.shell[data-display-mode="compact"] .th-valrow .value{font-size:30px}
.shell[data-display-mode="compact"] .mp-val{font-size:23px}
.shell[data-display-mode="compact"] .rt-state{font-size:23px}
.shell[data-display-mode="compact"] .mpanel{padding:8px 10px 9px;gap:5px}
.shell[data-display-mode="compact"] .subgrid{gap:4px}
.shell[data-display-mode="compact"] .layout{gap:4px}
/* v0.1.4 two-card budget: trim hero padding + head icon so a compact card
   with 4 subcards lands ≤ ~430px (2 cards + 8px HA gap ≤ 873px viewport). */
.shell[data-display-mode="compact"] .tank-hero{padding:6px 12px 7px}
.shell[data-display-mode="compact"] .th-head{margin-bottom:0}
.shell[data-display-mode="compact"] .dropicon{width:26px;height:26px}
.shell[data-display-mode="compact"] .dropicon svg{width:13px;height:16px}
/* Vessel at natural scale: visual box = rim top(-6.5) → base(88) = 94.5px.
   Wrapper 96px hugs it; margin-top 7px lands the rim at +0.5px inside. */
.shell[data-display-mode="compact"] .vessel-wrap{width:74px;height:96px}
.shell[data-display-mode="compact"] .vessel-wrap .vessel{transform:none;margin-top:7px}

/* ===== notice ===== */
.notice{padding:26px 16px;text-align:center;color:var(--muted);font-size:13px}
.notice b{color:var(--ink)}

@media (prefers-reduced-motion:reduce){
  .water,.ripple,.water::before,.water::after,.water.running::after,.water.running .sr,.bub,.vortex,.sr,.stream,.stream::after,.rim,.sheen,.vessel.alert,.tank-hero.refilling .th-ic{animation:none;transition:none}
  .rbar-mark{transition:none;animation:none}
  .rbar-band,.rbar-flash,.valdir i{animation:none}
  .switch-track,.switch-track::after{transition:none}
}
`;

const HEALTH_META = {
  good: { pill: "good", text: "良好" },
  caution: { pill: "wait", text: "注意" },
  warning: { pill: "high", text: "警告" },
  noread: { pill: "", text: "無讀值" },
};

const ENGINE_KIND_LABEL = { group: "群組", rule: "規則", demand: "需求", fault: "故障" };

// ===================================================================== card
export class NutrientTankCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = null;
    this._displayed = {};   // last shown value per animation key
    this._lastDir = {};     // sticky direction — CONSTRUCTOR ONLY (survives re-renders)
    this._dirTimers = {};
    this._sig = null;
    this._bound = false;
    this._engineAt = 0;     // throttle for the engine fingerprint scan (2 s)
    this._engineCache = null;
    this._panelCache = {};  // innerHTML memo for engine/health panels
  }

  static getConfigElement() {
    return document.createElement("uninus-nutrient-tank-card-editor");
  }

  // Family-verified convention (rule-engine-card v0.3.2, official docs):
  // the stub must NOT carry a `type` key — the picker seeds
  // {type: 'custom:<tag>'} and spreads the stub over it; a type here can
  // overwrite the correct prefixed type (write-side twin of the v0.3.1
  // picker-spinner bug).
  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    this._config = config || null;
    this._sig = null; // force a full render on config change
    this._onHass();
  }

  getCardSize() {
    const n = this._config && Array.isArray(this._config.subcards) ? this._config.subcards.length : 0;
    return Math.max(4, 5 + Math.ceil(n / 2) * 2);
  }

  set hass(value) {
    if (value !== this._hass) this._hass = value;
    this._onHass();
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    if (!this._bound) {
      this.shadowRoot.innerHTML = `<style>${CARD_CSS}</style><div id="root"></div>`;
      this._root = this.shadowRoot.getElementById("root");
      this._root.addEventListener("click", (e) => this._onClick(e));
      this._bound = true;
    }
    this._onHass();
  }

  disconnectedCallback() {
    for (const timer of Object.values(this._dirTimers)) clearTimeout(timer);
    this._dirTimers = {};
    if (this._fitRO) { this._fitRO.disconnect(); this._fitRO = null; }
  }

  // ---- lifecycle ----------------------------------------------------------
  _onHass() {
    if (!this._root || !this._config) return;
    const sig = this._signature();
    if (sig !== this._sig || !this._root.querySelector(".shell")) {
      this._sig = sig;
      this._renderFull();
    }
    this._updateLive();
  }

  _signature() {
    // Boolean(this._hass): the first real hass arrival (after a null-hass
    // first render — the normal Lovelace order) must force ONE full re-render,
    // or binding-dependent markup (units, range-source note) stays empty
    // forever because _updateLive does not add/remove elements.
    return JSON.stringify([this._config, this._isDark(), Boolean(this._hass)]);
  }

  _isDark() {
    return Boolean(this._hass && this._hass.themes && this._hass.themes.darkMode);
  }

  _title() {
    const t = this._config && this._config.tank;
    return (t && t.name) || "養液桶";
  }

  _subtitle(tank) {
    // v0.1.4: no default text — a blank/omitted subtitle renders nothing.
    return (tank && tank.subtitle) || "";
  }

  // ---- full render ---------------------------------------------------------
  _renderFull() {
    const root = this._root;
    if (!root) return;
    const ev = evalCard(this._config, this._hass);
    const { tank, subcards, display } = ev.config;
    const dark = this._isDark();
    const tankEv = ev.tank;
    const scale = tank.scale_max;
    const level = tankEv.level;
    const bandLow = tankEv.bandLow;
    const bandHigh = tankEv.bandHigh;
    const hasBand = bandLow != null && bandHigh != null;
    const pct = level !== null && scale ? Math.max(0, Math.min(100, (level / scale) * 100)) : 0;
    const lowMark = hasBand && scale ? Math.max(0, Math.min(100, (bandLow / scale) * 100)) : null;
    const highMark = hasBand && scale ? Math.max(0, Math.min(100, (bandHigh / scale) * 100)) : null;
    const rel = relationText(tankEv.relation);
    const levelAlarm = tankEv.levelLow || tankEv.levelHigh;
    const anySwitchOn = subcards.some((sc, i) => sc.type === "switch" && ev.switches[i] && ev.switches[i].on);
    const refilling = anySwitchOn && !tankEv.levelLow;

    const errBanner = ev.ok ? "" : `
      <div class="cfgerr" role="alert"><b>設定錯誤（無效部分已略過）：</b><ul>${
        Object.entries(ev.errors).map(([k, v]) => `<li><code>${esc(k)}</code>：${esc(v)}</li>`).join("")
      }</ul></div>`;

    const pillsHtml = ev.pills
      .map((p) => `<span class="pill ${esc(p.cls)}">${esc(p.text)}</span>`)
      .join("");

    // facts column (main card)
    const factItems = [];
    if (scale != null) factItems.push(`<span>量程 <b>${esc(fmt(0, 2))} – ${esc(fmt(scale, 2))} m</b></span>`);
    if (hasBand) factItems.push(`<span>補水帶 <b>${esc(fmt(bandLow, 2))} – ${esc(fmt(bandHigh, 2))} m</b></span>`);
    if (tank.level_alarm_low != null || tank.level_alarm_high != null) {
      const lo = tank.level_alarm_low;
      const hi = tank.level_alarm_high;
      const txt = `${lo == null ? "" : `&lt;${esc(fmt(lo, 2))}`}${lo != null && hi != null ? " / " : ""}${hi == null ? "" : `&gt;${esc(fmt(hi, 2))}`}`;
      factItems.push(`<span>告警 <b>${txt}</b></span>`);
    }
    const factsHtml = factItems.length ? `<div class="th-facts">${factItems.join("")}</div>` : "";
    const showRel = Boolean(tank.level_sensor) && hasBand;
    const subTitle = this._subtitle(tank);

    const subHtml = subcards.map((sc, i) => this._subcardHtml(sc, i, ev)).join("");
    const subgridHtml = subcards.length ? `<div class="subgrid">${subHtml}</div>` : "";

    root.innerHTML = `
      <div class="shell${dark ? " dark" : ""}" data-display-mode="${esc(display.mode)}" data-card-version="${esc(CARD_VERSION)}" aria-label="${esc(this._title())} 狀態卡">
        ${errBanner}
        <header class="head">
          <span class="dropicon" aria-hidden="true">${DROP_SVG}</span>
          <div class="identity">
            <h2>${esc(this._title())}</h2>
            ${subTitle ? `<div class="sub">${esc(subTitle)}</div>` : ""}
          </div>
          <div class="anom-area" role="status" aria-live="polite" data-slot="anom">${pillsHtml}</div>
        </header>
        <div class="layout">
          <div class="panel tank-hero${levelAlarm ? " alarm" : ""}${refilling ? " refilling" : ""}" data-slot="hero">
            <div class="th-head">
              <span class="th-ic" aria-hidden="true">${DROP_SVG}</span>
              <span class="th-name">液位深度</span>
              ${this._levelPillHtml(tank, tankEv, level)}
            </div>
            <div class="th-body">
              <div class="vessel-wrap">
                <span class="vessel${levelAlarm ? " alert" : ""}${refilling ? " running" : ""}${level !== null && level <= 0.01 ? " dry" : ""}"
                  data-slot="vessel" role="meter"
                  aria-valuemin="0"${scale != null ? ` aria-valuemax="${esc(fmt(scale, 2))}"` : ""}${level !== null ? ` aria-valuenow="${esc(fmt(level, 2))}"` : ""}
                  aria-label="${scale != null ? `水位量程：0–${esc(fmt(scale, 2))} m` : "水位量程"}"
                  ${lowMark !== null && highMark !== null ? "data-both-markers" : ""}
                  style="--level:${pct}%;${lowMark !== null ? `--low-mark:${lowMark}%;` : ""}${highMark !== null ? `--high-mark:${highMark}%;` : ""}">
                  <span class="vclip"><span class="water${level !== null && hasBand && level >= bandHigh ? " full" : ""}${level !== null && hasBand && level < bandLow ? " alert" : ""}${refilling ? " running" : ""}" data-slot="water" style="height:${pct}%">
                    <span class="bub b1"></span><span class="bub b2"></span>
                    <span class="ripple"><span class="vortex"></span><span class="sr"></span><span class="sr s2"></span></span>
                  </span></span>
                  <span class="sheen"></span><span class="stream"></span><span class="rim"></span>
                  ${this._markerHtml("low", lowMark, `低補水 ${bandLow != null ? fmt(bandLow, 2) : "?"} m`)}
                  ${this._markerHtml("high", highMark, `高補水 ${bandHigh != null ? fmt(bandHigh, 2) : "?"} m`)}
                </span>
              </div>
              <div class="th-read">
                <div class="th-valrow"${tank.level_sensor ? ` data-mi="${esc(tank.level_sensor)}" title="點擊查看歷史圖表"` : ""}><span class="valdir${this._lastDir.level ? ` show-${this._lastDir.level}` : ""}" data-vk="level" aria-hidden="true"><i class="up">▲</i><i class="down">▼</i></span><span class="value" data-val="level">${level === null ? "—" : esc(fmt(level, DP.level))}</span><small> m</small></div>
                ${showRel ? `<span class="relation" data-slot="relation" data-tone="${esc(rel.tone)}">${esc(rel.text)}</span>` : ""}
              </div>
              ${factsHtml}
            </div>
          </div>
          ${subgridHtml}
        </div>
      </div>`;
    this._displayed = {};
    this._panelCache = {};
    this._fitHealthTiles(root);
    this._watchHealthGrid(root);
  }

  _levelPillHtml(tank, tankEv, level) {
    if (!tank.level_sensor) return `<span class="pill" data-slot="level-pill">未綁定</span>`;
    if (level === null) return `<span class="pill wait" data-slot="level-pill">無讀值</span>`;
    if (tankEv.levelLow) return `<span class="pill high" data-slot="level-pill">過低</span>`;
    if (tankEv.levelHigh) return `<span class="pill high" data-slot="level-pill">過高</span>`;
    return `<span class="pill good" data-slot="level-pill">正常</span>`;
  }

  _markerHtml(side, mark, labelText) {
    if (mark === null) return "";
    const shortLabel = labelText.endsWith(" m") ? labelText.slice(0, -2) : labelText;
    return `
        <span class="vessel-marker ${side}" aria-hidden="true"></span>
        <span class="marker-connector ${side}" aria-hidden="true"></span>
        <span class="marker-label ${side}" aria-hidden="true" data-value-length="6" title="${esc(labelText)}">${esc(shortLabel)}</span>`;
  }

  // ---- sub-card markup ------------------------------------------------------
  _subcardHtml(sc, i, ev) {
    if (sc.type === "metric") return this._metricHtml(sc, i, ev.metrics[i]);
    if (sc.type === "switch") return this._switchHtml(sc, i, ev.switches[i]);
    if (sc.type === "health") return this._healthHtml(sc, i, ev.health);
    if (sc.type === "engine") return this._engineHtml(sc, i, ev);
    return "";
  }

  _metricHtml(sc, i, mev) {
    const name = sc.label || MNAME[sc.metric] || sc.metric;
    const dp = DP[sc.metric] != null ? DP[sc.metric] : 2;
    const hasThr = mev.low != null && mev.high != null;
    const geom = hasThr ? rbarGeom(mev.low, mev.high) : null;
    const markPos = geom && mev.value !== null ? rbarPos(geom, mev.value) : 50;
    const bandStyle = geom
      ? `left:${rbarPos(geom, geom.lo)}%;width:${Math.max(0, rbarPos(geom, geom.hi) - rbarPos(geom, geom.lo))}%`
      : "left:0;width:0";
    const endLo = mev.low != null ? esc(fmt(mev.low, sc.metric === "temp" ? 0 : 1)) : "–";
    const endHi = mev.high != null ? esc(fmt(mev.high, sc.metric === "temp" ? 0 : 1)) : "–";
    return `
      <div class="mpanel${mev.state === "unbound" ? " unbound" : ""}${mev.alarm ? " alarm" : ""}" data-m="${esc(sc.metric)}" data-sc="${i}" title="${esc(name)}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${METRIC_ICONS[sc.metric] || ""}</span>
          <span class="mp-name">${esc(name)}${mev.state === "unbound" ? `<span class="unbound-tag">未綁定</span>` : ""}</span>
          ${this._statePillHtml(mev.state)}
        </div>
        <div class="mp-valrow"${sc.sensor ? ` data-mi="${esc(sc.sensor)}" title="點擊查看歷史圖表"` : ""}>
          <span class="valdir${this._lastDir["m" + i] ? ` show-${this._lastDir["m" + i]}` : ""}" data-vk="m${i}" aria-hidden="true"><i class="up">▲</i><i class="down">▼</i></span>
          <span class="mp-val" data-val="m${i}">${mev.state === "unbound" || mev.value === null ? "—" : esc(fmt(mev.value, dp))}</span>
          <span class="mp-unit">${esc(mev.unit)}</span>
        </div>
        <div class="rbar">
          <div class="rbar-track">
            <div class="rbar-band" style="${bandStyle}"></div>
            <div class="rbar-mark" style="left:${markPos}%;${mev.value === null || mev.state === "unbound" ? "opacity:.35" : ""}"></div>
            <span class="rbar-flash" aria-hidden="true"></span>
          </div>
          <div class="rbar-ends"><span>${endLo}</span><span></span><span>${endHi}</span></div>
        </div>
      </div>`;
  }

  _statePillHtml(state) {
    if (state === "ok") return `<span class="pill good mp-state">正常</span>`;
    if (state === "high") return `<span class="pill high mp-state">過高</span>`;
    if (state === "low") return `<span class="pill lowv mp-state">過低</span>`;
    if (state === "unavailable") return `<span class="pill wait mp-state">無讀值</span>`;
    return `<span class="pill mp-state">未綁定</span>`;
  }

  _switchHtml(sc, i, sev) {
    const on = Boolean(sev && sev.on);
    const exists = Boolean(sev && sev.exists);
    const stateText = !exists ? "無實體" : on ? "開啟" : "關閉";
    const label = (sev && sev.label) || sc.label || sc.entity;
    return `
      <div class="mpanel${on ? " rt-on" : ""}" data-m="switch" data-sc="${i}" title="${esc(label)}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${SW_SVG}</span>
          <span class="mp-name">${esc(label)}</span>
          <span class="pill mp-state">手動</span>
        </div>
        <div class="mp-valrow rt-row">
          <span class="mp-val rt-state" data-slot="sw-state-${i}">${esc(stateText)}</span>
          <button class="mode-switch rt-toggle" type="button" role="switch" data-act="sw" data-entity="${esc(sc.entity)}" data-sc="${i}"
            aria-checked="${on}" aria-label="${esc(label)}"${exists ? "" : " disabled"}>
            <span class="switch-track rt-track" aria-hidden="true"></span>
          </button>
        </div>
        <div class="rt-entity">${esc(sc.entity)}</div>
      </div>`;
  }

  _healthHtml(sc, i, health) {
    const h = health || { level: "noread", reasons: ["尚未計算"] };
    const meta = HEALTH_META[h.level] || HEALTH_META.noread;
    return `
      <div class="mpanel" data-m="health" data-sc="${i}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${HEALTH_SVG}</span>
          <span class="mp-name">桶健康狀態</span>
          <span class="${["pill", meta.pill, "mp-state"].filter(Boolean).join(" ")}" data-slot="health-level-${i}">${esc(meta.text)}</span>
        </div>
        <div class="h-wrap"><div class="h-inline${h.level === "warning" ? " warn" : ""}" data-slot="health-reasons-${i}">${this._healthReasonsHtml(h)}</div></div>
      </div>`;
  }

  // v0.1.5: reasons flow as ONE inline line joined by " · " — the stacked
  // <ul> (one <li> per reason) was the alarm-state height driver (125px tile,
  // and it stretched the whole grid row with it).
  _healthReasonsText(h) {
    return (h.reasons || []).slice(0, 6).join(" · ");
  }

  _healthReasonsHtml(h) {
    return esc(this._healthReasonsText(h));
  }

  // ---- v0.1.6: autofit the reasons text to the tile's spare space ----------
  // The tile BOX is stretched by its grid row (row height = tallest sibling,
  // usually the temp tile). Fit the reasons to the LARGEST font on a 0.5px
  // grid (10–20px) whose rendered height stays inside the spare space minus a
  // 4px safety margin — content-driven: short text grows to the 20px cap, the
  // current alarm string lands ~17.5px, 6 long reasons shrink to ~12.5px. The
  // tile never grows the row (except below the 10px floor, where the reasons
  // win: they are never truncated). Re-runs on text change and on any subgrid
  // resize (column width, sibling height e.g. a trend arrow appearing).
  _fitHealthTiles(root) {
    for (const tile of root.querySelectorAll('.mpanel[data-m="health"]')) {
      this._fitHealthReasons(tile);
    }
  }

  _fitHealthReasons(tile) {
    const el = tile.querySelector(".h-inline");
    const wrap = el && el.parentElement;
    if (!el || !wrap || !wrap.classList.contains("h-wrap")) return;
    const text = el.textContent;
    // Clean row budget: hide our OWN text while measuring, so the grid row
    // reflects the siblings' natural height only. Without this, a longer text
    // at the stale (larger) font size stretches the row first, and the
    // inflated sibling height becomes the budget we fit against — the tile
    // would then stay tall instead of shrinking back to its siblings.
    const prevDisplay = el.style.display;
    el.style.display = "none";
    let cap = -1;
    for (const sib of tile.parentElement.children) {
      if (sib !== tile && Math.abs(sib.offsetTop - tile.offsetTop) < 4) {
        cap = Math.max(cap, sib.clientHeight);
      }
    }
    const chrome = tile.clientHeight - wrap.clientHeight; // padding + name row + gap
    el.style.display = prevDisplay;
    // Lone tile (no same-row sibling): the tile IS its own row — there is no
    // spare space to fill, so enlarging would only grow the card. Base font.
    const avail = cap < 0 ? 0 : cap - chrome - 4;
    const key = text + "|" + Math.round(avail) + "|" + Math.round(tile.clientWidth);
    if (tile._fitKey === key && el.style.fontSize) return;
    tile._fitKey = key;
    if (!(avail >= 30)) { el.style.fontSize = ""; return; } // hidden/degenerate: base CSS
    const fits = (px) => {
      el.style.fontSize = px + "px";
      return el.getBoundingClientRect().height <= avail;
    };
    if (!fits(10)) { el.style.fontSize = "10px"; return; } // floor: grow slightly, never truncate
    if (fits(20)) { el.style.fontSize = "20px"; return; }
    let lo = 10, hi = 20, best = 10;
    while (hi - lo > 0.5) {
      const mid = Math.round(((lo + hi) / 2) * 2) / 2;
      if (mid === lo || mid === hi) break;
      if (fits(mid)) { best = mid; lo = mid; } else { hi = mid; }
    }
    el.style.fontSize = best + "px";
  }

  _watchHealthGrid(root) {
    if (this._fitRO) { this._fitRO.disconnect(); this._fitRO = null; }
    const grid = root.querySelector(".subgrid");
    if (!grid || typeof ResizeObserver === "undefined") return;
    this._fitRO = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        if (root.isConnected && this._root === root) this._fitHealthTiles(root);
      });
    });
    this._fitRO.observe(grid);
  }

  _engineHtml(sc, i, ev) {
    const body = this._engineBodyHtml(sc, ev);
    return `
      <div class="mpanel" data-m="engine" data-sc="${i}">
        <div class="mp-top">
          <span class="mp-ic" aria-hidden="true">${ENGINE_SVG}</span>
          <span class="mp-name">規則引擎狀態</span>
          <span class="pill mp-state" data-slot="engine-pill-${i}">${esc(this._enginePill(sc, ev))}</span>
        </div>
        <div data-slot="engine-body-${i}">${body}</div>
      </div>`;
  }

  _engineMatch(sc, ev) {
    if (!this._hass || !this._hass.states) return null;
    const now = Date.now();
    if (!this._engineCache || now - this._engineAt > 2000) {
      this._engineCache = scanEngine(this._hass);
      this._engineAt = now;
    }
    const { config } = ev;
    return matchEngineToTank(this._engineCache, boundEntities(config), sc.group ? { group: sc.group } : {});
  }

  _enginePill(sc, ev) {
    const m = this._engineMatch(sc, ev);
    if (!m || !m.rows.length) return "無引擎";
    if (m.actuationEnabled === true) return "D5 開";
    if (m.actuationEnabled === false) return "D5 關";
    return "唯讀";
  }

  _engineBodyHtml(sc, ev) {
    const m = this._engineMatch(sc, ev);
    if (!m || !m.rows.length) {
      return `<div class="eempty">未偵測到與本桶相關的規則引擎感測器。</div>
        <div class="enote">唯讀指紋比對 · 引擎感測器約 30 秒更新 · 命中記錄非事實溯源</div>`;
    }
    const rows = m.rows.slice(0, 8).map((r) => {
      if (r.kind === "fault") {
        return `<div class="erow fault"><span class="ek">故障</span><span class="en">${esc(r.text)}</span></div>`;
      }
      if (r.kind === "group") {
        const am = r.autoMaster === undefined ? "" : r.autoMaster ? " · 自動" : " · 手動";
        return `<div class="erow"><span class="ek">${esc(ENGINE_KIND_LABEL.group)}</span><span class="en">${esc(r.name)}</span><span class="ev">${esc(r.state)}${esc(am)}${r.locked ? " · 鎖定" : ""}</span></div>`;
      }
      if (r.kind === "rule") {
        const st = r.state === "match" ? "命中" : r.state === "no_match" ? "未命中" : "停用";
        const fired = r.lastFired ? ` · ${esc(fmtEpoch(r.lastFired))}` : "";
        const cnt = r.firedCount ? ` · ×${esc(String(r.firedCount))}` : "";
        return `<div class="erow"><span class="ek">${esc(ENGINE_KIND_LABEL.rule)}</span><span class="en" title="${esc(r.groupName || "")}">${esc(r.name)}</span><span class="ev">${esc(st)}${fired}${cnt}</span></div>`;
      }
      if (r.kind === "demand") {
        const arm = r.armed ? (r.gated ? "武裝·凍結" : "武裝") : "未武裝";
        return `<div class="erow"><span class="ek">${esc(ENGINE_KIND_LABEL.demand)}</span><span class="en">${esc(r.name)}</span><span class="ev">${esc(arm)} · ${esc(r.state === "on" ? "輸出開" : "輸出關")}</span></div>`;
      }
      return "";
    }).join("");
    const extra = m.rows.length > 8 ? `<div class="eempty">…另有 ${m.rows.length - 8} 筆（完整紀錄請用規則引擎管理卡）</div>` : "";
    return `<div class="erows">${rows}</div>${extra}
      <div class="enote">唯讀 · 命中記錄（非事實溯源）· 引擎感測器約 30 秒更新</div>`;
  }

  // ---- targeted live updates (preserve CSS animations) ----------------------
  _updateLive() {
    const root = this._root;
    if (!root || !this._config) return;
    const ev = evalCard(this._config, this._hass);
    const { tank, subcards } = ev.config;
    const tankEv = ev.tank;
    const scale = tank.scale_max;
    const level = tankEv.level;
    const bandLow = tankEv.bandLow;
    const bandHigh = tankEv.bandHigh;
    const hasBand = bandLow != null && bandHigh != null;
    const levelAlarm = tankEv.levelLow || tankEv.levelHigh;
    const anySwitchOn = subcards.some((sc, i) => sc.type === "switch" && ev.switches[i] && ev.switches[i].on);
    const refilling = anySwitchOn && !tankEv.levelLow;

    // main card: vessel + water + hero classes
    const vessel = root.querySelector('[data-slot="vessel"]');
    const water = root.querySelector('[data-slot="water"]');
    if (vessel && water) {
      const pct = level !== null && scale ? Math.max(0, Math.min(100, (level / scale) * 100)) : 0;
      vessel.style.setProperty("--level", `${pct}%`);
      water.style.height = `${pct}%`;
      if (level !== null) vessel.setAttribute("aria-valuenow", fmt(level, 2));
      else vessel.removeAttribute("aria-valuenow");
      water.classList.toggle("full", level !== null && hasBand && level >= bandHigh);
      water.classList.toggle("alert", level !== null && hasBand && level < bandLow);
      water.classList.toggle("running", refilling);
      vessel.classList.toggle("alert", levelAlarm);
      vessel.classList.toggle("running", refilling);
      vessel.classList.toggle("dry", level !== null && level <= 0.01);
      const hero = root.querySelector('[data-slot="hero"]');
      if (hero) {
        // Alarm border tracks the level alarm LIVE (the shipped card only did
        // this in compact mode — the main card border should never lag).
        hero.classList.toggle("alarm", levelAlarm);
        hero.classList.toggle("refilling", refilling);
      }
    }
    const relEl = root.querySelector('[data-slot="relation"]');
    if (relEl) {
      const rel = relationText(tankEv.relation);
      relEl.textContent = rel.text;
      relEl.dataset.tone = rel.tone;
    }
    const pillSlot = root.querySelector('[data-slot="level-pill"]');
    if (pillSlot) {
      const html = this._levelPillHtml(tank, tankEv, level);
      if (pillSlot.outerHTML !== html) pillSlot.outerHTML = html;
    }
    const anom = root.querySelector('[data-slot="anom"]');
    if (anom) {
      const html = ev.pills.map((p) => `<span class="pill ${esc(p.cls)}">${esc(p.text)}</span>`).join("");
      if (anom.innerHTML !== html) anom.innerHTML = html;
    }

    // level value animation
    const lvlEl = root.querySelector('[data-val="level"]');
    if (lvlEl) {
      const prev = this._displayed.level;
      if (level === null || level === undefined) {
        lvlEl.textContent = "—";
        this._displayed.level = null;
        this._applyValDir(root, "level", true);
      } else if (prev !== undefined && prev !== null && Math.abs(prev - level) > 1e-9) {
        animate(lvlEl, prev, level, DP.level);
        this._displayed.level = level;
        this._lastDir.level = level > prev ? "up" : "down";
        this._applyValDir(root, "level");
      } else if (prev === undefined || prev === null) {
        lvlEl.textContent = fmt(level, DP.level);
        this._displayed.level = level;
        this._applyValDir(root, "level");
      }
    }

    // sub-cards
    for (let i = 0; i < subcards.length; i += 1) {
      const sc = subcards[i];
      if (sc.type === "metric") this._updateMetric(root, sc, i, ev.metrics[i]);
      else if (sc.type === "switch") this._updateSwitch(root, sc, i, ev.switches[i]);
      else if (sc.type === "health") this._updateHealth(root, i, ev.health);
      else if (sc.type === "engine") this._updateEngine(root, sc, i, ev);
    }
  }

  _updateMetric(root, sc, i, mev) {
    const panel = root.querySelector(`.mpanel[data-sc="${i}"][data-m="${sc.metric}"]`);
    if (!panel) return;
    const dp = DP[sc.metric] != null ? DP[sc.metric] : 2;
    const key = "m" + i;
    panel.classList.toggle("alarm", Boolean(mev.alarm));
    const stateEl = panel.querySelector(".mp-state");
    if (stateEl) {
      const html = this._statePillHtml(mev.state);
      if (stateEl.outerHTML !== html) stateEl.outerHTML = html;
    }
    const valEl = panel.querySelector(`[data-val="${key}"]`);
    const prev = this._displayed[key];
    let changed = false;
    if (mev.value === null || mev.value === undefined) {
      if (valEl) valEl.textContent = "—";
      this._displayed[key] = null;
      // No reading: stop the looping flash — a sweeping bar over a dead sensor
      // is noise (deliberate deviation from bar-card's NaN loop).
      const looping = panel.querySelector(".rbar-flash.run-inc, .rbar-flash.run-dec");
      if (looping) looping.classList.remove("run-inc", "run-dec");
      this._applyValDir(root, key, true);
    } else if (prev === undefined || prev === null) {
      if (valEl) valEl.textContent = fmt(mev.value, dp);
      this._displayed[key] = mev.value;
      this._applyValDir(root, key);
    } else if (Math.abs(prev - mev.value) > 1e-9) {
      if (valEl) animate(valEl, prev, mev.value, dp);
      this._displayed[key] = mev.value;
      this._lastDir[key] = mev.value > prev ? "up" : "down";
      this._applyValDir(root, key);
      changed = true;
    }
    if (mev.low != null && mev.high != null) {
      const geom = rbarGeom(mev.low, mev.high);
      const mark = panel.querySelector(".rbar-mark");
      if (mark && mev.value !== null) {
        const position = `${rbarPos(geom, mev.value)}%`;
        mark.style.left = position;
        mark.style.opacity = "1";
        if (changed) this._fireMetricPulse(panel, geom, mev.value, mev.value > prev);
      }
    }
  }

  _fireMetricPulse(panel, geom, value, up) {
    const position = rbarPos(geom, value);
    const flash = panel.querySelector(".rbar-flash");
    if (!flash) return;
    flash.style.setProperty("--from", (position / 100).toFixed(3));
    flash.style.setProperty("--to", (position / 100).toFixed(3));
    flash.classList.remove("run-inc", "run-dec");
    void flash.offsetWidth;
    flash.classList.add(up ? "run-inc" : "run-dec");
  }

  _applyValDir(root, key, hidden) {
    const vd = root.querySelector(`.valdir[data-vk="${key}"]`);
    if (vd) vd.className = "valdir" + (!hidden && this._lastDir[key] ? ` show-${this._lastDir[key]}` : "");
  }

  _updateSwitch(root, sc, i, sev) {
    const btn = root.querySelector(`[data-act="sw"][data-sc="${i}"]`);
    const stateEl = root.querySelector(`[data-slot="sw-state-${i}"]`);
    const panel = root.querySelector(`.mpanel[data-sc="${i}"][data-m="switch"]`);
    if (!btn) return;
    const exists = Boolean(sev && sev.exists);
    const on = Boolean(sev && sev.on);
    btn.disabled = !exists;
    btn.setAttribute("aria-checked", String(on));
    if (stateEl) stateEl.textContent = !exists ? "無實體" : on ? "開啟" : "關閉";
    if (panel) panel.classList.toggle("rt-on", on);
  }

  _updateHealth(root, i, health) {
    const h = health || { level: "noread", reasons: [] };
    const meta = HEALTH_META[h.level] || HEALTH_META.noread;
    const levelEl = root.querySelector(`[data-slot="health-level-${i}"]`);
    if (levelEl) {
      levelEl.textContent = meta.text;
      levelEl.className = ["pill", meta.pill, "mp-state"].filter(Boolean).join(" ");
    }
    const reasonsEl = root.querySelector(`[data-slot="health-reasons-${i}"]`);
    if (reasonsEl) {
      // plain text via textContent — reasons are user-configured sensor names,
      // never HTML; no innerHTML on this path since v0.1.5
      const txt = this._healthReasonsText(h);
      const cls = `h-inline${h.level === "warning" ? " warn" : ""}`;
      let changed = false;
      if (reasonsEl.textContent !== txt) { reasonsEl.textContent = txt; changed = true; }
      if (reasonsEl.className !== cls) { reasonsEl.className = cls; changed = true; }
      // v0.1.6: text/weight changed → refit the autofit font size
      if (changed) {
        const tile = reasonsEl.closest(".mpanel");
        if (tile) this._fitHealthReasons(tile);
      }
    }
  }

  _updateEngine(root, sc, i, ev) {
    const pill = root.querySelector(`[data-slot="engine-pill-${i}"]`);
    if (pill) {
      const text = this._enginePill(sc, ev);
      if (pill.textContent !== text) pill.textContent = text;
    }
    const body = root.querySelector(`[data-slot="engine-body-${i}"]`);
    if (body) {
      const html = this._engineBodyHtml(sc, ev);
      if (this._panelCache["engine-" + i] !== html) {
        this._panelCache["engine-" + i] = html;
        body.innerHTML = html;
      }
    }
  }

  // ---- the ONLY write path: the user's own click on a switch sub-card -------
  _onClick(e) {
    // v0.1.7: clicking a value row opens the bound sensor's HA more-info
    // dialog (history chart). Pure navigation — dispatches the standard
    // hass-more-info event and never calls a service. Gated on the entity
    // existing in states: no entity → no dialog (HA would not show one).
    const mi = e.target.closest("[data-mi]");
    if (mi) {
      const entityId = mi.dataset.mi;
      if (entityId && this._hass && this._hass.states && this._hass.states[entityId]) {
        this.dispatchEvent(new CustomEvent("hass-more-info", {
          bubbles: true,
          composed: true,
          detail: { entityId },
        }));
      }
      return;
    }
    const target = e.target.closest("[data-act='sw']");
    if (!target || target.disabled) return;
    const entity = target.dataset.entity;
    if (!entity || !this._hass || !this._hass.states) return;
    const state = this._hass.states[entity];
    if (!state) return;
    const on = state.state === "on";
    const i = target.dataset.sc;
    const stateEl = this._root.querySelector(`[data-slot="sw-state-${i}"]`);
    target.disabled = true;
    if (stateEl) stateEl.textContent = "切換中…";
    const restore = () => { target.disabled = false; };
    try {
      const p = this._hass.callService("switch", on ? "turn_off" : "turn_on", { entity_id: entity });
      if (p && typeof p.then === "function") p.then(restore, restore);
    } catch (err) {
      restore();
    }
    // The next hass update re-syncs the label anyway (defensive: 3s cap).
    setTimeout(restore, 3000);
  }
}