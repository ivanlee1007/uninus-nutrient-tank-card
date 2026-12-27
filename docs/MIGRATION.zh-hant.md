# 舊卡 → 新卡遷移指南

> 適用：從 `uninus-nutrient-tank` 整合內附的舊卡（`custom:nutrient-tank-card`，
> 設定存於後端 config entry）遷移到本獨立卡片
> （`custom:uninus-nutrient-tank-card`，設定存於 Lovelace YAML）。

## 0. 兩張卡可以並存

舊元素標籤是 `nutrient-tank-card`、新的是 `uninus-nutrient-tank-card`——**不同標籤、可同時存在**。
建議過渡期兩張都留著，逐桶對照無誤後再移除舊卡。舊整合（後端）完全不動：
新卡是純前端卡片，不需要 `uninus_nutrient_tank` 整合存在也能顯示（綁到哪些實體就顯示哪些）。

## 1. 型別與綁定方式

| | 舊卡 | 新卡 |
|---|---|---|
| YAML 型別 | `custom:nutrient-tank-card` | `custom:uninus-nutrient-tank-card` |
| 設定存放 | 後端 config entry（卡片內編輯器經 WebSocket 寫回） | Lovelace YAML（卡片內編輯器經原生 `config-changed`，按儀表板「儲存」生效） |
| 必要欄位 | `entry: <config_entry_id>` | `tank.name`＋至少一個感測器綁定 |
| 後端依賴 | 需要 `uninus_nutrient_tank` 整合 | **無**（純顯示） |

舊 YAML：

```yaml
type: custom:nutrient-tank-card
entry: 01JXXXXXXXXXXXXXXXXXXXXX
title: 養液桶 (1-1)
```

新 YAML（無 entry——所有欄位直接寫在卡片設定裡）：

```yaml
type: custom:uninus-nutrient-tank-card
tank:
  name: 養液桶 (1-1)
  level_sensor: sensor.t1_level
  scale_max: 1.8
  refill_low: 0.4
  refill_high: 1.6
  level_alarm_low: 0.25
  level_alarm_high: 1.7
subcards:
  - {type: metric, metric: ph, sensor: sensor.t1_ph, low: 5.5, high: 6.5}
  - {type: metric, metric: ec, sensor: sensor.t1_ec, low: 0.8, high: 1.6}
  - {type: switch, entity: switch.t1_refill, label: 補水}
  - {type: health}
  - {type: engine}
display:
  mode: standard
```

## 2. 欄位對照表（舊後端欄位 → 新 YAML 欄位）

| 舊（config entry options） | 新（卡片 YAML） | 備註 |
|---|---|---|
| `name` | `tank.name` | 相同語意 |
| `subtitle` | `tank.subtitle` | 語意不同：新卡（v0.1.4起）留白＝不顯示副標；舊卡留白時顯示預設「水耕養液監測」 |
| `level_sensor` | `tank.level_sensor` | m／cm／mm 單位自動換算（相同） |
| `scale_max` | `tank.scale_max` | 綁定了液位感測器時必填（相同跨欄規則） |
| `refill_low` / `refill_high` | `tank.refill_low` / `tank.refill_high` | 補水帶；low＜high、high≤scale_max（相同跨欄規則） |
| `level_alarm_low` / `level_alarm_high` | `tank.level_alarm_low` / `tank.level_alarm_high` | 相同語意 |
| `ph_sensor` / `ec_sensor` / `do_sensor` / `temp_sensor` | 各一張 `type: metric` 子卡（`metric: ph/ec/do/temp`＋`sensor:`） | 舊卡四指標固定全顯示；新卡自由增刪 |
| `ph_low` / `ph_high` …（`{metric}_low/high`） | metric 子卡的 `low` / `high` | 新卡另支援 `low_entity` / `high_entity`（number 實體優先、字面備援） |
| `ph_enabled` …（`{metric}_enabled`） | metric 子卡的 `enabled` | 停用＝顯示數值但不警戒（相同語意） |
| `refill_switch` | 一張 `type: switch` 子卡（`entity:`） | 點擊直接 `switch.turn_on/turn_off`（相同行為）；可多張子卡綁同一開關 |
| 開關位置選項（`bottom`／`top`／`tile`） | 子卡順序 | 新卡版面＝子卡清單順序，沒有位置選項 |
| `display.mode`：`standard`／`compact`／`compact_tide`／`compact_echo` | `display.mode`：`standard`／`compact` | `compact_tide`／`compact_echo` 未移植（見 PLAN §11 未決事項） |
| `event_enabled` / `event_type` / `recovery_event_type` / `action_service` / `action_data` | **無對應** | 這些是後端警報事件／動作（控制邏輯）——新卡定位純顯示，此類需求留在舊整合後端或改用規則引擎 |

## 3. 遷移步驟

1. 在舊卡的編輯器（或 整合 → 設定 → 選項）裡抄下該 entry 的欄位值。
2. 依上表寫成新卡的 YAML（建議直接用新卡編輯器：加卡片 → 鉛筆圖示 → 填欄位 → 儀表板儲存）。
3. 兩張卡並排比對：液位數值、水質警戒狀態、開關狀態應一致。
4. 確認無誤後移除舊卡（舊整合 entry 可留可刪——新卡不依賴它）。

## 4. 行為差異（遷移前必讀）

- **舊卡的補水開關點擊行為相同**（直接 turn_on/turn_off，無確認框）；但舊卡後端的
  自動警報事件／服務動作（`event_*`／`action_*`）在新卡不存在——那屬於控制邏輯，
  請由 water-control 卡或規則引擎承接（這正是本卡抽離的原因）。
- 舊卡「無讀值」時顯示「—」；新卡同樣顯示「—」且健康狀態會誠實標為「無讀值」，
  不會偽裝正常。
- 新卡的引擎子卡是**唯讀**指紋比對（顯示規則引擎的命中記錄與 D5 狀態），
  不會也不能從卡片操作引擎。