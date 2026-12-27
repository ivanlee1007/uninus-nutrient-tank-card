// Main card element. M1: port glass-tube level animation + metric tiles from
// uninus-nutrient-tank dashboard.js; add main-full-width + sub-card half-width grid.
export class NutrientTankCard extends HTMLElement {
  setConfig(config) { this._config = config; }
  set hass(value) { this._hass = value; }
  get hass() { return this._hass; }
  getCardSize() { return 4; }
}
