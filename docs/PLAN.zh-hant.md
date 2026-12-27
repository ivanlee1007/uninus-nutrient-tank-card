# UNiNUS Nutrient Tank Card — 開發計畫

> 版本：v0.1.1（M0–M3、M5 ✅・M4 已自本案移除）｜日期：2026-12-27｜狀態：v0.1.1 已發布（released + .223 實機驗證）
> 來源：自 [uninus-nutrient-tank](https://github.com/ivanlee1007/uninus-nutrient-tank) 抽離前台 Lovelace 卡片；
> 後端控制邏輯交由 [uninus-greenhouse-rule-engine](https://github.com/ivanlee1007/uninus-greenhouse-rule-engine) 與
> [uninus-water-control](https://github.com/ivanlee1007/uninus-water-control) 處理。

---

## 1. 定位與邊界（最高原則）

**本卡是純顯示卡。** 它展示資訊，並提供「手動操作入口」；它**不決定任何事**。

| 職責 | 歸屬 |
|---|---|
| 液位／水質／健康度／引擎狀態的**顯示與動畫** | 本卡 |
| 開關的**手動切換**（使用者點擊 → 直接呼叫 `switch.turn_on/off`） | 本卡（僅此而已） |
| 補水遲滯、告警門檻判定、自動觸發、共用需求聚合 | **water-control／規則引擎**（本卡零邏輯） |
| 門檻值的「來源」 | water-control 的 number entity 或引擎門檻（本卡唯讀引用） |

邊界鐵律：

1. 卡片**永不**自行決定何時切換開關——只有使用者點擊才切換。
2. 卡片**永不**寫入後端設定（無 WebSocket 儲存、無 CAS、無整合依賴）。
3. 卡片對規則引擎**唯讀**：只掃描 `hass.states` 指紋比對，絕不呼叫引擎 WS 命令。
4. 誠實語意：無讀值＝「無讀值」，永不偽裝成正常；引擎記錄標為「命中記錄」，不冒充事實溯源。

## 2. 血緣與協作模式

- 舊卡（`uninus-nutrient-tank/dashboard.js`，v0.6.3）＝整合＋卡片單 repo；設定存 `entry.data`、經 WS CAS 儲存。
- 新卡＝**純前端 repo**（與 `uninus-greenhouse-rule-engine-card` 同形：esbuild 打包、`node --test`、hacs.json）。
- 協作模式比照 **rollup-causal-card ↔ rule-engine**：顯示卡唯讀、指紋比對引擎感測器、引擎缺席時優雅降級。
- 舊整合**保留並行**（其六個 binary sensor 與 alarm/recovery 事件仍被既有 automation 消費）；退役是獨立的遷移里程碑，與本卡無關。

## 3. 設定表（YAML schema）

```yaml
type: custom:uninus-nutrient-tank-card
tank:                          # 主卡資料（必要）
  name: 養液桶 (1-1)
  subtitle: 葉萵苣              # 選填（作物等）
  level_sensor: sensor.tank1_level   # 支援 m/cm/mm 自動換算為 m
  scale_max: 1.8               # 量程上限（m）
  refill_low: 0.4              # 補水帶下限（僅顯示用）
  refill_high: 1.6             # 補水帶上限（僅顯示用）
  level_alarm_low: 0.25        # 液位告警下限（僅顯示用）
  level_alarm_high: 1.7        # 液位告警上限（僅顯示用）
subcards:                      # 子卡清單（選填，用戶自創不定數量）
  - type: metric               # 水質指標卡
    metric: ph                 # ph | ec | do | temp
    sensor: sensor.tank1_ph
    label: pH                  # 選填，預設依 metric
    low_entity: number.tank1_ph_low    # 門檻實體（優先，單一資料來源）
    high_entity: number.tank1_ph_high
    low: 5.5                   # 字面備援（未綁實體或實體無讀值時使用）
    high: 6.5
    enabled: true              # 選填，預設 true；false＝不顯示警戒狀態
  - type: switch               # 開關卡（手動切換）
    entity: switch.tank1_refill
    label: 補水
  - type: switch
    entity: switch.alarm_zone1 # 共用告警開關：多張卡可綁同一實體
    label: 告警
  - type: health               # 桶健康狀態卡（自我計算，純顯示）
  - type: engine               # 規則引擎狀態卡（唯讀指紋比對）
    entry: 01MAF7BM...         # 選填；省略時全 instance 指紋比對
    group: grp_alarm_zone1    # 選填；聚焦某群組（引擎群組 id）
display:
  mode: standard               # standard | compact（v1 兩種；tide/echo 之後再評）
```

設計要點：

- **範圍來源**：`low_entity`/`high_entity` 綁定優先（與控制端同源——water-control 調門檻，顯示帶即時跟隨）；無綁定或實體無讀值時回落字面 `low`/`high`。
- **驗證在卡片端**（純函式 `model.js`，可離線測試）：entity id 格式、數值有限、subcard type 已知、未知欄位拒絕。錯誤以逐欄訊息顯示於編輯器，不阻斷渲染（壞子卡降級為「設定錯誤」面板）。
- 設定全部存在 Lovelace card config（`config-changed` 原生路徑）；**無後端**。

## 4. 子卡型規格

### 4.1 metric（水質指標卡）— 必要綁定 `sensor`
- 現值（大數值＋單位）、合理範圍帶、警戒流光、標記點呼吸光暈、變化閃光（迴圈至下次變化）、▲▼雙區方向指示（綠升・琥珀降，黏著到下次變化）。
- 狀態 pill：正常／過高／過低／無讀值／未綁定（移植舊卡 `evalDisplay` 語意）。
- 門檻來源：entity 優先、字面備援（見 §3）。
- 動畫堆疊 1:1 移植舊卡（rbar-band-flow 3.4s、rbar-mark-breath 2.6s、flash 4s 迴圈、valdir float 1.8s；reduced-motion 降級）。

### 4.2 switch（開關卡）— 必要綁定 `switch.*`
- 顯示實體狀態（on/off）＋名稱；點擊**直接** `callService("switch", turn_on/turn_off)`。
- 無確認對話框（與舊卡補水開關同語義——純手動、低風險、使用者明確點擊）。
- 切換中狀態顯示（呼叫往返期間 pill 標「切換中…」）。
- 共用告警開關：多張桶卡綁同一實體各別顯示／切換——狀態同源，天然同步。
- **零自動邏輯**：卡片不比較任何門檻、不定時切換、不響應其他實體狀態。

### 4.3 health（桶健康狀態卡）— 無綁定，自我計算
- 輸入：各綁定感測器可用性＋警戒狀態、液位讀值、開關活動、資料新鮮度。
- 輸出：健康等級 pill（良好／注意／警告／無讀值）＋逐項原因清單（哪項感測器 unavailable、哪個指標越帶、多久無更新）。
- 純顯示；分數公式在 `model.js`（可測試），文件化供用戶理解。

### 4.4 engine（規則引擎狀態卡）— 唯讀指紋比對
- 掃描 `hass.states` 找引擎感測器（指紋：result sensor 有 `rule_id`+`group_id`+`matched`+`conditions`+`actions`；group summary 有 `rules[]`+`enabled_count`；feed 有 `recent`+`record_count`；demand 有 `target`+`armed`+`gated`；fault binary sensor 有 `group_id`+`faults[]`）。
- 比對到本桶：action target ∈ 本桶綁定實體（補水/告警開關），或 condition entity ∈ 本桶綁定感測器。
- 顯示：命中狀態、最後觸發（**epoch float 須格式化**）、觸發次數、D5（actuation_enabled）、auto_master、共用需求 armed/gated、faults。
- 誠實標註：「命中記錄」非事實溯源；30s poll 非即時（顯示最後更新時間）；引擎感測器缺席→整卡隱藏或顯示「未偵測到規則引擎」。
- **絕不**呼叫引擎 WS、絕不武裝需求、絕不切換任何目標。

## 5. 版面

- **主卡全幅寬**：液位玻璃缸動畫（移植舊卡 `.vessel` 幾何：70×88px × scale(1.6)、rim 到 y=-6.5px、wrapper 152px、`transform-origin:0 -18px`）＋大數值＋▲▼＋與補水帶關係＋量程/帶/告警面板。
- **子卡半幅寬**：grid 兩欄為預設常態；僅卡片內容盒 ≤319px（卡片寬 ≤~349px）時單欄堆疊。container query 依卡片自身寬度自適應。（2026-12-27 修正：原 559px 內容盒斷點使 4 欄 sections 儀表板的 ~424px 卡片恆為單欄全寬，與「子卡半幅」聲明矛盾；見決策紀錄。）
- 深色模式跟隨 HA 主題（移植舊卡 palette tokens；淺／深雙色皆須視覺驗證）。
- reduced-motion：停止動畫、保留靜態箭頭／狀態。

## 6. 資料流

```
hass.states（綁定實體）──▶ model.evalMetric/evalLevel ──▶ 顯示＋動畫
hass.states（引擎感測器）──▶ model.fingerprintEngine ──▶ engine 子卡（唯讀）
使用者點擊開關子卡 ──▶ callService switch.turn_on/off ──▶ 狀態回流 states（單一寫入路徑）
編輯器（getConfigElement）──▶ config-changed ──▶ Lovelace 儲存（無後端）
```

## 7. 里程碑

| # | 內容 | 驗收 |
|---|---|---|
| **M0** | repo 骨架（esbuild/node --test/hacs/CI）、定位文件（本檔） | ✅ 完成（commit de2606f）：語法檢查、單元測試、建置全綠 |
| **M1** | 顯示核心移植：`model.js` 純邏輯（解析／評估／健康／引擎指紋）＋卡片渲染（玻璃缸＋metric 磚＋動畫）＋新版面（主卡全幅／子卡半幅） | ✅ 完成：41 項單元測試全綠；display harness 31/31（淺色 standard／深色 compact／窄屏單欄／告警狀態／壞設定降級／開關點擊＝唯一寫入路徑＋零 WS）；雙主題截圖視覺驗證通過 |
| **M2** | 子卡系統：編輯器（entity picker、子卡增刪排序、範圍綁定）＋switch/health/engine 子卡渲染 | ✅ 完成（commit 40a612d）：原生路徑（getConfigElement＋config-changed）、無 WS 呼叫、子卡增刪排序即時反映、echo guard、驗證橫幅；harness 46 項＋視覺驗證零缺陷 |
| **M3** | 引擎協作層：指紋比對＋engine 子卡＋誠實標註＋降級路徑 | ✅ 完成（commit 760795e＋實機驗證）：fixture 測試（比對、無引擎 fallback、epoch 格式化）全綠；.223 iframe 隔離實機驗證通過——真實引擎感測器指紋比對命中（群組/規則/需求三類列、D5 pill、誠實標註）、零服務呼叫、驗證橫幅實機攔下非法綁定、iframe 移除零殘留 |
| **M4** | （自本案移除）控制遷移包——補水/告警控制已由 water-control／引擎處理；水質告警觸發若需要，是獨立後端工作線 | — |
| **M5** | 發布：v0.1.0 release、HACS、README（繁中）、遷移指南（舊卡→新卡 YAML 對照）、測試實例部署驗證 | ✅ 完成（tag v0.1.0 @ 7937b95）：`gh release view` 確認繁中 notes；served bytes SHA-256＝本機建置（806a4f5b…）；雙主題截圖視覺驗證；繁中掃描閘 CLEAN；HACS validation（topics＋images）CI 綠 |

## 8. 測試策略

- **純邏輯**（`model.js`，無 HA import）：`node --test tests/`——解析（m/cm/mm、garbage→null）、評估（bands、relation、無讀值）、健康公式、引擎指紋比對、設定驗證。
- **語法閘**：`node --check` 每個 `src/*.js` 與 bundle（template-literal 內嚴禁 backtick——舊卡血淚教訓）。
- **顯示測試**：file:// harness（真實 custom element＋stubbed `hass.states`，含引擎感測器 fixture）→ 雙主題截圖＋視覺分析（DOM 檢查通過≠UI 成功——家族標準需求）。
- **幾何回歸**：移植舊卡高度比較測試概念（container query 斷點、子卡網格）。
- **實機**：測試實例（OAuth、iframe 隔離 harness）；正式實例唯讀、嚴禁部署。
- **線路靜默測試**：assert 卡片除 switch toggle 外不發任何服務呼叫／WS。

## 9. 家族慣例（沿用）

- commit 英文；release notes 繁中（OpenCC s2tw 掃描閘）；version 只在 package.json；git tag `vX.Y.Z`。
- `customCards` 註冊 type **不加前綴**（picker 自己加 `custom:`）。
- 公開 repo 無正式站 IP／token／實體名（文件以「測試實例」「正式實例」代稱）。
- 卡片無 Lit 依賴：vanilla HTMLElement＋shadow DOM＋targeted update（保留 CSS 動畫）。
- 所有動態值經 `esc()` 插入。

## 10. 決策紀錄

| 日期 | 決策 |
|---|---|
| 2026-12-27 | 定位：純顯示卡，零控制邏輯（控制歸 water-control／規則引擎）。 |
| 2026-12-27 | 開關子卡：保留——綁定已設定好的 `switch.*` 實體、點擊直接切換（手動入口，非控制邏輯）。共用告警開關＝多卡綁同一實體。 |
| 2026-12-27 | 設定存 Lovelace card config（無後端、無 WS）；範圍＝門檻實體優先＋字面備援。 |
| 2026-12-27 | 舊整合保留並行；退役為獨立遷移里程碑。 |
| 2026-12-27 | repo/tag：`uninus-nutrient-tank-card`；v1 顯示模式 standard＋compact。 |
| 2026-12-27 | 子卡網格斷點 559→319（內容盒，v0.1.3）：實機 4 欄 sections 儀表板卡片 ~424px 必須兩欄半幅（使用者要求）；單欄堆疊僅保留給 ≤~349px 極窄容器。 |
| 2026-12-27 | v0.1.4 高度預算（兩張 compact 卡同屏 ≤873px）：玻璃缸改自然尺寸（wrap 74×96、取消 scale）、頁首與各層間距收緊；副標留白＝不顯示（移除「水耕養液監測」預設，編輯器加提示）；移除門檻來源註腳 `rbar-src`（「門檻：字面／實體」）——使用者拍板直接拿掉，每顆有門檻瓷磚省 ~15px。 |
| 2026-12-27 | v0.1.5 健康子卡改版（使用者選定方案 A，mockup 確認）：等級（良好／注意／警告／無讀值）改名稱列右側 pill（與 metric 磚一致）、原因由逐條堆疊改單行 inline「·」相連——警告 state 瓷磚內容 125→~67px，且不再決定第二列網格高度（列高交回水溫磚）；實機警告卡 424→~404px。 |
| 2026-12-27 | v0.1.6 健康子卡原因文字自動縮放＋置中（使用者選定「17px＋A」＝內容驅動、安全邊距 4px、名稱列釘頂）：二分搜尋 10–20px（0.5 級距）取「塞得進同列兄弟磚高度−自身框架−4px」的最大字級，文字水平垂直置中、名稱列與鄰磚頂部對齊；短字放大至 20px 封頂、6 條全滿縮至 ~11.5px、連 10px 都塞不下才允許微增高度（告警永不截斷）。ResizeObserver 監聽 subgrid（欄寬、鄰磚趨勢箭頭增高）自動重算；量測前先隱藏自身文字，避免陳舊字級撐大列高污染預算。實機警告卡字級 11.5→17.5px、高度不變（404/399px）。 |
| 2026-12-27 | v0.1.7 數值區點擊→歷史圖表（使用者指示）：液位深度主數值與各 metric 數值列加 `data-mi`（綁定感測器 entity），點擊派發標準 `hass-more-info` 事件開啟 HA more-info 對話框（內建歷史圖表）——純導覽零寫入，與「開關＝唯一寫入路徑」鐵律相容；實體不存在時不觸發（gate）。開關磚數值列刻意不加（維持點擊切換）。幾何零變動（僅 cursor＋hover 虛線），873px 高度錨點全部沿用。 |

## 11. 未決事項

- 水質告警「觸發」（事件／通知）若要在引擎時代保留：獨立工作線（引擎規則 fire_event），與本卡無關——過渡期舊整合繼續發事件。
- compact 模式細部（舊卡 compact_tide／compact_echo 是否移植）：✅ 已評估（2026-12-27）——**不移植**。理由：兩者是舊卡固定 compact 網格幾何的裝飾變體（tide＝瓷磚底部淡色水位填充 `--tide`、echo＝前值留影 `.wake` 圓點，皆綁舊卡 `.mpanel[data-state]` 版面）；新卡版面是主卡全幅＋子卡回應式網格，metric 磚已帶完整動畫堆疊（流光／呼吸／閃光迴圈／▲▼方向），移植＝為沒有需求的美學變體重做幾何。若未來使用者指名要特定 compact 視覺，再依新版面重新設計。
- 多桶總覽卡（farm rollup）：獨立卡片類型，本案範圍外。