# UNiNUS Nutrient Tank Card

Home Assistant Lovelace card — nutrient tank **display only**: liquid-level animation, water-quality metrics (pH／EC／DO／water temp), manual switch toggles, tank health, and rule-engine status.

> **This card contains no control logic.** Refill／alarm *decisions* belong to [uninus-water-control](https://github.com/ivanlee1007/uninus-water-control) and [uninus-greenhouse-rule-engine](https://github.com/ivanlee1007/uninus-greenhouse-rule-engine). Switch sub-cards bind an already-configured `switch.*` entity and toggle it directly on click — the card is the manual hand, never the decider of *when*.

## Status

M0 scaffold. M1 (display-core port + sub-card grid + editor) pending.

## Install

HACS custom repository — pending first release.

## License

Apache License 2.0 — see [LICENSE](LICENSE).
