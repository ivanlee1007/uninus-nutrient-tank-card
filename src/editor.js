/**
 * UNiNUS Nutrient Tank Card — Lovelace visual editor (M2).
 *
 * Native path (family rule): hosted in Lovelace's card-editor dialog via the
 * card's getConfigElement(); every edit dispatches `config-changed` and the
 * dashboard's Save persists it. NO backend, NO WebSocket — the editor never
 * touches hass.connection (tests assert this with a throwing getter).
 *
 * Interaction discipline (family rules, learned the hard way):
 *  - VALUE edits never re-render: they mutate the working copy and dispatch,
 *    so focus/caret stay inside the control being edited.
 *  - STRUCTURAL actions (add / move / delete sub-card) are explicit user
 *    actions — they dispatch, then re-render the list.
 *  - setConfig echoes of our own dispatch are ignored (JSON compare): the
 *    Lovelace round-trip must not close an open picker or steal focus.
 *  - hass updates propagate to HA controls IN PLACE (no re-render): the
 *    dialog re-syncs hass on every state change.
 *  - Validation: normalizeConfig(model.js) is the SAME boundary the card
 *    renders through — problems show as an honest banner, never as silence.
 */
import { METRICS, MNAME, DISPLAY_MODES, normalizeConfig } from "./model.js";

