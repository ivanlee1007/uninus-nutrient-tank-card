import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CARD_VERSION, METRICS, MNAME, DP, SUBCARD_TYPES,
  fmt, fmtEpoch, parseNumber, parseLevel, stateSample,
  rbarGeom, rbarPos,
  normalizeConfig, boundEntities,
  resolveBound, evalMetric, evalTank, evalSwitch, relationText,
  evalHealth, anomalyPills,
  scanEngine, matchEngineToTank, evalCard,
} from "../src/model.js";

// ------------------------------------------------------------------ fixtures
const st = (state, unit, extraAttrs) => ({
  state: String(state),
  attributes: { unit_of_measurement: unit ?? "", ...(extraAttrs || {}) },
});
const hassOf = (states) => ({ states });

const engineResultAttrs = (over) => ({
  rule_id: "r1", group_id: "g1", group: "補水",
  matched: true,
  conditions: [{ kind: "compare", entity: "sensor.t1_ph", op: "lt", resolved: 5.5, current: 5.2, matched: true }],
  actions: [{ kind: "fire_event", target: "", event_type: "uninus_nutrient_alarm" }],
  last_fired: 1703680000.5, fired_count: 3,
  actuation_enabled: true,
  rule: { id: "r1", name: "pH 過低告警" },
  ...(over || {}),
});
const engineSummaryAttrs = (over) => ({
  group_id: "g1", name: "補水", enabled_count: 2, matched: 1,
  rules: [{ id: "r1", name: "pH 過低告警", matched: true }],
  auto_master: true, locked: false, actuation_enabled: true,
  ...(over || {}),
});
const engineDemandAttrs = (over) => ({
  target: "switch.alarm_zone1", group_id: "g1", group: "共用告警",
  members: ["switch.alarm_zone1"], armed: true, gated: false,
  actuation_enabled: true, ...(over || {}),
});

const fullConfig = () => ({
  type: "custom:uninus-nutrient-tank-card",
  tank: {
    name: "養液桶 (1-1)", subtitle: "葉萵苣",
    level_sensor: "sensor.t1_level", scale_max: 1.8,
    refill_low: 0.4, refill_high: 1.6,
    level_alarm_low: 0.25, level_alarm_high: 1.7,
  },
  subcards: [
    { type: "metric", metric: "ph", sensor: "sensor.t1_ph", low_entity: "number.t1_ph_low", high_entity: "number.t1_ph_high", low: 5.5, high: 6.5 },
    { type: "metric", metric: "ec", sensor: "sensor.t1_ec", low: 0.8, high: 1.6 },
    { type: "switch", entity: "switch.t1_refill", label: "補水" },
    { type: "switch", entity: "switch.alarm_zone1", label: "告警" },
    { type: "health" },
    { type: "engine" },
  ],
  display: { mode: "standard" },
});

// ------------------------------------------------------------------ constants
test("constants are frozen in shape", () => {
  // Under `node --test` there is no bundler `define`, so the build-time
  // injection guard must yield the dev sentinel (the built bundle carries
  // the real package.json version — verified separately via the banner).
  assert.equal(CARD_VERSION, "0.0.0-dev");
  assert.deepEqual(METRICS, ["ph", "ec", "do", "temp"]);
  assert.equal(MNAME.temp, "水溫");
  assert.equal(DP.level, 2);
  assert.deepEqual(SUBCARD_TYPES, ["metric", "switch", "health", "engine"]);
});

test("card stub config carries no type key (picker write-side contract)", async () => {
  // Family rule (rule-engine-card v0.3.2): the Lovelace picker seeds
  // {type: 'custom:<tag>'} and spreads getStubConfig() over it — a `type`
  // in the stub can overwrite the correct prefixed type and disable Save.
  // card.js extends HTMLElement (browser-only), so stub it for the import.
  globalThis.HTMLElement = globalThis.HTMLElement || class {};
  const { NutrientTankCard } = await import("../src/card.js");
  const stub = NutrientTankCard.getStubConfig();
  assert.equal(typeof stub, "object");
  assert.ok(!("type" in stub), `stub must not carry a type key, got ${JSON.stringify(stub)}`);
});

