"""M1 display harness: render the REAL bundled card with a stubbed hass.

Hermetic (all network denied). Covers: light + dark × standard + compact,
engine fingerprint rows, switch click → the ONLY write path (callService),
config-error degradation, and line-silence (no WS/other service calls).

Run:
  CHROMIUM_EXECUTABLE='C:/Program Files (x86)/Google/Chrome/Application/chrome.exe' \
    uv run --python 3.13 --with playwright python tests/card_display_harness.py
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

BUNDLE = Path(r"D:/UNiNUS Projects/AI project/uninus-nutrient-tank-card/uninus-nutrient-tank-card.js")
TAG = "uninus-nutrient-tank-card"
OUT = Path(os.environ.get("TMPDIR", r"C:/Users/ivanl/.hermes/cache/scratch")) / "ntc-harness"
OUT.mkdir(parents=True, exist_ok=True)

CONFIG = {
    "type": f"custom:{TAG}",
    "tank": {
        "name": "養液桶 (1-1)", "subtitle": "葉萵苣",
        "level_sensor": "sensor.t1_level", "scale_max": 1.8,
        "refill_low": 0.4, "refill_high": 1.6,
        "level_alarm_low": 0.25, "level_alarm_high": 1.7,
    },
    "subcards": [
        {"type": "metric", "metric": "ph", "sensor": "sensor.t1_ph",
         "low_entity": "number.t1_ph_low", "high_entity": "number.t1_ph_high"},
        {"type": "metric", "metric": "ec", "sensor": "sensor.t1_ec", "low": 0.8, "high": 1.6},
        {"type": "metric", "metric": "temp", "sensor": "sensor.t1_temp", "low": 18, "high": 26},
        {"type": "switch", "entity": "switch.t1_refill", "label": "補水"},
        {"type": "switch", "entity": "switch.alarm_zone1", "label": "告警"},
        {"type": "health"},
        {"type": "engine"},
    ],
    "display": {"mode": "standard"},
}

BAD_CONFIG = {
    "type": f"custom:{TAG}",
    "tank": {"name": "壞設定", "level_sensor": "BAD", "scale_max": -1},
    "subcards": [{"type": "wizard"}, {"type": "switch", "entity": "switch.ok"}],
}

STATES = {
    "sensor.t1_level": {"state": "1.15", "attributes": {"unit_of_measurement": "m"}},
    "sensor.t1_ph": {"state": "5.91", "attributes": {"unit_of_measurement": ""}},
    "number.t1_ph_low": {"state": "5.5", "attributes": {"unit_of_measurement": ""}},
    "number.t1_ph_high": {"state": "6.5", "attributes": {"unit_of_measurement": ""}},
    "sensor.t1_ec": {"state": "1.24", "attributes": {"unit_of_measurement": "mS/cm"}},
    "sensor.t1_temp": {"state": "22.5", "attributes": {"unit_of_measurement": "°C"}},
    "switch.t1_refill": {"state": "off", "attributes": {"friendly_name": "1-1 補水"}},
    "switch.alarm_zone1": {"state": "off", "attributes": {"friendly_name": "告警(1/2區)"}},
    # engine fingerprint fixtures (shapes verified against engine sensor.py)
    "sensor.p guai_zu_he": {"state": "1/2", "attributes": {}},  # placeholder removed below
}
del STATES["sensor.p guai_zu_he"]
STATES.update({
    "sensor.bu_shui_qun_zu": {
        "state": "1/2",
        "attributes": {
            "group_id": "grp_demo_refill", "name": "補水", "enabled_count": 2, "matched": 1,
            "rules": [{"id": "t1_refill_on", "name": "1-1桶補水—達下限開啟", "matched": False}],
            "auto_master": False, "locked": True, "actuation_enabled": True, "semantics": "first-match",
        },
    },
    "sensor.1_1_tong_bu_shui_da_xia_xian_kai_qi": {
        "state": "no_match",
        "attributes": {
            "rule_id": "t1_refill_on", "group_id": "grp_demo_refill", "group": "補水",
            "matched": False,
            "conditions": [{"kind": "compare", "entity": "sensor.t1_level", "op": "le",
                            "resolved": 0.4, "current": 1.15, "matched": False}],
            "actions": [{"kind": "device_turn_on", "target": "switch.t1_refill"}],
            "last_fired": None, "fired_count": 0, "actuation_enabled": True,
            "rule": {"id": "t1_refill_on", "name": "1-1桶補水—達下限開啟"},
        },
    },
    "sensor.gao_jing_liang_wei": {
        "state": "on",
        "attributes": {
            "target": "switch.alarm_zone1", "group_id": "grp_demo_alarm", "group": "補水-共用告警",
            "members": ["switch.alarm_zone1"], "armed": True, "gated": False,
            "actuation_enabled": True,
        },
    },
    "binary_sensor.bu_shui_gu_zhang": {
        "state": "off",
        "attributes": {"group_id": "grp_demo_refill", "faults": []},
    },
})

SETUP_JS = """({states}) => {
  window.wsCalls = [];
  window.hass = {themes:{darkMode:false}, states,
    connection:{sendMessagePromise(m){window.wsCalls.push(m.type); throw Error('WS must not be used');}},
    callService(...a){(window.calls=window.calls||[]).push(a); return Promise.resolve();}};
  window.mk = (width, cfg, dark) => {
    document.body.innerHTML = '<div id="fixture" style="width:'+width+'px;padding:10px;background:'+(dark?'#111111':'#F4F6FA')+'"></div>';
    if (dark) window.hass.themes.darkMode = true; else window.hass.themes.darkMode = false;
    const c = document.createElement('__TAG__');
    c.setConfig(JSON.parse(JSON.stringify(cfg)));
    document.querySelector('#fixture').append(c); c.hass = window.hass; return c;
  };
  window.push = (next) => {
    window.hass = {...window.hass, states: {...window.hass.states, ...next}};
    document.querySelectorAll('__TAG__').forEach((c) => { c.hass = window.hass; });
  };
}""".replace("__TAG__", TAG)

failures = []

def check(name, cond, detail=""):
    status = "PASS" if cond else "FAIL"
    print(f"[{status}] {name}" + (f" — {detail}" if detail and not cond else ""))
    if not cond:
        failures.append(name)

with sync_playwright() as pw:
    chromium = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_EXECUTABLE"))
    page = chromium.new_page(viewport={"width": 920, "height": 1400})
    page.route("**/*", lambda route: route.abort())
    page.set_content("<body></body>")
    page.add_script_tag(path=str(BUNDLE))
    page.evaluate(SETUP_JS, {"states": STATES})

    # ---- light / standard -------------------------------------------------
    page.evaluate("(a) => mk(a.width, a.cfg, false)", {"width": 760, "cfg": CONFIG})
    page.wait_for_timeout(800)
    page.locator("#fixture").screenshot(path=str(OUT / "light_standard_760.png"))

    got = page.evaluate("""() => {
      const c = document.querySelector('__TAG__');
      const r = c.shadowRoot;
      return {
        shell: !!r.querySelector('.shell'),
        mode: r.querySelector('.shell')?.dataset.displayMode,
        hero: !!r.querySelector('.tank-hero'),
        subcards: r.querySelectorAll('.subgrid .mpanel').length,
        pills: [...r.querySelectorAll('.anom-area .pill')].map(p => p.textContent),
        levelVal: r.querySelector('[data-val="level"]')?.textContent,
        phVal: r.querySelector('.mpanel[data-m="ph"] [data-val]')?.textContent,
        phSrc: r.querySelector('.mpanel[data-m="ph"] .rbar-src')?.textContent,
        ecUnit: r.querySelector('.mpanel[data-m="ec"] .mp-unit')?.textContent,
        swState: r.querySelector('[data-slot="sw-state-3"]')?.textContent,
        healthLevel: r.querySelector('[data-slot="health-level-5"]')?.textContent,
        enginePill: r.querySelector('[data-slot="engine-pill-6"]')?.textContent,
        engineRows: [...r.querySelectorAll('[data-slot="engine-body-6"] .erow .en')].map(e => e.textContent),
        engineNote: r.querySelector('[data-slot="engine-body-6"] .enote')?.textContent,
        bandAnim: getComputedStyle(r.querySelector('.mpanel[data-m="ph"] .rbar-band')).animationName,
        marksBreath: getComputedStyle(r.querySelector('.rbar-mark')).animationName,
      };
    }""".replace("__TAG__", TAG))
    check("shell rendered", got["shell"])
    check("display mode standard", got["mode"] == "standard", str(got["mode"]))
    check("hero present", got["hero"])
    check("7 subcards rendered", got["subcards"] == 7, str(got["subcards"]))
    check("all-normal pill", got["pills"] == ["所有警戒正常"], str(got["pills"]))
    check("level 1.15", got["levelVal"] == "1.15", str(got["levelVal"]))
    check("ph 5.91 (entity range)", got["phVal"] == "5.91", str(got["phVal"]))
    check("ph range source = entity", "實體" in (got["phSrc"] or ""), str(got["phSrc"]))
    check("ec unit mS/cm", got["ecUnit"] == "mS/cm", str(got["ecUnit"]))
    check("switch state 關閉", got["swState"] == "關閉", str(got["swState"]))
    check("health 良好", got["healthLevel"] == "良好", str(got["healthLevel"]))
    check("engine pill D5 開", got["enginePill"] == "D5 開", str(got["enginePill"]))
    check("engine rows matched", len(got["engineRows"]) >= 2, str(got["engineRows"]))
    check("engine honest note", "命中記錄" in (got["engineNote"] or ""), str(got["engineNote"]))
    check("band animation running", got["bandAnim"] == "rbar-band-flow", str(got["bandAnim"]))
    check("mark breathing running", got["marksBreath"] == "rbar-mark-breath", str(got["marksBreath"]))

    # ---- live update: value change -> animation + pulse ----------------------
    # 0.20 m: below the refill band (0.4) AND below the alarm low (0.25).
    page.evaluate("(s) => push(s)", {"sensor.t1_level": {"state": "0.20", "attributes": {"unit_of_measurement": "m"}}})
    page.wait_for_timeout(900)
    got2 = page.evaluate("""() => {
      const r = document.querySelector('__TAG__').shadowRoot;
      return {
        pills: [...r.querySelectorAll('.anom-area .pill')].map(p => p.textContent),
        levelAlarm: r.querySelector('.tank-hero').classList.contains('alarm'),
        waterAlert: r.querySelector('.water').classList.contains('alert'),
        levelPill: r.querySelector('[data-slot="level-pill"]')?.textContent,
        relation: r.querySelector('[data-slot="relation"]')?.textContent,
        flash: r.querySelector('.mpanel[data-m="ph"] .rbar-flash')?.className,
      };
    }""".replace("__TAG__", TAG))
    check("level-low alarm pill", any("液位過低" in p for p in got2["pills"]), str(got2["pills"]))
    check("hero alarm class", got2["levelAlarm"])
    check("water alert class", got2["waterAlert"])
    check("level pill 過低", got2["levelPill"] == "過低", str(got2["levelPill"]))
    check("relation below band", "低於補水門檻" in (got2["relation"] or ""), str(got2["relation"]))
    page.locator("#fixture").screenshot(path=str(OUT / "light_alarm_760.png"))

    # ---- switch click = the ONLY write path --------------------------------
    calls_before = page.evaluate("() => (window.calls||[]).length")
    page.click(f"{TAG} [data-act='sw'][data-sc='3']")
    page.wait_for_timeout(300)
    calls = page.evaluate("() => window.calls||[]")
    check("exactly one service call", len(calls) - calls_before == 1, str(calls))
    check("call is switch.turn_on", calls[-1][0] == "switch" and calls[-1][1] == "turn_on"
          and calls[-1][2].get("entity_id") == "switch.t1_refill", str(calls[-1:]))
    ws_silent = page.evaluate("() => window.wsCalls.length")
    check("zero WS calls (line silence)", ws_silent == 0, str(ws_silent))

    # ---- dark / compact ------------------------------------------------------
    # Restore the level first: the alarm section pushed 0.20 m (11% red sliver);
    # the dark screenshot must show the NORMAL teal water column to be meaningful.
    page.evaluate("(s) => push(s)", {"sensor.t1_level": {"state": "1.15", "attributes": {"unit_of_measurement": "m"}}})
    page.evaluate("(a) => mk(a.width, a.cfg, true)", {"width": 760, "cfg": {**CONFIG, "display": {"mode": "compact"}}})
    page.wait_for_timeout(800)
    page.locator("#fixture").screenshot(path=str(OUT / "dark_compact_760.png"))
    got3 = page.evaluate("""() => {
      const r = document.querySelector('__TAG__').shadowRoot;
      return {
        dark: r.querySelector('.shell').classList.contains('dark'),
        mode: r.querySelector('.shell').dataset.displayMode,
        vesselScale: getComputedStyle(r.querySelector('.vessel')).transform,
      };
    }""".replace("__TAG__", TAG))
    check("dark class applied", got3["dark"])
    check("compact mode attr", got3["mode"] == "compact", str(got3["mode"]))
    check("compact vessel scaled", got3["vesselScale"].startswith("matrix"), str(got3["vesselScale"]))

    # ---- narrow width: subgrid collapses to 1 column -------------------------
    page.evaluate("(a) => mk(a.width, a.cfg, false)", {"width": 420, "cfg": CONFIG})
    page.wait_for_timeout(500)
    cols = page.evaluate("""() => {
      const r = document.querySelector('__TAG__').shadowRoot;
      return getComputedStyle(r.querySelector('.subgrid')).gridTemplateColumns.split(' ').length;
    }""".replace("__TAG__", TAG))
    check("narrow: subgrid 1 column", cols == 1, str(cols))
    page.locator("#fixture").screenshot(path=str(OUT / "light_narrow_420.png"))

    # ---- bad config degrades, never blanks -----------------------------------
    page.evaluate("(a) => mk(a.width, a.cfg, false)", {"width": 760, "cfg": BAD_CONFIG})
    page.wait_for_timeout(500)
    got4 = page.evaluate("""() => {
      const r = document.querySelector('__TAG__').shadowRoot;
      return {
        banner: !!r.querySelector('.cfgerr'),
        bannerText: r.querySelector('.cfgerr')?.textContent || '',
        hero: !!r.querySelector('.tank-hero'),
        switches: r.querySelectorAll('.mpanel[data-m="switch"]').length,
      };
    }""".replace("__TAG__", TAG))
    check("config-error banner", got4["banner"])
    check("banner lists errors", "level_sensor" in got4["bannerText"] and "wizard" in got4["bannerText"], got4["bannerText"][:120])
    check("valid parts still render", got4["hero"] and got4["switches"] == 1, str(got4))
    page.locator("#fixture").screenshot(path=str(OUT / "light_badconfig_760.png"))

    chromium.close()

print()
if failures:
    print(f"HARNESS FAIL: {len(failures)} → {failures}")
    raise SystemExit(1)
print("HARNESS PASS — screenshots in", OUT)