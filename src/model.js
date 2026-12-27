/**
 * UNiNUS Nutrient Tank Card — pure display model.
 *
 * No Home Assistant imports: every function here is unit-testable offline
 * (node --test tests/). The card element (card.js) renders from these
 * results; the control logic lives in other systems (water-control card /
 * greenhouse rule engine) and THIS CARD NEVER DECIDES ANYTHING — see
 * docs/PLAN.zh-hant.md §1. The only write path in the whole product is the
 * user's own click on a switch sub-card (card.js → switch.turn_on/off).
 *
 * Honest semantics (inherited from the shipped integration):
 *  - a missing/unparseable reading is null and NEVER counts as normal;
 *  - engine sensors are fingerprint-matched read-only; engine records are
 *    "hit records", never provenance facts;
 *  - ranges resolve entity-first with a literal fallback (single source of
 *    truth: the same number entity the control side uses).
 */

// Injected by scripts/build.mjs from package.json at build time; the
// typeof guard keeps `node --test` (which imports this module directly,
// without the bundler's define) working.
export const CARD_VERSION =
  typeof __CARD_VERSION__ !== "undefined" ? __CARD_VERSION__ : "0.0.0-dev";

export const METRICS = ["ph", "ec", "do", "temp"];
export const MNAME = { ph: "pH", ec: "EC", do: "DO", temp: "水溫" };
export const DP = { ph: 2, ec: 2, do: 2, temp: 1, level: 2 };
export const LEVEL_UNITS = { m: 1.0, cm: 0.01, mm: 0.001 };
export const SUBCARD_TYPES = ["metric", "switch", "health", "engine"];
export const DISPLAY_MODES = ["standard", "compact"];

const NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
const ENTITY_RE = /^[a-z0-9_]+\.[a-z0-9_]+$/;

// ---------------------------------------------------------------- formatting
export function fmt(v, dp) {
  return Number(v).toFixed(dp);
}

/** Epoch float (engine sensors use time.time() values, NOT ISO strings)
 *  → local "HH:MM:SS". Non-finite input yields "" (never a fake time). */