// ------------------------------------------------------------------ formatting
test("fmt fixes decimals", () => {
  assert.equal(fmt(1.2345, 2), "1.23");
  assert.equal(fmt(2, 1), "2.0");
});

test("fmtEpoch formats epoch floats, rejects junk", () => {
  const s = fmtEpoch(1703680000.5);
  assert.match(s, /^\d{2}:\d{2}:\d{2}$/);
  assert.equal(fmtEpoch(null), "");
  assert.equal(fmtEpoch(undefined), "");
  assert.equal(fmtEpoch("2024-01-01"), ""); // ISO strings are NOT accepted
  assert.equal(fmtEpoch(NaN), "");
  assert.equal(fmtEpoch(-5), "");
});

// -------------------------------------------------------------------- parsing
test("parseNumber accepts finite numerics only", () => {
  assert.equal(parseNumber(st("6.20")), 6.2);
  assert.equal(parseNumber(st(" -0.5 ")), -0.5);
  assert.equal(parseNumber(st("1e3")), 1000);
  assert.equal(parseNumber(st("unavailable")), null);
  assert.equal(parseNumber(st("unknown")), null);
  assert.equal(parseNumber(st("")), null);
  assert.equal(parseNumber(st("12px")), null);
  assert.equal(parseNumber(null), null);
  assert.equal(parseNumber({ state: 5 }), null); // non-string state
});

test("parseLevel converts m/cm/mm and rejects unknown units", () => {
  // parseLevel consumes a SAMPLE ({state, unit}) as produced by stateSample().
  const smp = (state, unit) => ({ state: String(state), unit: unit ?? "" });
  assert.equal(parseLevel(smp("1.5", "m")), 1.5);
  assert.equal(parseLevel(smp("150", "cm")), 1.5);
  assert.equal(parseLevel(smp("1500", "mm")), 1.5);
  assert.equal(parseLevel(smp("150", "CM")), 1.5); // case-insensitive
  assert.equal(parseLevel(smp("1.5", "L")), null); // unknown unit → null, never guessed
  assert.equal(parseLevel(smp("1.5", "")), null);
  assert.equal(parseLevel(smp("abc", "m")), null);
  // end-to-end through stateSample (the real call path)
  const hass = hassOf({ "sensor.l": st("150", "cm") });
  assert.equal(parseLevel(stateSample(hass, "sensor.l")), 1.5);
});

test("stateSample reads state + unit, tolerates missing hass", () => {
  const hass = hassOf({ "sensor.x": st("1.2", "m") });
  assert.deepEqual(stateSample(hass, "sensor.x"), { state: "1.2", unit: "m" });
  assert.equal(stateSample(hass, "sensor.missing"), null);
  assert.equal(stateSample(null, "sensor.x"), null);
  assert.equal(stateSample(hass, ""), null);
});

// ------------------------------------------------------------------- geometry
test("rbarGeom pads the band by 18%", () => {
  const g = rbarGeom(5.5, 6.5);
  assert.equal(g.lo, 5.5);
  assert.equal(g.hi, 6.5);
  assert.ok(Math.abs(g.min - (5.5 - 0.18)) < 1e-9);
  assert.ok(Math.abs(g.max - (6.5 + 0.18)) < 1e-9);
});

test("rbarPos clamps to 0..100", () => {
  const g = rbarGeom(0, 10);
  assert.ok(Math.abs(rbarPos(g, 5) - 50) < 1e-9); // float-exact padding makes 50 inexact
  assert.equal(rbarPos(g, -100), 0);
  assert.equal(rbarPos(g, 1000), 100);
});

// --------------------------------------------------------- normalizeConfig
test("normalizeConfig accepts the full schema and preserves subcard order", () => {
  const { ok, errors, config } = normalizeConfig(fullConfig());
  assert.ok(ok, JSON.stringify(errors));
  assert.deepEqual(errors, {});
  assert.equal(config.tank.name, "養液桶 (1-1)");
  assert.equal(config.tank.scale_max, 1.8);
  assert.equal(config.subcards.length, 6);
  assert.deepEqual(config.subcards.map((s) => s.type),
    ["metric", "metric", "switch", "switch", "health", "engine"]);
  assert.equal(config.subcards[0].low_entity, "number.t1_ph_low");
  assert.equal(config.display.mode, "standard");
});

