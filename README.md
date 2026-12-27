# UNiNUS 養液桶卡片（Nutrient Tank Card）

![預覽](assets/preview.png)

Home Assistant Lovelace 卡片——養液桶**純顯示**：液位動畫、水質指標（pH／EC／DO／水溫）、
手動開關切換、桶健康狀態、規則引擎狀態。

> **本卡不含任何控制邏輯。** 補水／告警的「決策」由
> [uninus-water-control](https://github.com/ivanlee1007/uninus-water-control) 與
> [uninus-greenhouse-rule-engine](https://github.com/ivanlee1007/uninus-greenhouse-rule-engine)
> 承擔。開關子卡綁定既有的 `switch.*` 實體、點擊直接切換——卡片只是「手」，
> 永遠不是「何時按」的決策者。無後端、無 WebSocket、零執行時依賴（esbuild 打包）。

- 元素：`uninus-nutrient-tank-card`（picker 型別：`custom:uninus-nutrient-tank-card`）
- 點擊互動：液位／水質**數值區**點擊＝開啟該感測器的 HA 歷史圖表（more-info 對話框，v0.1.7起）——純導覽、零寫入；開關子卡點擊切換仍是本卡唯一寫入路徑
- 純卡片、無配套整合；所有設定存在 Lovelace YAML
- 血緣：自 [uninus-nutrient-tank](https://github.com/ivanlee1007/uninus-nutrient-tank)
  抽離卡片層（舊整合 repo 不動、純新增）；動畫堆疊與視覺語言 1:1 承接
- 開發計畫與里程碑：[docs/PLAN.zh-hant.md](docs/PLAN.zh-hant.md)
- 舊卡遷移：[docs/MIGRATION.zh-hant.md](docs/MIGRATION.zh-hant.md)

## 階段狀態

| 階段 | 內容 | 狀態 |
|---|---|---|
| M0 | repo 骨架＋定位文件 | ✅ |
| M1 | 顯示核心（玻璃缸動畫、metric 磚、主卡全幅＋子卡網格） | ✅ 41 單元測試＋31 瀏覽器檢查全綠 |
| M2 | 視覺編輯器（原生 config-changed 路徑、子卡增刪排序） | ✅ harness 46 項全綠 |
| M3 | 引擎協作層（唯讀指紋比對、誠實標註、降級路徑） | ✅ fixture＋.223 實機 iframe 驗證通過 |
| M5 | v0.1.0 發布、HACS、遷移指南 | ✅ |

## 安裝

**HACS**（自訂存放庫）：

1. HACS → 右上方 ⋮ → 自訂存放庫
2. 名稱：`UNiNUS Nutrient Tank Card`；位址：`https://github.com/ivanlee1007/uninus-nutrient-tank-card`；類別：Lovelace
3. 搜尋「UNiNUS Nutrient Tank」安裝，然後重新載入瀏覽器面板

**手動**：把 `uninus-nutrient-tank-card.js` 放進 `/config/www/community/uninus-nutrient-tank-card/`，
在 Lovelace 資源加入 `/community/uninus-nutrient-tank-card/uninus-nutrient-tank-card.js`（類型：Module）。

## 設定（YAML）

```yaml
type: custom:uninus-nutrient-tank-card
tank:
  name: 養液桶 (1-1)          # 必填
  subtitle: 葉萵苣            # 選填；留白＝不顯示副標（v0.1.4起）
  level_sensor: sensor.t1_level   # 液位（m／cm／mm 皆可）
  scale_max: 1.8              # 量程上限（m）
  refill_low: 0.4             # 補水帶下限（m）
  refill_high: 1.6            # 補水帶上限（m）
  level_alarm_low: 0.25       # 液位告警下限（選填）
  level_alarm_high: 1.7       # 液位告警上限（選填）
subcards:
  - type: metric              # 水質指標磚（ph／ec／do／temp）
    metric: ph
    sensor: sensor.t1_ph
    low_entity: number.t1_ph_low    # 門檻實體優先（與控制側單一資料來源）
    high_entity: number.t1_ph_high
    low: 5.5                     # 字面值備援（無實體時使用）
    high: 6.5
    enabled: true
  - type: metric
    metric: ec
    sensor: sensor.t1_ec
    low: 0.8
    high: 1.6
  - type: switch              # 手動開關（點擊＝本卡唯一寫入路徑）
    entity: switch.t1_refill
    label: 補水
  - type: health              # 桶健康狀態（自我計算，無欄位）
  - type: engine              # 規則引擎狀態（唯讀指紋比對）
    group: ""                 # 選填：只顯示指定引擎群組
display:
  mode: standard              # standard｜compact
```

編輯器（卡片鉛筆圖示）提供相同的欄位與子卡管理；設定一律經 Lovelace「儲存」寫回 YAML。

## 語意鐵律

- 無讀值＝「無讀值」，永不偽裝正常；健康狀態區分 良好／注意／警告／無讀值。
- 引擎子卡顯示的是「命中記錄」，不是事實溯源；無引擎時誠實降級為「無引擎」。
- 範圍（門檻）來源：綁定實體優先、字面值備援——與控制側共用單一資料來源。
- 設定無效時卡片降級渲染有效部分，並顯示與編輯器相同的錯誤提示，永不空白。

## 授權

Apache License 2.0 — 詳見 [LICENSE](LICENSE)。