// UNiNUS Nutrient Tank Card - registration entry.
// Display-only Lovelace card. Control logic lives elsewhere (water-control /
// rule-engine); switch sub-cards bind an entity and toggle it on click - the
// card is the manual hand + display, never the decider.
//
// Family conventions (card-picker-prefix-fix lesson):
//  - The customCards registry `type` carries the UNPREFIXED tag name: the
//    picker prepends `custom:` itself; a prefixed registration double-prefixes
//    and the picker grid spins forever.
//  - Duplicate-registration guard: if the bundle is ever loaded twice (two
//    resource entries, HACS + manual copy during migration), the picker must
//    not show the card twice.
import { NutrientTankCard } from "./card.js";
import { NutrientTankCardEditor } from "./editor.js";

const TAG = "uninus-nutrient-tank-card";
const EDITOR_TAG = `${TAG}-editor`;

if (!customElements.get(TAG)) customElements.define(TAG, NutrientTankCard);
if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, NutrientTankCardEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === TAG)) {
  window.customCards.push({
    type: TAG,
    name: "UNiNUS Nutrient Tank",
    description: "養液桶顯示卡：液位動畫、水質資訊、開關手動切換、桶健康與引擎狀態（純顯示，不含控制邏輯）",
    documentationURL: "https://github.com/ivanlee1007/uninus-nutrient-tank-card",
  });
}