test("normalizeConfig tolerates a missing tank/subcards (minimal card)", () => {
  const { ok, config } = normalizeConfig({ type: "custom:uninus-nutrient-tank-card" });
  assert.ok(ok);
  assert.deepEqual(config.subcards, []);
  assert.equal(config.display.mode, "standard");
});

test("subtitle: blank/omitted/whitespace → hidden, never an error (v0.1.4)", () => {
  const base = { type: "custom:uninus-nutrient-tank-card", tank: { name: "T", level_sensor: "sensor.l", scale_max: 2 } };
  for (const sub of [undefined, "", "   ", "\t\n"]) {
    const cfg = { ...base, tank: { ...base.tank, ...(sub === undefined ? {} : { subtitle: sub }) } };
    const { ok, errors, config } = normalizeConfig(cfg);
    assert.ok(ok, `subtitle ${JSON.stringify(sub)} should be ok: ${JSON.stringify(errors)}`);
    assert.equal(config.tank.subtitle, undefined, `subtitle ${JSON.stringify(sub)} should be dropped`);
  }
  const withSub = normalizeConfig({ ...base, tank: { ...base.tank, subtitle: " 葉萵苣 " } });
  assert.equal(withSub.config.tank.subtitle, "葉萵苣");
  const bad = normalizeConfig({ ...base, tank: { ...base.tank, subtitle: 42 } });
  assert.ok(!bad.ok && bad.errors["tank.subtitle"], "non-string subtitle should error");
});

test("normalizeConfig rejects bad entity ids and numbers", () => {
  const { ok, errors } = normalizeConfig({
    tank: { name: "T", level_sensor: "not-an-entity", scale_max: -1 },
  });
  assert.ok(!ok);
  assert.ok(errors["tank.level_sensor"]);
  assert.ok(errors["tank.scale_max"]);
});

test("normalizeConfig enforces the refill band cross-field rules", () => {
  const onlyLow = normalizeConfig({ tank: { name: "T", level_sensor: "sensor.l", refill_low: 0.4 } });
  assert.ok(onlyLow.errors["tank.refill_low"]);
  assert.ok(onlyLow.errors["tank.refill_high"]);

  const reversed = normalizeConfig({ tank: { name: "T", level_sensor: "sensor.l", refill_low: 1.6, refill_high: 0.4 } });
  assert.ok(reversed.errors["tank.refill_high"]);

  const noLevel = normalizeConfig({ tank: { name: "T", refill_low: 0.4, refill_high: 1.6 } });
  assert.ok(noLevel.errors["tank.level_sensor"]);

  const good = normalizeConfig({ tank: { name: "T", level_sensor: "sensor.l", refill_low: 0.4, refill_high: 1.6 } });
  assert.ok(good.ok);
});

test("normalizeConfig validates every subcard type", () => {
  const { errors } = normalizeConfig({
    tank: { name: "T" },
    subcards: [
      { type: "metric", metric: "orp", sensor: "sensor.x" },        // bad metric
      { type: "metric", metric: "ph", sensor: "nope" },             // bad sensor
      { type: "metric", metric: "ph", sensor: "sensor.x", low: 7, high: 5 }, // reversed literals
      { type: "switch", entity: "sensor.notaswitch" },              // wrong domain
      { type: "wizard" },                                           // unknown type
      "not-an-object",                                              // junk
      { type: "switch", entity: "switch.ok" },                      // valid
      { type: "health" },                                           // valid
      { type: "engine", group: "g1" },                              // valid
    ],
  });
  assert.ok(errors["subcards[0].metric"]);
  assert.ok(errors["subcards[1].sensor"]);
  assert.ok(errors["subcards[2].high"]);
  assert.ok(errors["subcards[3].entity"]);
  assert.ok(errors["subcards[4].type"]);
  assert.ok(errors["subcards[5]"]);
  // valid ones are kept
  const kept = normalizeConfig({
    tank: { name: "T" },
    subcards: [{ type: "switch", entity: "switch.ok" }, { type: "health" }, { type: "engine", group: "g1" }],
  });
  assert.ok(kept.ok);
  assert.equal(kept.config.subcards.length, 3);
});