export function fmtEpoch(ts) {
  if (typeof ts !== "number" || !Number.isFinite(ts) || ts <= 0) return "";
  const d = new Date(ts * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

// ------------------------------------------------------------------ parsing
export function parseNumber(sample) {
  if (!sample) return null;
  const raw = sample.state;
  if (typeof raw !== "string" || !NUM_RE.test(raw.trim())) return null;
  const value = Number(raw.trim());
  return Number.isFinite(value) ? value : null;
}

/** Level sample → metres via a known length unit; unknown unit → null
 *  (never guessed, never treated as normal). */
export function parseLevel(sample) {
  const value = parseNumber(sample);
  if (value === null || !sample) return null;
  const unit = String(sample.unit || "").trim().toLowerCase();
  const factor = LEVEL_UNITS[unit];
  return factor === undefined ? null : value * factor;
}

export function stateSample(hass, entityId) {
  if (!entityId || !hass || !hass.states) return null;
  const state = hass.states[entityId];
  if (!state) return null;
  return {
    state: state.state,
    unit: state.attributes && state.attributes.unit_of_measurement,
  };
}

// --------------------------------------------------- geometry (shipped 1:1)
export function rbarGeom(lo, hi) {
  const span = hi - lo;
  const pad = span * 0.18;
  return { min: lo - pad, max: hi + pad, lo, hi };
}

export function rbarPos(geom, v) {
  return Math.max(0, Math.min(100, ((v - geom.min) / (geom.max - geom.min)) * 100));
}

// ------------------------------------------------- config normalisation
function isEntityId(v) {
  return typeof v === "string" && ENTITY_RE.test(v);
}

function cleanNumber(v) {
  if (typeof v === "boolean") return undefined;
  if (typeof v !== "number" || !Number.isFinite(v)) return undefined;
  return v;
}

function cleanText(v, maxlen) {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  if (!t || t.length > maxlen) return undefined;
  return t;
}

/**
 * Validate + normalise the Lovelace card config. Never throws: returns
 * {ok, errors, config} where errors maps a dotted path to a zh-Hant
 * message. The card renders valid parts and degrades bad sub-cards.
 */
export function normalizeConfig(raw) {
  const errors = {};
  const src = raw && typeof raw === "object" ? raw : {};

  const tankSrc = src.tank && typeof src.tank === "object" ? src.tank : {};
  const tank = {};
  const name = cleanText(tankSrc.name, 64);
  if (tankSrc.name !== undefined && !name) errors["tank.name"] = "名稱需為 1–64 字元文字";
  if (name) tank.name = name;
  const subtitle = cleanText(tankSrc.subtitle, 64);
  // v0.1.4: blank (omitted / empty / whitespace-only) is the valid
  // "hide the subtitle" state — only real content that fails to clean errors.
  const subtitleBlank =
    tankSrc.subtitle === undefined ||
    (typeof tankSrc.subtitle === "string" && tankSrc.subtitle.trim() === "");
  if (!subtitleBlank && !subtitle) {
    errors["tank.subtitle"] = "副標題需為 1–64 字元文字";
  }
  if (subtitle) tank.subtitle = subtitle;

  if (tankSrc.level_sensor !== undefined) {
    if (!isEntityId(tankSrc.level_sensor)) errors["tank.level_sensor"] = "需為 entity_id 格式（domain.name）";
    else tank.level_sensor = tankSrc.level_sensor;
  }
  const scale = cleanNumber(tankSrc.scale_max);
  if (tankSrc.scale_max !== undefined && scale === undefined) {
    errors["tank.scale_max"] = "需為有限數值";
  } else if (scale !== undefined) {
    if (scale <= 0) errors["tank.scale_max"] = "需為正數（量程上限）";
    else tank.scale_max = scale;
  }
  for (const key of ["refill_low", "refill_high", "level_alarm_low", "level_alarm_high"]) {
    const v = cleanNumber(tankSrc[key]);
    if (tankSrc[key] !== undefined && v === undefined) errors[`tank.${key}`] = "需為有限數值";
    else if (v !== undefined) {
      if (v < 0) errors[`tank.${key}`] = "需為非負數（公尺）";
      else tank[key] = v;
    }
  }
  // Cross-field: a refill band needs BOTH bounds and low < high.
  if (tank.refill_low !== undefined || tank.refill_high !== undefined) {
    if (tank.refill_low === undefined || tank.refill_high === undefined) {
      errors["tank.refill_low"] = "補水帶需同時設定下限與上限";
      errors["tank.refill_high"] = "補水帶需同時設定下限與上限";
    } else if (tank.refill_low >= tank.refill_high) {
      errors["tank.refill_high"] = "補水帶上限需高於下限";
    }
    if (tank.level_sensor === undefined && !errors["tank.level_sensor"]) {
      errors["tank.level_sensor"] = "設定補水帶需綁定液位感測器";
    }
  }

  const subcardsSrc = Array.isArray(src.subcards) ? src.subcards : [];
  const subcards = [];
  subcardsSrc.forEach((scRaw, i) => {
    const path = `subcards[${i}]`;
    if (!scRaw || typeof scRaw !== "object") {
      errors[path] = "子卡需為物件";
      return;
    }
    const type = scRaw.type;
    if (!SUBCARD_TYPES.includes(type)) {
      errors[`${path}.type`] = `未知子卡類型「${String(type)}」（可用：${SUBCARD_TYPES.join("、")}）`;
      return;
    }
    if (type === "metric") {
      const metric = typeof scRaw.metric === "string" ? scRaw.metric.trim().toLowerCase() : "";
      if (!METRICS.includes(metric)) {
        errors[`${path}.metric`] = "需為 ph、ec、do 或 temp";
        return;
      }
      if (!isEntityId(scRaw.sensor)) {
        errors[`${path}.sensor`] = "需為 entity_id 格式（domain.name）";
        return;
      }
      const sc = { type, metric, sensor: scRaw.sensor };
      const label = cleanText(scRaw.label, 24);
      if (scRaw.label !== undefined && scRaw.label !== "" && !label) errors[`${path}.label`] = "標籤需為 1–24 字元";
      if (label) sc.label = label;
      if (scRaw.enabled !== undefined) {
        if (typeof scRaw.enabled !== "boolean") errors[`${path}.enabled`] = "需為 true 或 false";
        else sc.enabled = scRaw.enabled;
      }
      for (const key of ["low", "high"]) {
        const v = cleanNumber(scRaw[key]);
        if (scRaw[key] !== undefined && v === undefined) errors[`${path}.${key}`] = "需為有限數值";
        else if (v !== undefined) sc[key] = v;
      }
      for (const key of ["low_entity", "high_entity"]) {
        if (scRaw[key] !== undefined) {
          if (!isEntityId(scRaw[key])) errors[`${path}.${key}`] = "需為 entity_id 格式";
          else sc[key] = scRaw[key];
        }
      }
      if (sc.low !== undefined && sc.high !== undefined && sc.low >= sc.high) {
        errors[`${path}.high`] = "字面上限需高於下限";
      }
      subcards.push(sc);
    } else if (type === "switch") {
      if (typeof scRaw.entity !== "string" || !scRaw.entity.startsWith("switch.") || !isEntityId(scRaw.entity)) {
        errors[`${path}.entity`] = "需為 switch.* 的 entity_id";
        return;
      }
      const sc = { type, entity: scRaw.entity };
      const label = cleanText(scRaw.label, 24);
      if (scRaw.label !== undefined && scRaw.label !== "" && !label) errors[`${path}.label`] = "標籤需為 1–24 字元";
      if (label) sc.label = label;
      subcards.push(sc);
    } else if (type === "health") {
      subcards.push({ type });
    } else if (type === "engine") {
      const sc = { type };
      if (scRaw.group !== undefined) {
        const g = cleanText(scRaw.group, 64);
        if (!g) errors[`${path}.group`] = "群組 id 需為 1–64 字元";
        else sc.group = g;
      }
      subcards.push(sc);
    }
  });

  const displaySrc = src.display && typeof src.display === "object" ? src.display : {};
  let mode = typeof displaySrc.mode === "string" ? displaySrc.mode : "standard";
  if (!DISPLAY_MODES.includes(mode)) {
    errors["display.mode"] = `未知顯示模式「${mode}」，改用 standard`;
    mode = "standard";
  }

  return { ok: Object.keys(errors).length === 0, errors, config: { tank, subcards, display: { mode } } };
}

/** Every entity this card is bound to (match key for the engine layer). */
export function boundEntities(config) {
  const ids = new Set();
  const t = config.tank || {};
  if (t.level_sensor) ids.add(t.level_sensor);
  for (const sc of config.subcards || []) {
    if (sc.sensor) ids.add(sc.sensor);
    if (sc.low_entity) ids.add(sc.low_entity);
    if (sc.high_entity) ids.add(sc.high_entity);
    if (sc.entity) ids.add(sc.entity);
  }
  return [...ids];
}

// --------------------------------------------------------------- evaluation
/** Range resolution: bound entity FIRST (single source of truth with the
 *  control side), literal fallback, null when neither yields a reading. */
export function resolveBound(hass, entityId, literal) {
  if (entityId) {
    const v = parseNumber(stateSample(hass, entityId));
    if (v !== null) return { value: v, src: "entity" };
  }
  if (typeof literal === "number" && Number.isFinite(literal)) return { value: literal, src: "literal" };
  return { value: null, src: null };
}

/** Evaluate one metric sub-card → display state + band geometry inputs. */
export function evalMetric(sc, hass) {
  const sample = stateSample(hass, sc.sensor);
  const value = parseNumber(sample);
  const unit = sample && sample.unit ? String(sample.unit) : "";
  const low = resolveBound(hass, sc.low_entity, sc.low);
  const high = resolveBound(hass, sc.high_entity, sc.high);
  const enabled = sc.enabled !== false;
  let state = "unbound";
  if (sc.sensor) {
    if (value === null) state = "unavailable";
    else if (!enabled) state = "ok"; // value still shows; band judgement off
    else if (low.value !== null && value < low.value) state = "low";
    else if (high.value !== null && value > high.value) state = "high";
    else state = "ok";
  }
  const alarm = enabled && (state === "low" || state === "high");
  return {
    value, unit,
    low: low.value, high: high.value,
    lowSrc: low.src, highSrc: high.src,
    state, alarm, enabled,
  };
}

/** Evaluate the tank level (main card). */
export function evalTank(tank, hass) {
  const sample = stateSample(hass, tank.level_sensor);
  const level = tank.level_sensor ? parseLevel(sample) : null;
  let levelLow = false;
  let levelHigh = false;
  if (tank.level_sensor && level !== null) {
    if (tank.level_alarm_low != null && level < tank.level_alarm_low) levelLow = true;
    if (tank.level_alarm_high != null && level > tank.level_alarm_high) levelHigh = true;
  }
  const bandLow = tank.refill_low != null ? tank.refill_low : null;
  const bandHigh = tank.refill_high != null ? tank.refill_high : null;
  let relation = "unknown";
  if (level === null) relation = "unknown";
  else if (bandLow == null || bandHigh == null) relation = "no_band";
  else if (level < bandLow) relation = "below_band";
  else if (level > bandHigh) relation = "above_band";
  else relation = "in_band";
  return { level, levelLow, levelHigh, relation, bandLow, bandHigh, unit: sample && sample.unit ? String(sample.unit) : "" };
}

export function relationText(relation) {
  switch (relation) {
    case "below_band": return { text: "↓ 低於補水門檻", tone: "alarm" };
    case "above_band": return { text: "↑ 高於補水門檻", tone: "limit" };
    case "in_band": return { text: "水位在補水門檻內", tone: "" };
    case "no_band": return { text: "補水帶未設定", tone: "" };
    default: return { text: "液位讀值無法解析", tone: "" };
  }
}

/** Evaluate one switch sub-card (read-only state; the TOGGLE lives in card.js
 *  and only ever runs on the user's own click). */
export function evalSwitch(sc, hass) {
  const st = sc.entity && hass && hass.states ? hass.states[sc.entity] : null;
  if (!st) return { exists: false, on: false, state: "unavailable", label: sc.label || sc.entity };
  const label = sc.label || (st.attributes && st.attributes.friendly_name) || sc.entity;
  if (st.state === "on") return { exists: true, on: true, state: "on", label };
  if (st.state === "off") return { exists: true, on: false, state: "off", label };
  return { exists: true, on: false, state: st.state, label };
}

/**
 * Tank health — self-computed, display-only. Levels:
 *   good     every bound source reads and stays inside its bands
 *   caution  at least one bound source has no reading (but not all)
 *   warning  any alarm is active (metric band or level alarm)
 *   noread   nothing is bound, or every bound source lacks a reading
 * Reasons are human-readable zh-Hant lines (newest signal first: alarms,
 * then missing readings).
 */
export function evalHealth(tank, subcards, metricEvs, hass) {
  const reasons = [];
  const sources = [];
  if (tank.level_sensor) sources.push({ key: "level", bound: true });
  (subcards || []).forEach((sc, i) => {
    if (sc.type === "metric") sources.push({ key: sc.metric, bound: Boolean(sc.sensor), idx: i });
  });
  const boundSources = sources.filter((s) => s.bound);
  if (!boundSources.length) {
    return { level: "noread", reasons: ["尚未綁定任何感測器"] };
  }
  let missing = 0;
  let alarms = 0;
  const tEv = evalTank(tank, hass);
  if (tank.level_sensor) {
    if (tEv.level === null) { missing += 1; reasons.push("液位感測器無讀值"); }
    if (tEv.levelLow) { alarms += 1; reasons.push("液位過低"); }
    if (tEv.levelHigh) { alarms += 1; reasons.push("液位過高"); }
  }
  for (const s of boundSources) {
    if (s.key === "level") continue;
    const ev = metricEvs[s.idx];
    if (!ev) continue;
    const name = MNAME[s.key] || s.key;
    if (ev.value === null) { missing += 1; reasons.push(`${name} 無讀值`); }
    if (ev.alarm) {
      alarms += 1;
      reasons.push(ev.state === "low" ? `${name} 低於警戒` : `${name} 高於警戒`);
    }
  }
  if (alarms > 0) return { level: "warning", reasons };
  if (missing === boundSources.length) return { level: "noread", reasons };
  if (missing > 0) return { level: "caution", reasons };
  return { level: "good", reasons: ["所有綁定感測器讀值正常"] };
}

/** Header anomaly pills — port of the shipped card's logic, generalised:
 *  level alarms → switches that are ON → metric alarms (max 2, then +N) →
 *  "所有警戒正常" when nothing is active. */
export function anomalyPills(tankEv, metricEvs, switchEvs, tank, subcards) {
  const pills = [];
  if (tankEv.levelLow) pills.push({ cls: "high", text: "液位過低告警" });
  if (tankEv.levelHigh) pills.push({ cls: "high", text: "液位過高告警" });
  (subcards || []).forEach((sc, i) => {
    if (sc.type !== "switch") return;
    const ev = switchEvs[i];
    if (ev && ev.on) pills.push({ cls: "run", text: `${ev.label} 開啟中` });
  });
  const active = [];
  (subcards || []).forEach((sc, i) => {
    if (sc.type !== "metric") return;
    const ev = metricEvs[i];
    if (ev && ev.alarm) active.push({ sc, ev });
  });
  for (const item of active.slice(0, 2)) {
    const name = item.sc.label || MNAME[item.sc.metric] || item.sc.metric;
    const isBelow = item.ev.state === "low";
    pills.push({ cls: isBelow ? "lowv" : "high", text: `${name} ${isBelow ? "低於" : "高於"}警戒` });
  }
  if (active.length > 2) pills.push({ cls: "", text: `+${active.length - 2}` });
  if (!pills.length) pills.push({ cls: "good", text: "所有警戒正常" });
  return pills;
}

// ------------------------------------------------------- engine (read-only)
/**
 * Fingerprint-scan hass.states for rule-engine sensors. Attribute shapes per
 * the engine's sensor.py (verified against production): a rule result carries
 * rule_id+group_id+conditions[]+actions[]; a group summary carries group_id+
 * rules[]+enabled_count; the feed carries recent[]+record_count; a demand
 * carries target+armed+members[]; a fault binary sensor carries group_id+
 * faults[]. Entity ids are NEVER guessed (instances transliterate CJK names
 * to pinyin) — shapes only.
 */
export function scanEngine(hass) {
  const out = { results: [], summaries: [], feeds: [], demands: [], faults: [] };
  if (!hass || !hass.states) return out;
  for (const [id, st] of Object.entries(hass.states)) {
    const a = (st && st.attributes) || {};
    const state = st ? st.state : "";
    if (a.rule_id && a.group_id && Array.isArray(a.conditions) && Array.isArray(a.actions)) {
      out.results.push({ entity_id: id, state, attrs: a });
    } else if (id.startsWith("binary_sensor.") && Array.isArray(a.faults) && a.group_id) {
      out.faults.push({ entity_id: id, state, attrs: a });
    } else if (a.group_id && Array.isArray(a.rules) && a.enabled_count != null) {
      out.summaries.push({ entity_id: id, state, attrs: a });
    } else if (Array.isArray(a.recent) && a.record_count != null) {
      out.feeds.push({ entity_id: id, state, attrs: a });
    } else if (a.target && "armed" in a && Array.isArray(a.members)) {
      out.demands.push({ entity_id: id, state, attrs: a });
    }
  }
  return out;
}

/** Collect every entity-id-shaped string inside an object (shape-robust:
 *  condition leaves, action targets, serialized rules, member lists). */
function entitiesIn(obj, acc = new Set()) {
  if (typeof obj === "string") {
    if (ENTITY_RE.test(obj)) acc.add(obj);
  } else if (Array.isArray(obj)) {
    for (const x of obj) entitiesIn(x, acc);
  } else if (obj && typeof obj === "object") {
    for (const v of Object.values(obj)) entitiesIn(v, acc);
  }
  return acc;
}

/**
 * Match engine sensors to THIS tank: any engine row whose attrs reference a
 * bound entity (level/metric sensors, range entities, switches). Group-scoped
 * rows (faults, demands) follow their group once any of its rules matched.
 * Optional `group` narrows everything to one group_id. Pure: returns matched
 * buckets + the display rows the engine sub-card renders.
 */
export function matchEngineToTank(engine, entityIds, opts = {}) {
  const ids = new Set(entityIds || []);
  const groupFilter = opts.group || null;
  const matched = { results: [], summaries: [], demands: [], faults: [], feeds: [] };
  const touchedGroups = new Set();

  const inGroup = (gid) => !groupFilter || gid === groupFilter;

  for (const r of engine.results || []) {
    if (!inGroup(r.attrs.group_id)) continue;
    const refs = entitiesIn(r.attrs);
    if ([...refs].some((e) => ids.has(e))) {
      matched.results.push(r);
      touchedGroups.add(r.attrs.group_id);
    }
  }
  for (const s of engine.summaries || []) {
    if (!inGroup(s.attrs.group_id)) continue;
    const refs = entitiesIn(s.attrs);
    if (touchedGroups.has(s.attrs.group_id) || [...refs].some((e) => ids.has(e))) {
      matched.summaries.push(s);
      touchedGroups.add(s.attrs.group_id);
    }
  }
  for (const d of engine.demands || []) {
    if (!inGroup(d.attrs.group_id)) continue;
    if (ids.has(d.attrs.target) || touchedGroups.has(d.attrs.group_id)) matched.demands.push(d);
  }
  for (const f of engine.faults || []) {
    if (!inGroup(f.attrs.group_id)) continue;
    if (touchedGroups.has(f.attrs.group_id)) matched.faults.push(f);
  }
  for (const f of engine.feeds || []) {
    const recs = (f.attrs.recent || []).filter((rec) => {
      const refs = entitiesIn((rec && rec.actions) || []);
      return [...refs].some((e) => ids.has(e));
    });
    if (recs.length) matched.feeds.push({ ...f, matchedRecent: recs });
  }

  // Display rows (newest-first where a timestamp exists).
  const rows = [];
  for (const s of matched.summaries) {
    rows.push({
      kind: "group",
      name: s.attrs.name || s.attrs.group_id,
      state: s.state,
      autoMaster: s.attrs.auto_master,
      locked: Boolean(s.attrs.locked),
      entityId: s.entity_id,
    });
  }
  for (const r of matched.results) {
    rows.push({
      kind: "rule",
      name: (r.attrs.rule && r.attrs.rule.name) || r.attrs.rule_id,
      groupName: r.attrs.group || "",
      matched: r.attrs.matched,
      lastFired: r.attrs.last_fired,
      firedCount: r.attrs.fired_count || 0,
      state: r.state,
      entityId: r.entity_id,
    });
  }
  for (const d of matched.demands) {
    rows.push({
      kind: "demand",
      name: d.attrs.target,
      group: d.attrs.group || d.attrs.group_id,
      armed: Boolean(d.attrs.armed),
      gated: Boolean(d.attrs.gated),
      state: d.state,
      entityId: d.entity_id,
    });
  }
  for (const f of matched.faults) {
    for (const fault of f.attrs.faults || []) {
      rows.push({ kind: "fault", name: f.attrs.group_id, text: String(fault), entityId: f.entity_id });
    }
  }
  const actuationEnabled =
    (matched.results[0] && matched.results[0].attrs.actuation_enabled) ??
    (matched.summaries[0] && matched.summaries[0].attrs.actuation_enabled) ??
    (matched.feeds[0] && matched.feeds[0].attrs.actuation_enabled) ?? null;

  return { matched, rows, actuationEnabled, touchedGroups: [...touchedGroups] };
}

// ------------------------------------------------------------- top level
/** Evaluate everything the card renders, in one pure call. */
export function evalCard(config, hass) {
  const norm = normalizeConfig(config);
  const { tank, subcards, display } = norm.config;
  const tankEv = evalTank(tank, hass);
  const metricEvs = {};
  const switchEvs = {};
  for (let i = 0; i < subcards.length; i += 1) {
    const sc = subcards[i];
    if (sc.type === "metric") metricEvs[i] = evalMetric(sc, hass);
    else if (sc.type === "switch") switchEvs[i] = evalSwitch(sc, hass);
  }
  let health = null;
  for (let i = 0; i < subcards.length; i += 1) {
    if (subcards[i].type === "health") health = evalHealth(tank, subcards, metricEvs, hass);
  }
  const pills = anomalyPills(tankEv, metricEvs, switchEvs, tank, subcards);
  return { ok: norm.ok, errors: norm.errors, config: norm.config, tank: tankEv, metrics: metricEvs, switches: switchEvs, health, pills, display };
}