const esc = (s) => String(s === undefined || s === null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const TYPE_LABEL = {
  metric: "水質指標",
  switch: "開關",
  health: "桶健康狀態",
  engine: "規則引擎狀態",
};

const TANK_FIELDS = [
  { key: "name", label: "名稱", kind: "text" },
  { key: "subtitle", label: "副標題（作物等）", kind: "text", placeholder: "留白＝不顯示副標" },
  { key: "level_sensor", label: "液位感測器", kind: "entity", domains: ["sensor"], placeholder: "sensor.…（m／cm／mm）" },
  { key: "scale_max", label: "量程上限（m）", kind: "number" },
  { key: "refill_low", label: "補水帶下限（m）", kind: "number" },
  { key: "refill_high", label: "補水帶上限（m）", kind: "number" },
  { key: "level_alarm_low", label: "液位告警下限（m）", kind: "number" },
  { key: "level_alarm_high", label: "液位告警上限（m）", kind: "number" },
];

const SC_FIELDS = {
  metric: [
    { key: "metric", label: "指標", kind: "select", options: () => METRICS.map((m) => [m, MNAME[m] || m]) },
    { key: "sensor", label: "感測器", kind: "entity", domains: ["sensor"], placeholder: "sensor.…" },
    { key: "label", label: "顯示標籤（選填）", kind: "text" },
    { key: "low_entity", label: "下限實體（優先）", kind: "entity", domains: ["number", "input_number", "sensor"], placeholder: "number.…／input_number.…" },
    { key: "high_entity", label: "上限實體（優先）", kind: "entity", domains: ["number", "input_number", "sensor"], placeholder: "number.…／input_number.…" },
    { key: "low", label: "下限字面值（備援）", kind: "number" },
    { key: "high", label: "上限字面值（備援）", kind: "number" },
    { key: "enabled", label: "啟用警戒", kind: "bool" },
  ],
  switch: [
    { key: "entity", label: "開關實體", kind: "entity", domains: ["switch"], placeholder: "switch.…（共用開關可多卡綁同一實體）" },
    { key: "label", label: "顯示標籤（選填）", kind: "text" },
  ],
  health: [],
  engine: [
    { key: "group", label: "引擎群組 id（選填）", kind: "text", placeholder: "留空＝比對所有群組" },
  ],
};

const SC_STATIC = {
  health: "自我計算的桶健康狀態（良好／注意／警告／無讀值）＋原因清單。無設定欄位。",
  engine: "唯讀指紋比對本桶綁定實體的引擎感測器（命中記錄、D5、auto_master、共用需求、故障）。無控制操作。",
};

const ADD_DEFAULTS = {
  metric: { type: "metric", metric: "ph" },
  switch: { type: "switch" },
  health: { type: "health" },
  engine: { type: "engine" },
};

const ADD_ORDER = ["metric", "switch", "health", "engine"];

const EDITOR_CSS = `
:host{display:block}
.settings{container:editor/inline-size;color:var(--primary-text-color,#1c2b36);font-size:14px;line-height:1.5;padding:2px}
.ebanner{background:var(--error-color,#b3261e);color:#fff;border-radius:10px;padding:8px 12px;font-size:12.5px;margin-bottom:12px}
.ebanner b{font-weight:800}
.ebanner ul{margin:5px 0 0;padding-left:18px}
.ebanner li{overflow-wrap:anywhere;margin-bottom:2px}
.ebanner code{font-family:ui-monospace,Consolas,monospace;font-size:11.5px}
.esec{margin-bottom:16px}
.esec>h3{font-size:13px;font-weight:800;margin:0 0 8px;color:var(--primary-text-color,#1c2b36)}
.efields{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
.efield{display:flex;flex-direction:column;gap:5px;min-width:0}
.efield>label{font-size:12px;color:var(--secondary-text-color,#5b7286);font-weight:600;overflow-wrap:anywhere}
.efield input[type=text],.efield input[type=number],.efield select{width:100%;box-sizing:border-box;border:1px solid var(--divider-color,#cddce7);border-radius:8px;padding:8px 9px;font-size:13px;font-family:inherit;background:var(--card-background-color,#fff);color:var(--primary-text-color,#1c2b36)}
.efield input:focus,.efield select:focus{outline:2px solid var(--primary-color,#075f92);outline-offset:1px}
.efield ha-entity-picker{display:block;width:100%;min-width:0;min-height:42px}
.efield.wide{grid-column:1/-1}
.estatic{font-size:12px;color:var(--secondary-text-color,#5b7286);padding:4px 0;overflow-wrap:anywhere}
.ebool{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--secondary-text-color,#5b7286);min-height:38px}
/* ---- sub-card blocks ---- */
.escard{border:1px solid var(--divider-color,#cddce7);border-radius:10px;padding:10px 12px;margin-bottom:10px}
.escard-head{display:flex;align-items:center;gap:8px;margin-bottom:9px;min-width:0}
.escard-type{flex:none;font-size:10.5px;font-weight:800;border-radius:6px;padding:2px 7px;background:var(--primary-color,#075f92);color:var(--text-primary-color,#fff)}
.shell-dark .escard-type,.escard-type{background:color-mix(in srgb,var(--primary-color,#075f92) 16%,transparent);color:var(--primary-color,#075f92)}
.escard-title{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.escard-ops{flex:none;display:flex;gap:4px}
.escard-ops button{appearance:none;border:1px solid var(--divider-color,#cddce7);background:var(--card-background-color,#fff);color:var(--secondary-text-color,#5b7286);border-radius:7px;width:30px;height:28px;font-size:13px;font-family:inherit;cursor:pointer;line-height:1}
.escard-ops button:hover:not(:disabled){border-color:var(--primary-color,#075f92);color:var(--primary-color,#075f92)}
.escard-ops button:disabled{opacity:.35;cursor:default}
.escard-ops button[data-sc-act="del"]:hover{border-color:var(--error-color,#b3261e);color:var(--error-color,#b3261e)}
.eadd{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.eadd button{appearance:none;border:1px dashed var(--divider-color,#cddce7);background:transparent;color:var(--primary-text-color,#1c2b36);border-radius:9px;padding:7px 12px;font-size:12.5px;font-weight:600;font-family:inherit;cursor:pointer}
.eadd button:hover{border-color:var(--primary-color,#075f92);color:var(--primary-color,#075f92)}
.ehint{font-size:11.5px;color:var(--secondary-text-color,#5b7286);margin:10px 0 0}
.eempty{font-size:12.5px;color:var(--secondary-text-color,#5b7286);padding:6px 0}
`;

export class NutrientTankCardEditor extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    const css = document.createElement("style");
    css.textContent = EDITOR_CSS;
    this._shell = document.createElement("div");
    this._shell.className = "settings";
    root.append(css, this._shell);
    this._hass = null;
    this._config = null;
    this._work = null;          // working copy — the editor's source of truth
    this._lastDispatched = null; // JSON of the last config-changed payload (echo guard)
    this._rendered = false;
    this._shell.addEventListener("change", (e) => this._onChange(e));
    this._shell.addEventListener("click", (e) => this._onClick(e));
  }

  // ---- Lovelace lifecycle --------------------------------------------------
  setConfig(config) {
    const next = config && typeof config === "object" ? config : {};
    const json = JSON.stringify(next);
    if (json === this._lastDispatched) return; // echo of our own dispatch — leave the DOM alone
    this._config = next;
    this._work = structuredClone(next);
    this._render();
  }

  set hass(value) {
    const hadHass = Boolean(this._hass);
    this._hass = value;
    if (!hadHass && this._work) {
      // First hass arrival: re-render once so entity inputs upgrade to
      // ha-entity-picker (they need hass to list entities).
      this._render();
      return;
    }
    // Later hass updates (the dialog re-syncs on every state change):
    // propagate IN PLACE — a re-render here would close open pickers.
    for (const control of this._shell.querySelectorAll("ha-entity-picker,ha-switch,ha-selector")) {
      control.hass = value;
    }
  }

  get hass() {
    return this._hass;
  }

  // ---- rendering -------------------------------------------------------------
  _render() {
    this._rendered = true;
    const work = this._work || {};
    const tank = work.tank || {};
    const subcards = Array.isArray(work.subcards) ? work.subcards : [];
    const display = work.display || {};
    const mode = DISPLAY_MODES.includes(display.mode) ? display.mode : "standard";

    const tankCells = TANK_FIELDS
      .map((f) => this._fieldCell(f, tank[f.key], `data-tf="${f.key}" data-tf-kind="${f.kind}"`, ""))
      .join("");

    const cards = subcards.map((sc, i) => this._scCard(sc, i, subcards.length)).join("");
    const addBtns = ADD_ORDER
      .map((t) => `<button type="button" data-add="${t}">＋ ${esc(TYPE_LABEL[t])}</button>`)
      .join("");

    this._shell.innerHTML = `
      <div data-slot="ebanner"></div>
      <section class="esec">
        <h3>顯示</h3>
        <div class="efields">
          ${this._fieldCell({ label: "顯示模式", kind: "select", options: () => [["standard", "標準"], ["compact", "緊密"]], placeholder: "" }, mode, "data-df=\"mode\"", "")}
        </div>
      </section>
      <section class="esec">
        <h3>養液桶（主卡）</h3>
        <div class="efields">${tankCells}</div>
      </section>
      <section class="esec">
        <h3>子卡（${subcards.length}）</h3>
        ${cards || '<div class="eempty">尚無子卡——用下方按鈕新增。</div>'}
        <div class="eadd">${addBtns}</div>
      </section>
      <p class="ehint">所有設定存在這張卡片的 YAML；用儀表板的「儲存」保留變更。本卡無後端——沒有儲存按鈕、不走 WebSocket。開關子卡只做手動切換，補水／告警的自動控制請用 water-control 卡或規則引擎。</p>`;
    this._enhance();
    this._renderBanner();
  }

  _fieldCell(f, value, dataAttrs, extraCls) {
    let control;
    if (f.kind === "select") {
      const opts = (f.options ? f.options() : []).map(([v, l]) =>
        `<option value="${esc(v)}"${v === value ? " selected" : ""}>${esc(l)}</option>`).join("");
      control = `<select ${dataAttrs}>${opts}</select>`;
    } else if (f.kind === "bool") {
      control = `<label class="ebool"><input type="checkbox" ${dataAttrs}${value ? " checked" : ""}><span>${esc(f.label)}</span></label>`;
      return `<div class="efield ${extraCls}">${control}</div>`; // label lives inside
    } else if (f.kind === "entity") {
      const domains = esc(JSON.stringify(f.domains || ["sensor"]));
      control = `<input type="text" ${dataAttrs} data-entity="1" data-domains='${domains}' value="${esc(value || "")}" placeholder="${esc(f.placeholder || "entity_id")}">`;
    } else if (f.kind === "number") {
      const shown = value === undefined || value === null ? "" : esc(value);
      control = `<input type="number" step="any" ${dataAttrs} value="${shown}" placeholder="${esc(f.placeholder || "")}">`;
    } else {
      control = `<input type="text" ${dataAttrs} value="${esc(value || "")}" placeholder="${esc(f.placeholder || "")}">`;
    }
    return `<div class="efield ${extraCls}"><label>${esc(f.label)}</label>${control}</div>`;
  }

  _scTitle(sc) {
    if (sc.type === "metric") {
      const name = MNAME[sc.metric] || sc.metric || "?";
      const bits = [name, sc.sensor, sc.label].filter(Boolean);
      return bits.join(" · ");
    }
    if (sc.type === "switch") {
      const bits = [sc.label, sc.entity].filter(Boolean);
      return bits.length ? bits.join(" · ") : "開關（未設定）";
    }
    if (sc.type === "engine") {
      return sc.group ? `規則引擎 · 群組 ${sc.group}` : "規則引擎狀態";
    }
    return TYPE_LABEL[sc.type] || sc.type;
  }

  _scCard(sc, i, n) {
    const fields = (SC_FIELDS[sc.type] || [])
      .map((f) => this._fieldCell(f, sc[f.key], `data-sc="${i}" data-sf="${f.key}" data-sf-kind="${f.kind}"`, ""))
      .join("");
    const staticNote = SC_STATIC[sc.type]
      ? `<div class="efield wide"><div class="estatic">${esc(SC_STATIC[sc.type])}</div></div>`
      : "";
    const safeType = TYPE_LABEL[sc.type] ? sc.type : "metric";
    return `
      <div class="escard" data-sc-block="${i}">
        <div class="escard-head">
          <span class="escard-type">${esc(TYPE_LABEL[safeType] || safeType)}</span>
          <span class="escard-title" title="${esc(this._scTitle(sc))}">${esc(this._scTitle(sc))}</span>
          <span class="escard-ops">
            <button type="button" data-sc-act="up" data-sc="${i}"${i === 0 ? " disabled" : ""} aria-label="上移">↑</button>
            <button type="button" data-sc-act="down" data-sc="${i}"${i === n - 1 ? " disabled" : ""} aria-label="下移">↓</button>
            <button type="button" data-sc-act="del" data-sc="${i}" aria-label="刪除子卡">✕</button>
          </span>
        </div>
        <div class="efields">${fields}${staticNote}</div>
      </div>`;
  }

  /** Upgrade plain inputs to native HA controls when the frontend provides them.
   *  Fallback (no HA frontend, e.g. test harness): plain inputs stay usable. */
  _enhance() {
    if (!this._hass) return; // pickers need hass; the hass setter re-renders on first arrival
    if (customElements.get("ha-entity-picker")) {
      for (const input of this._shell.querySelectorAll("input[data-entity]")) {
        let domains = ["sensor"];
        try { domains = JSON.parse(input.dataset.domains || "[]"); } catch (err) { domains = ["sensor"]; }
        const picker = document.createElement("ha-entity-picker");
        picker.hass = this._hass;
        picker.selector = { entity: { domain: domains.length ? domains : ["sensor"], multiple: false } };
        picker.value = input.value || undefined;
        for (const attr of input.attributes) {
          if (attr.name.startsWith("data-")) picker.setAttribute(attr.name, attr.value);
        }
        picker.addEventListener("value-changed", (ev) => {
          const v = ev.detail && ev.detail.value;
          this._applyEntityValue(picker, v ? String(v) : "");
        });
        input.replaceWith(picker);
      }
    }
    if (customElements.get("ha-switch")) {
      for (const box of this._shell.querySelectorAll('input[type="checkbox"][data-sf-kind="bool"]')) {
        const sw = document.createElement("ha-switch");
        sw.checked = box.checked;
        for (const attr of box.attributes) {
          if (attr.name.startsWith("data-")) sw.setAttribute(attr.name, attr.value);
        }
        sw.addEventListener("change", () => {
          const sc = this._subcard(Number(sw.dataset.sc));
          if (!sc) return;
          sc[sw.dataset.sf] = Boolean(sw.checked);
          this._dispatch();
        });
        box.replaceWith(sw);
      }
    }
  }

  _subcard(i) {
    const list = this._work && this._work.subcards;
    return Array.isArray(list) && Number.isInteger(i) && list[i] ? list[i] : null;
  }

  // ---- validation banner (targeted update — never a full re-render) ----------
  _renderBanner() {
    const slot = this._shell.querySelector("[data-slot='ebanner']");
    if (!slot) return;
    const { errors } = normalizeConfig(this._work || {});
    const keys = Object.keys(errors);
    if (!keys.length) {
      slot.innerHTML = "";
      return;
    }
    slot.innerHTML = `<div class="ebanner" role="alert"><b>設定問題（${keys.length}）——卡片會略過無效部分並顯示同樣的提示：</b><ul>${
      keys.map((k) => `<li><code>${esc(k)}</code>：${esc(errors[k])}</li>`).join("")
    }</ul></div>`;
  }

  // ---- dispatch ----------------------------------------------------------------
  _dispatch() {
    this._lastDispatched = JSON.stringify(this._work);
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config: structuredClone(this._work) },
      bubbles: true,
      composed: true,
    }));
    this._renderBanner();
  }

  _applyEntityValue(el, value) {
    if (el.dataset.tf) {
      const tank = this._work.tank || (this._work.tank = {});
      if (value === "") delete tank[el.dataset.tf];
      else tank[el.dataset.tf] = value;
    } else if (el.dataset.sf && el.dataset.sc !== undefined) {
      const sc = this._subcard(Number(el.dataset.sc));
      if (!sc) return;
      if (value === "") delete sc[el.dataset.sf];
      else sc[el.dataset.sf] = value;
    } else {
      return;
    }
    this._dispatch();
  }

  // ---- events -------------------------------------------------------------------
  _onChange(event) {
    const t = event.target;
    if (!t || !t.matches) return;
    // HA custom controls — AND any native events bubbling out of their innards
    // (the real entity picker contains an input) — are handled by their own
    // dedicated listeners. Without this guard a bubbled change would be
    // processed twice: once by closest([data-tf]) and once by value-changed.
    if (t.closest && t.closest("ha-entity-picker,ha-switch,ha-selector")) return;

    if (t.matches("[data-df='mode']")) {
      const display = this._work.display || (this._work.display = {});
      display.mode = t.value;
      this._dispatch();
      return;
    }

    const tf = t.closest("[data-tf]");
    if (tf && this._work) {
      const tank = this._work.tank || (this._work.tank = {});
      const key = tf.dataset.tf;
      const kind = tf.dataset.tfKind;
      const value = this._readValue(kind, tf);
      if (value === undefined) delete tank[key];
      else tank[key] = value;
      this._dispatch();
      return;
    }

    const sf = t.closest("[data-sf]");
    if (sf && sf.dataset.sc !== undefined) {
      const sc = this._subcard(Number(sf.dataset.sc));
      if (!sc) return;
      const value = this._readValue(sf.dataset.sfKind, sf);
      if (value === undefined) delete sc[sf.dataset.sf];
      else sc[sf.dataset.sf] = value;
      this._dispatch();
    }
  }

  /** Read one control's value with schema semantics: empty → undefined
   *  (the key is REMOVED — same as the YAML "clear" rule); numbers stay
   *  numbers; a non-finite number text is kept as-is so the validation
   *  banner flags it honestly (never a silent drop of user input). */
  _readValue(kind, el) {
    if (kind === "bool") return Boolean(el.checked);
    const text = String(el.value ?? "").trim();
    if (text === "") return undefined;
    if (kind === "number") {
      const n = Number(text);
      return Number.isFinite(n) ? n : text;
    }
    return text;
  }

  _onClick(event) {
    const add = event.target.closest("[data-add]");
    if (add) {
      const type = add.dataset.add;
      if (!ADD_DEFAULTS[type] || !this._work) return;
      if (!Array.isArray(this._work.subcards)) this._work.subcards = [];
      this._work.subcards.push(structuredClone(ADD_DEFAULTS[type]));
      this._dispatch();
      this._render(); // structural action — explicit user click, re-render is the allowed pattern
      return;
    }
    const op = event.target.closest("[data-sc-act]");
    if (!op || op.disabled) return;
    const i = Number(op.dataset.sc);
    const act = op.dataset.scAct;
    const list = this._work && this._work.subcards;
    if (!Array.isArray(list) || !Number.isInteger(i) || !list[i]) return;
    if (act === "del") {
      list.splice(i, 1);
    } else if (act === "up" && i > 0) {
      const tmp = list[i - 1]; list[i - 1] = list[i]; list[i] = tmp;
    } else if (act === "down" && i < list.length - 1) {
      const tmp = list[i + 1]; list[i + 1] = list[i]; list[i] = tmp;
    } else {
      return;
    }
    this._dispatch();
    this._render(); // structural action — explicit user click
  }
}