test("normalizeConfig rejects NaN/boolean numbers and overlong text", () => {
  const { errors } = normalizeConfig({
    tank: { name: "T", scale_max: true, refill_low: "0.4" },
    subcards: [{ type: "switch", entity: "switch.a", label: "x".repeat(30) }],
  });
  assert.ok(errors["tank.scale_max"]);
  assert.ok(errors["tank.refill_low"]); // string numbers are NOT coerced
  assert.ok(errors["subcards[0].label"]);
});

test("normalizeConfig falls back to standard on unknown display mode", () => {
  const { errors, config } = normalizeConfig({ tank: { name: "T" }, display: { mode: "tide" } });
  assert.ok(errors["display.mode"]);
  assert.equal(config.display.mode, "standard");
});

test("boundEntities collects every referenced entity", () => {
  const { config } = normalizeConfig(fullConfig());
  const ids = boundEntities(config);
  for (const expected of [
    "sensor.t1_level", "sensor.t1_ph", "number.t1_ph_low", "number.t1_ph_high",
    "sensor.t1_ec", "switch.t1_refill", "switch.alarm_zone1",
  ]) assert.ok(ids.includes(expected), `missing ${expected}`);
});

// --------------------------------------------------------------- resolveBound
test("resolveBound prefers the entity, falls back to the literal", () => {
  const hass = hassOf({ "number.ph_low": st("5.8", "") });
  assert.deepEqual(resolveBound(hass, "number.ph_low", 5.5), { value: 5.8, src: "entity" });
  // entity present but unreadable → literal
  assert.deepEqual(resolveBound(hassOf({ "number.ph_low": st("unavailable") }), "number.ph_low", 5.5), { value: 5.5, src: "literal" });
  // no entity → literal
  assert.deepEqual(resolveBound(hass, null, 5.5), { value: 5.5, src: "literal" });
  // neither → null
  assert.deepEqual(resolveBound(hass, "number.missing", undefined), { value: null, src: null });
});

// ------------------------------------------------------------------ evalMetric
const metricSc = (over) => ({ type: "metric", metric: "ph", sensor: "sensor.ph", ...(over || {}) });

test("evalMetric: band states with entity-first ranges", () => {
  const hass = hassOf({
    "sensor.ph": st("5.2", ""),
    "number.ph_low": st("5.8", ""),
    "number.ph_high": st("6.5", ""),
  });
  const ev = evalMetric(metricSc({ low_entity: "number.ph_low", high_entity: "number.ph_high" }), hass);
  assert.equal(ev.value, 5.2);
  assert.equal(ev.low, 5.8);
  assert.equal(ev.high, 6.5);
  assert.equal(ev.lowSrc, "entity");
  assert.equal(ev.state, "low");
  assert.ok(ev.alarm);
});

test("evalMetric: literal fallback when no entity is bound", () => {
  const hass = hassOf({ "sensor.ph": st("6.8", "") });
  const ev = evalMetric(metricSc({ low: 5.5, high: 6.5 }), hass);
  assert.equal(ev.state, "high");
  assert.equal(ev.highSrc, "literal");
});

test("evalMetric: unavailable reading is never 'ok'", () => {
  const hass = hassOf({ "sensor.ph": st("unavailable", "") });
  const ev = evalMetric(metricSc({ low: 5.5, high: 6.5 }), hass);
  assert.equal(ev.value, null);
  assert.equal(ev.state, "unavailable");
  assert.ok(!ev.alarm);
});

test("evalMetric: enabled=false shows the value but never alarms", () => {
  const hass = hassOf({ "sensor.ph": st("4.0", "") });
  const ev = evalMetric(metricSc({ low: 5.5, high: 6.5, enabled: false }), hass);
  assert.equal(ev.value, 4.0);
  assert.equal(ev.state, "ok");
  assert.ok(!ev.alarm);
});

