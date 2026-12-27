// Lovelace card editor (getConfigElement pattern, native pencil dialog).
// M1: entity pickers, sub-card list editor, range-binding inputs.
export class NutrientTankCardEditor extends HTMLElement {
  setConfig(config) { this._config = config; }
  set hass(value) { this._hass = value; }
}
