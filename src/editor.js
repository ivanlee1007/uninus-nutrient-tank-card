// Lovelace card editor (getConfigElement pattern, native pencil dialog).
//
// M1 status: stub. The full visual editor (entity pickers, sub-card list
// management, range-entity binding) lands in M2 — see docs/PLAN.zh-hant.md §7.
// Until then the card is configured through Lovelace YAML; this stub exists so
// the editor dialog shows an honest notice instead of a blank panel.
export class NutrientTankCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._render();
  }

  set hass(value) {
    this._hass = value;
  }

  _render() {
    if (this._rendered) return;
    this._rendered = true;
    this.innerHTML = `
      <div style="padding:14px;font:13px/1.6 system-ui,'Microsoft JhengHei',sans-serif;color:var(--primary-text-color,#202735)">
        <p style="margin:0 0 8px;font-weight:700">視覺編輯器開發中（M2）</p>
        <p style="margin:0;color:var(--secondary-text-color,#5F6E82)">
          本卡為純顯示卡，所有設定存在 Lovelace YAML（無後端、無 WebSocket）。
          欄位結構與範例請見 repo 內 docs/PLAN.zh-hant.md §3。
        </p>
      </div>`;
  }
}