test("evalMetric: one-sided bands still judge the bound side", () => {
  const hass = hassOf({ "sensor.ph": st("7.5", "") });
  const ev = evalMetric(metricSc({ low: 5.5 }), hass);
  assert.equal(ev.state, "ok"); // no high bound → nothing to exceed
  const ev2 = evalMetric(metricSc({ high: 6.5 }), hassOf({ "sensor.ph": st("7.5", "") }));
  assert.equal(ev2.state, "high");
});

// -------------------------------------------------------------------- evalTank
test("evalTank: level, relation and alarms", () => {
  const tank = { level_sensor: "sensor.l", scale_max: 1.8, refill_low: 0.4, refill_high: 1.6, level_alarm_low: 0.25, level_alarm_high: 1.7 };
  const inBand = evalTank(tank, hassOf({ "sensor.l": st("1.0", "m") }));
  assert.equal(inBand.level, 1.0);
  assert.equal(inBand.relation, "in_band");
  assert.ok(!inBand.levelLow && !inBand.levelHigh);

  const below = evalTank(tank, hassOf({ "sensor.l": st("0.2", "m") })); // 0.2 < alarm_low 0.25
  assert.equal(below.relation, "below_band");
  assert.ok(below.levelLow);

  const above = evalTank(tank, hassOf({ "sensor.l": st("1.75", "m") }));
  assert.equal(above.relation, "above_band");
  assert.ok(above.levelHigh);

  const cm = evalTank({ ...tank }, hassOf({ "sensor.l": st("100", "cm") }));
  assert.equal(cm.level, 1.0); // cm → m

  const noBand = evalTank({ level_sensor: "sensor.l" }, hassOf({ "sensor.l": st("1.0", "m") }));
  assert.equal(noBand.relation, "no_band");

  const unreadable = evalTank(tank, hassOf({ "sensor.l": st("unknown", "m") }));
  assert.equal(unreadable.level, null);
  assert.equal(unreadable.relation, "unknown");

  const unbound = evalTank({}, hassOf({}));
  assert.equal(unbound.level, null);
  assert.equal(unbound.relation, "unknown");
});

test("relationText covers every relation", () => {
  assert.equal(relationText("below_band").tone, "alarm");
  assert.equal(relationText("above_band").tone, "limit");
  assert.equal(relationText("in_band").text, "水位在補水門檻內");
  assert.equal(relationText("no_band").text, "補水帶未設定");
  assert.equal(relationText("unknown").text, "液位讀值無法解析");
});

// ------------------------------------------------------------------ evalSwitch
test("evalSwitch: on/off/missing + label resolution", () => {
  const hass = hassOf({
    "switch.a": st("on", "", { friendly_name: "補水幫浦" }),
    "switch.b": st("off", ""),
    "switch.c": st("unavailable", ""),
  });
  const a = evalSwitch({ type: "switch", entity: "switch.a" }, hass);
  assert.equal(a.exists, true);
  assert.equal(a.on, true);
  assert.equal(a.state, "on");
  assert.equal(a.label, "補水幫浦"); // friendly_name when no explicit label
  const explicit = evalSwitch({ type: "switch", entity: "switch.a", label: "補水" }, hass);
  assert.equal(explicit.label, "補水"); // explicit label wins
  assert.equal(evalSwitch({ type: "switch", entity: "switch.b" }, hass).on, false);
  const missing = evalSwitch({ type: "switch", entity: "switch.zzz" }, hass);
  assert.ok(!missing.exists);
  assert.equal(missing.state, "unavailable");
  const weird = evalSwitch({ type: "switch", entity: "switch.c" }, hass);
  assert.equal(weird.state, "unavailable");
  assert.ok(!weird.on);
});

// ------------------------------------------------------------------ evalHealth
const healthCfg = () => {
  const { config } = normalizeConfig({
    tank: { name: "T", level_sensor: "sensor.l", refill_low: 0.4, refill_high: 1.6, level_alarm_low: 0.25, level_alarm_high: 1.7 },
    subcards: [
      { type: "metric", metric: "ph", sensor: "sensor.ph", low: 5.5, high: 6.5 },
      { type: "metric", metric: "ec", sensor: "sensor.ec", low: 0.8, high: 1.6 },
      { type: "health" },
    ],
  });
  return config;
};

test("evalHealth: good when everything reads in-band", () => {
  const config = healthCfg();
  const hass = hassOf({ "sensor.l": st("1.0", "m"), "sensor.ph": st("6.0", ""), "sensor.ec": st("1.2", "") });
  const ev = evalCard(config, hass);
  assert.equal(ev.health.level, "good");
});

test("evalHealth: warning beats caution (alarm wins over missing)", () => {
  const config = healthCfg();
  const hass = hassOf({ "sensor.l": st("1.0", "m"), "sensor.ph": st("9.0", ""), "sensor.ec": st("unavailable", "") });
  const ev = evalCard(config, hass);
  assert.equal(ev.health.level, "warning");
  assert.ok(ev.health.reasons.some((r) => r.includes("pH 高於警戒")));
  assert.ok(ev.health.reasons.some((r) => r.includes("EC 無讀值")));
});

test("evalHealth: caution when some source is missing", () => {
  const config = healthCfg();
  const hass = hassOf({ "sensor.l": st("1.0", "m"), "sensor.ph": st("6.0", ""), "sensor.ec": st("unknown", "") });
  const ev = evalCard(config, hass);
  assert.equal(ev.health.level, "caution");
});

test("evalHealth: noread when nothing is bound or all readings are dead", () => {
  const empty = normalizeConfig({ tank: { name: "T" }, subcards: [{ type: "health" }] }).config;
  const ev0 = evalCard(empty, hassOf({}));
  assert.equal(ev0.health.level, "noread");
  assert.deepEqual(ev0.health.reasons, ["尚未綁定任何感測器"]);

  const config = healthCfg();
  const allDead = evalCard(config, hassOf({ "sensor.l": st("unknown", "m"), "sensor.ph": st("unknown", ""), "sensor.ec": st("unavailable", "") }));
  assert.equal(allDead.health.level, "noread");
});

test("evalHealth: level alarm counts as warning", () => {
  const config = healthCfg();
  const hass = hassOf({ "sensor.l": st("0.1", "m"), "sensor.ph": st("6.0", ""), "sensor.ec": st("1.2", "") });
  const ev = evalCard(config, hass);
  assert.equal(ev.health.level, "warning");
  assert.ok(ev.health.reasons.includes("液位過低"));
});

// --------------------------------------------------------------- anomalyPills
test("anomalyPills: all-normal when nothing fires", () => {
  const { config } = normalizeConfig(fullConfig());
  const hass = hassOf({
    "sensor.t1_level": st("1.0", "m"), "sensor.t1_ph": st("6.0", ""),
    "number.t1_ph_low": st("5.5", ""), "number.t1_ph_high": st("6.5", ""),
    "sensor.t1_ec": st("1.2", ""),
    "switch.t1_refill": st("off", ""), "switch.alarm_zone1": st("off", ""),
  });
  const ev = evalCard(config, hass);
  assert.equal(ev.pills.length, 1);
  assert.equal(ev.pills[0].cls, "good");
  assert.equal(ev.pills[0].text, "所有警戒正常");
});

test("anomalyPills: level alarms, ON switches, metric alarms", () => {
  const { config } = normalizeConfig(fullConfig());
  const hass = hassOf({
    "sensor.t1_level": st("0.1", "m"),           // level low alarm
    "sensor.t1_ph": st("5.0", ""),                // ph low (entity range 5.5/6.5)
    "number.t1_ph_low": st("5.5", ""), "number.t1_ph_high": st("6.5", ""),
    "sensor.t1_ec": st("9.9", ""),                // ec high (literal 0.8/1.6)
    "switch.t1_refill": st("on", ""),             // refill ON → run pill
    "switch.alarm_zone1": st("off", ""),
  });
  const ev = evalCard(config, hass);
  const texts = ev.pills.map((p) => p.text);
  assert.ok(texts.includes("液位過低告警"));
  assert.ok(texts.some((t) => t.includes("補水 開啟中")));
  assert.ok(texts.some((t) => t.includes("pH 低於警戒")));
  assert.ok(texts.some((t) => t.includes("EC 高於警戒")));
  assert.ok(!texts.some((t) => t.startsWith("+"))); // 4 pills, no overflow
});

test("anomalyPills: more than two metric alarms collapse to +N", () => {
  const { config } = normalizeConfig({
    tank: { name: "T", level_sensor: "sensor.l" },
    subcards: [
      { type: "metric", metric: "ph", sensor: "sensor.a", low: 5, high: 6 },
      { type: "metric", metric: "ec", sensor: "sensor.b", low: 1, high: 2 },
      { type: "metric", metric: "temp", sensor: "sensor.c", low: 15, high: 28 },
    ],
  });
  const hass = hassOf({
    "sensor.l": st("1.0", "m"),
    "sensor.a": st("9", ""), "sensor.b": st("9", ""), "sensor.c": st("40", ""),
  });
  const ev = evalCard(config, hass);
  const texts = ev.pills.map((p) => p.text);
  assert.ok(texts.some((t) => t === "+1"));
});

// ----------------------------------------------------------------- scanEngine
test("scanEngine fingerprints every engine sensor shape", () => {
  const hass = hassOf({
    "sensor.rule_result": { state: "match", attributes: engineResultAttrs() },
    "sensor.group_summary": { state: "1/2", attributes: engineSummaryAttrs() },
    "sensor.engine_feed": { state: "補水·pH", attributes: { recent: [{ ts: 1.0, actions: [{ target: "switch.x" }] }], record_count: 5, actuation_enabled: true, semantics: "evaluate-all" } },
    "sensor.demand_agg": { state: "on", attributes: engineDemandAttrs() },
    "binary_sensor.faults": { state: "on", attributes: { group_id: "g1", faults: ["sensor.rain_state not found"] } },
    "sensor.unrelated": { state: "5", attributes: { unit_of_measurement: "" } },
    "switch.auto_master": { state: "on", attributes: {} },
  });
  const engine = scanEngine(hass);
  assert.equal(engine.results.length, 1);
  assert.equal(engine.summaries.length, 1);
  assert.equal(engine.feeds.length, 1);
  assert.equal(engine.demands.length, 1);
  assert.equal(engine.faults.length, 1);
  assert.equal(engine.results[0].entity_id, "sensor.rule_result");
  assert.equal(engine.faults[0].entity_id, "binary_sensor.faults");
});

test("scanEngine tolerates an empty/missing hass", () => {
  const e1 = scanEngine({});
  assert.deepEqual(e1, { results: [], summaries: [], feeds: [], demands: [], faults: [] });
  const e2 = scanEngine(null);
  assert.equal(e2.results.length, 0);
});

// -------------------------------------------------------- matchEngineToTank
test("matchEngineToTank matches by bound entities and pulls in the group", () => {
  const hass = hassOf({
    "sensor.rule_result": { state: "match", attributes: engineResultAttrs() },
    "sensor.group_summary": { state: "1/2", attributes: engineSummaryAttrs() },
    "sensor.demand_agg": { state: "on", attributes: engineDemandAttrs() },
    "binary_sensor.faults": { state: "on", attributes: { group_id: "g1", faults: ["x not found"] } },
    "sensor.engine_feed": { state: "補水·pH", attributes: { recent: [{ ts: 1.0, actions: [{ target: "sensor.t1_ph" }] }], record_count: 1 } },
    "sensor.other_rule": { state: "no_match", attributes: engineResultAttrs({ rule_id: "r9", group_id: "g9", group: "遮陰", conditions: [{ entity: "sensor.wind" }], actions: [{ kind: "cover_open", target: "cover.x" }] }) },
  });
  const engine = scanEngine(hass);
  const m = matchEngineToTank(engine, ["sensor.t1_ph", "switch.t1_refill"]);
  assert.equal(m.matched.results.length, 1); // r1 (condition entity = tank sensor); r9 unrelated
  assert.equal(m.matched.results[0].attrs.rule_id, "r1");
  assert.equal(m.matched.summaries.length, 1); // pulled in via touched group g1
  assert.equal(m.matched.demands.length, 1);   // demand target is a bound switch
  assert.equal(m.matched.faults.length, 1);    // fault follows group g1
  assert.equal(m.matched.feeds.length, 1);     // feed record targets the tank sensor
  assert.equal(m.actuationEnabled, true);
  assert.ok(m.rows.some((r) => r.kind === "group" && r.name === "補水"));
  assert.ok(m.rows.some((r) => r.kind === "rule" && r.name === "pH 過低告警"));
  assert.ok(m.rows.some((r) => r.kind === "demand"));
  assert.ok(m.rows.some((r) => r.kind === "fault"));
});

test("matchEngineToTank: group filter narrows to one group", () => {
  const hass = hassOf({
    "sensor.rule_result": { state: "match", attributes: engineResultAttrs() },
    "sensor.other_rule": { state: "match", attributes: engineResultAttrs({ rule_id: "r9", group_id: "g9", group: "遮陰", conditions: [{ entity: "sensor.t1_ph" }] }) },
  });
  const engine = scanEngine(hass);
  const m = matchEngineToTank(engine, ["sensor.t1_ph"], { group: "g1" });
  assert.equal(m.matched.results.length, 1);
  assert.equal(m.matched.results[0].attrs.group_id, "g1");
});

test("matchEngineToTank: no match → empty rows (card shows the fallback)", () => {
  const engine = scanEngine(hassOf({ "sensor.x": st("1", "") }));
  const m = matchEngineToTank(engine, ["sensor.t1_ph"]);
  assert.equal(m.rows.length, 0);
  assert.equal(m.actuationEnabled, null);
});

// ------------------------------------------------------------------- evalCard
test("evalCard integrates everything in one pure call", () => {
  const config = fullConfig();
  const hass = hassOf({
    "sensor.t1_level": st("120", "cm"),
    "sensor.t1_ph": st("6.0", ""),
    "number.t1_ph_low": st("5.5", ""),
    "number.t1_ph_high": st("6.5", ""),
    "sensor.t1_ec": st("1.2", "mS/cm"),
    "switch.t1_refill": st("off", "", { friendly_name: "1-1 補水" }),
    "switch.alarm_zone1": st("on", "", { friendly_name: "告警(1/2區)" }),
    "sensor.rule_result": { state: "no_match", attributes: engineResultAttrs({ matched: false, last_fired: null, fired_count: 0 }) },
  });
  const ev = evalCard(config, hass);
  assert.ok(ev.ok);
  assert.equal(ev.tank.level, 1.2); // 120 cm → 1.2 m
  assert.equal(ev.tank.relation, "in_band");
  assert.equal(ev.metrics[0].value, 6.0);
  assert.equal(ev.metrics[0].state, "ok");
  assert.equal(ev.metrics[1].unit, "mS/cm");
  assert.equal(ev.switches[2].on, false);
  assert.equal(ev.switches[3].on, true);
  assert.equal(ev.switches[3].label, "告警"); // explicit label wins over friendly_name
  assert.equal(ev.health.level, "good");
  assert.ok(ev.pills.some((p) => p.text.includes("告警 開啟中")));
});

test("evalCard surfaces config errors without throwing", () => {
  const ev = evalCard({ tank: { name: "T", level_sensor: "BAD" }, subcards: [{ type: "nope" }] }, hassOf({}));
  assert.ok(!ev.ok);
  assert.ok(ev.errors["tank.level_sensor"]);
  assert.ok(ev.errors["subcards[0].type"]);
  // still renders the valid remainder
  assert.equal(ev.tank.level, null);
});

test("evalCard works with a null hass (preview contexts)", () => {
  const ev = evalCard(fullConfig(), null);
  assert.ok(ev.ok);
  assert.equal(ev.tank.level, null);
  assert.equal(ev.tank.relation, "unknown");
});