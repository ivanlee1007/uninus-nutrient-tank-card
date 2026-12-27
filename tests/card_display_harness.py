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
        srcRows: r.querySelectorAll('.rbar-src').length,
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
    check("src footnote removed everywhere", got["srcRows"] == 0, str(got["srcRows"]))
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

    # ---- v0.1.7: value-row click → hass-more-info (navigation, not a write) ----
    page.evaluate("""() => {
      window.miEvents = [];
      document.addEventListener('hass-more-info', (e) => window.miEvents.push(e.detail && e.detail.entityId));
    }""")
    gotMI = page.evaluate("""() => {
      const r = document.querySelector('__TAG__').shadowRoot;
      const hero = r.querySelector('.th-valrow[data-mi]');
      const ph = r.querySelector('.mpanel[data-m="ph"] .mp-valrow[data-mi]');
      const sw = r.querySelector('.mpanel[data-m="switch"] .mp-valrow');
      return {
        heroMi: hero ? hero.dataset.mi : null,
        phMi: ph ? ph.dataset.mi : null,
        swHasMi: sw ? sw.hasAttribute('data-mi') : null,
        cursor: hero ? getComputedStyle(hero).cursor : null,
      };
    }""".replace("__TAG__", TAG))
    check("v0.1.7: hero valrow carries data-mi=level_sensor", gotMI["heroMi"] == "sensor.t1_level", str(gotMI))
    check("v0.1.7: ph valrow carries data-mi=sensor", gotMI["phMi"] == "sensor.t1_ph", str(gotMI))
    check("v0.1.7: switch valrow has NO data-mi (toggle path only)", gotMI["swHasMi"] is False, str(gotMI))
    check("v0.1.7: pointer cursor on value rows", gotMI["cursor"] == "pointer", str(gotMI))
    calls_before = page.evaluate("() => (window.calls||[]).length")
    page.click(f"{TAG} .th-valrow[data-mi]")
    page.click(f"{TAG} .mpanel[data-m='ph'] .mp-valrow[data-mi]")
    page.wait_for_timeout(200)
    mi = page.evaluate("() => window.miEvents")
    calls_after = page.evaluate("() => (window.calls||[]).length")
    check("v0.1.7: click fires hass-more-info with the bound entity ids",
          mi == ["sensor.t1_level", "sensor.t1_ph"], str(mi))
    check("v0.1.7: more-info click makes ZERO service calls", calls_after == calls_before,
          str(calls_after - calls_before))
    gate = page.evaluate("""() => {
      const c = document.querySelector('__TAG__');
      const row = c.shadowRoot.querySelector('.th-valrow[data-mi]');
      const saved = c._hass;
      c._hass = { states: {} };
      window.miEvents = [];
      row.dispatchEvent(new MouseEvent('click', {bubbles: true, composed: true}));
      const without = window.miEvents.length;
      c._hass = saved;
      return without;
    }""".replace("__TAG__", TAG))
    check("v0.1.7: missing entity → no more-info event (gate)", gate == 0, str(gate))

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
        wrapH: Math.round(r.querySelector('.vessel-wrap').getBoundingClientRect().height),
      };
    }""".replace("__TAG__", TAG))
    check("dark class applied", got3["dark"])
    check("compact mode attr", got3["mode"] == "compact", str(got3["mode"]))
    # v0.1.4: compact vessel renders at natural size (no scale) inside a 96px wrap
    check("compact vessel unscaled", got3["vesselScale"] in ("none", "matrix(1, 0, 0, 1, 0, 0)"), str(got3["vesselScale"]))
    check("compact vessel-wrap 96px", got3["wrapH"] == 96, str(got3["wrapH"]))

    # ---- dashboard column width: 4-col sections view gives 424px cards;
    #      fixture is content-box: width:424 → card exactly 424px like the live
    #      4-col sections column (user requirement 2026-12-27) ---
    page.evaluate("(a) => mk(a.width, a.cfg, false)", {"width": 424, "cfg": CONFIG})
    page.wait_for_timeout(500)
    got424 = page.evaluate("""() => {
      const r = document.querySelector('__TAG__').shadowRoot;
      const sg = r.querySelector('.subgrid');
      const cols = getComputedStyle(sg).gridTemplateColumns.split(' ').map(parseFloat);
      return { n: cols.length, tile: Math.round(cols[0]), kids: sg.children.length };
    }""".replace("__TAG__", TAG))
    check("424px dashboard col: subgrid 2 columns", got424["n"] == 2, str(got424))
    check("424px: tiles ~half width", 185 <= got424["tile"] <= 200, str(got424["tile"]))
    page.locator("#fixture").screenshot(path=str(OUT / "light_dashboard_424.png"))

    # ---- v0.1.4: compact height budget + blank-subtitle hiding -------------
    # Two stacked cards must fit the viewport: 953px − 80px chrome = 873px;
    # 2 cards + 8px HA gap → H0 + H1 ≤ 865. Mirrors the real Fengzeyuan
    # deployment (424px column, compact, ph/ec/temp/health, NO subtitle):
    #   FENG0 = 東1桶 — literal thresholds on ph/ec/temp + a forced falling EC
    #           reading (the sticky ▼ arrow stretches valrow 23→30px);
    #   FENG1 = no thresholds on ph/ec (only temp bound).
    # v0.1.4 removed the 門檻 footnote, so thresholded and unthresholded tiles
    # are the same height — arrows/alarm states drive height now.
    FENG0 = {
        "type": f"custom:{TAG}",
        "tank": {"name": "東1桶", "level_sensor": "sensor.t1_level", "scale_max": 2,
                 "refill_low": 0.4, "refill_high": 1.8},
        "subcards": [
            {"type": "metric", "metric": "ph", "sensor": "sensor.t1_ph", "low": 5, "high": 7},
            {"type": "metric", "metric": "ec", "sensor": "sensor.t1_ec", "low": 0.8, "high": 2.2},
            {"type": "metric", "metric": "temp", "sensor": "sensor.t1_temp", "low": 18, "high": 25},
            {"type": "health"},
        ],
        "display": {"mode": "compact"},
    }
    FENG1 = {
        "type": f"custom:{TAG}",
        "tank": {"level_sensor": "sensor.t1_level", "scale_max": 2,
                 "refill_low": 0.4, "refill_high": 1.8},
        "subcards": [
            {"type": "metric", "metric": "ph", "sensor": "sensor.t1_ph"},
            {"type": "metric", "metric": "ec", "sensor": "sensor.t1_ec"},
            {"type": "metric", "metric": "temp", "sensor": "sensor.t1_temp", "low": 18, "high": 25},
            {"type": "health"},
        ],
        "display": {"mode": "compact"},
    }
    MEASURE_JS = """() => {
      const host = document.querySelector('__TAG__');
      const r = host.shadowRoot;
      return {
        h: Math.round(host.getBoundingClientRect().height),
        w: Math.round(host.getBoundingClientRect().width),
        sub: !!r.querySelector('.head .sub'),
        headH: Math.round(r.querySelector('.head').getBoundingClientRect().height),
        headMb: getComputedStyle(r.querySelector('.head')).marginBottom,
        heroH: Math.round(r.querySelector('.tank-hero').getBoundingClientRect().height),
        wrapH: Math.round(r.querySelector('.vessel-wrap').getBoundingClientRect().height),
        cols: getComputedStyle(r.querySelector('.subgrid')).gridTemplateColumns.split(' ').length,
      };
    }""".replace("__TAG__", TAG)
    # ---- v0.1.5/v0.1.6: health tile redesign + autofit reasons -------------
    # v0.1.5: level pill in the name row + ONE inline reason line (the stacked
    # <ul> was the alarm-state height driver). v0.1.6: the reasons text
    # AUTOFITS — binary search 10–20px (0.5 steps, 4px safety margin) for the
    # largest font inside the row's spare space — and centers in both axes
    # (text-align:center + flex centering); the name row stays pinned TOP
    # (option A: aligns with sibling tiles). Content-driven: short text hits
    # the 20px cap, 6 long reasons shrink to ~12.5px, never truncated.
    # Mirror 東1桶's live alarm state: ph 8.36 (>7) + ec 0.51 (<0.8) →
    # health 警告 with two reasons joined by " · ".
    page.evaluate("(a) => mk(a.width, a.cfg, false)", {"width": 424, "cfg": FENG0})
    page.wait_for_timeout(400)
    page.evaluate("(s) => push(s)", {
        "sensor.t1_ph": {"state": "8.36", "attributes": {"unit_of_measurement": ""}},
        "sensor.t1_ec": {"state": "0.51", "attributes": {"unit_of_measurement": "mS/cm"}},
    })
    page.wait_for_timeout(600)
    gotV15 = page.evaluate("""() => {
      const host = document.querySelector('__TAG__');
      const r = host.shadowRoot;
      const tile = r.querySelector('.mpanel[data-m="health"]');
      const tempTile = r.querySelector('.mpanel[data-m="temp"]');
      const pill = tile.querySelector('.mp-top .pill');
      const wrap = tile.querySelector('.h-wrap');
      const inline = tile.querySelector('.h-inline');
      const tr = tile.getBoundingClientRect();
      const wr = wrap.getBoundingClientRect();
      const ir = inline.getBoundingClientRect();
      const nr = tile.querySelector('.mp-top').getBoundingClientRect();
      const wcs = getComputedStyle(wrap);
      return {
        tileH: Math.round(tr.height),
        tempH: Math.round(tempTile.getBoundingClientRect().height),
        cardH: Math.round(host.getBoundingClientRect().height),
        pillTxt: pill ? pill.textContent : null,
        pillCls: pill ? pill.className : null,
        inlineTxt: inline ? inline.textContent : null,
        inlineH: Math.round(ir.height),
        fontSize: parseFloat(inline.style.fontSize) || 0,
        textAlign: getComputedStyle(inline).textAlign,
        wrapCentered: wcs.display === 'flex' && wcs.alignItems === 'center' && wcs.justifyContent === 'center',
        vCenterDelta: Math.round(Math.abs((ir.top + ir.height / 2) - (wr.top + wr.height / 2))),
        hCenterDelta: Math.round(Math.abs((ir.left + ir.width / 2) - (wr.left + wr.width / 2))),
        nameTopDelta: Math.round(nr.top - tr.top),
        oldGone: r.querySelectorAll('.h-level,.h-reasons').length,
      };
    }""".replace("__TAG__", TAG))
    # The tile BOX stretches to the grid row (borders align with the temp
    # tile) — what matters: the autofit CONTENT fills the spare space without
    # driving row 2. Old markup: 2 reasons → 125px tile → row 125 → card 424.
    check("v0.1.5: health tile no longer drives row 2 (height == temp tile)",
          gotV15["tileH"] == gotV15["tempH"], str(gotV15))
    check("v0.1.6: 2-reason alarm card ≤ 410px (live was 424)",
          gotV15["cardH"] <= 410, str(gotV15["cardH"]))
    check("v0.1.6: no .h-level/.h-reasons left", gotV15["oldGone"] == 0, str(gotV15["oldGone"]))
    check("v0.1.6: level is a 警告/high pill", gotV15["pillTxt"] == "警告" and "high" in (gotV15["pillCls"] or ""), str(gotV15))
    check("v0.1.6: reasons · -joined, warn-styled",
          gotV15["inlineTxt"] == "pH 高於警戒 · EC 低於警戒", str(gotV15))
    check("v0.1.6: autofit enlarged font (≥15px, base is 11.5)",
          gotV15["fontSize"] >= 15, str(gotV15["fontSize"]))
    check("v0.1.6: enlarged text fits spare space (30 ≤ h ≤ 55)",
          30 <= gotV15["inlineH"] <= 55, str(gotV15["inlineH"]))
    check("v0.1.6: centered both axes (text-align + flex wrap)",
          gotV15["textAlign"] == "center" and gotV15["wrapCentered"]
          and gotV15["vCenterDelta"] <= 2 and gotV15["hCenterDelta"] <= 2, str(gotV15))
    check("v0.1.6: name row pinned TOP (option A, ≈ border+padding ≤ 10px)",
          gotV15["nameTopDelta"] <= 10, str(gotV15["nameTopDelta"]))
    print(f"       [info] v0.1.6 health tile: font {gotV15['fontSize']}px, reasons {gotV15['inlineH']}px, box {gotV15['tileH']}px (== temp {gotV15['tempH']}px), card {gotV15['cardH']}px, centered v/h Δ{gotV15['vCenterDelta']}/{gotV15['hCenterDelta']}px, name top Δ{gotV15['nameTopDelta']}px")
    page.locator("#fixture").screenshot(path=str(OUT / "light_compact_424_v016_health.png"))
    # content-driven adaptation probe (white-box): short → 20px cap,
    # 6-reason worst case → shrinks into [10,13], restore → refits ≥15.
    probe = page.evaluate("""() => {
      const host = document.querySelector('__TAG__');
      const r = host.shadowRoot;
      const tile = r.querySelector('.mpanel[data-m="health"]');
      const inline = tile.querySelector('.h-inline');
      const real = inline.textContent;
      const out = {};
      inline.textContent = '液位過低';
      host._fitHealthReasons(tile);
      out.shortFs = parseFloat(inline.style.fontSize);
      inline.textContent = '液位過低 · 液位感測器無讀值 · pH 高於警戒 · EC 低於警戒 · 水溫無讀值 · 溶氧高於警戒';
      host._fitHealthReasons(tile);
      out.longFs = parseFloat(inline.style.fontSize);
      out.longH = Math.round(inline.getBoundingClientRect().height);
      inline.textContent = real;
      host._fitHealthReasons(tile);
      out.restoredFs = parseFloat(inline.style.fontSize);
      return out;
    }""".replace("__TAG__", TAG))
    check("v0.1.6: short text → 20px cap", probe["shortFs"] == 20, str(probe))
    check("v0.1.6: 6-reason text shrinks into [10,13]px", 10 <= probe["longFs"] <= 13, str(probe))
    check("v0.1.6: restored text refits ≥ 15px", probe["restoredFs"] >= 15, str(probe))
    print(f"       [info] v0.1.6 autofit probe: short {probe['shortFs']}px / 6-reason {probe['longFs']}px ({probe['longH']}px) / restored {probe['restoredFs']}px")
    # good state: pill 良好/good, reasons muted, autofit still enlarges
    page.evaluate("(s) => push(s)", {
        "sensor.t1_ph": {"state": "6.55", "attributes": {"unit_of_measurement": ""}},
        "sensor.t1_ec": {"state": "1.59", "attributes": {"unit_of_measurement": "mS/cm"}},
    })
    page.wait_for_timeout(600)
    gotV15ok = page.evaluate("""() => {
      const host = document.querySelector('__TAG__');
      const r = host.shadowRoot;
      const tile = r.querySelector('.mpanel[data-m="health"]');
      const tempTile = r.querySelector('.mpanel[data-m="temp"]');
      const pill = tile.querySelector('.mp-top .pill');
      const inline = tile.querySelector('.h-inline');
      return {tileH: Math.round(tile.getBoundingClientRect().height),
              tempH: Math.round(tempTile.getBoundingClientRect().height),
              cardH: Math.round(host.getBoundingClientRect().height),
              pillTxt: pill ? pill.textContent : null,
              pillCls: pill ? pill.className : null,
              inlineCls: inline?.className || null,
              fontSize: parseFloat(inline.style.fontSize) || 0};
    }""".replace("__TAG__", TAG))
    check("v0.1.6: good state → 良好/good pill, tile == temp, autofit ≥15px",
          gotV15ok["pillTxt"] == "良好" and "good" in (gotV15ok["pillCls"] or "")
          and gotV15ok["tileH"] == gotV15ok["tempH"]
          and gotV15ok["inlineCls"] == "h-inline"
          and gotV15ok["fontSize"] >= 15, str(gotV15ok))
    print(f"       [info] v0.1.6 good state: card {gotV15ok['cardH']}px, tile {gotV15ok['tileH']}px (== temp {gotV15ok['tempH']}px), font {gotV15ok['fontSize']}px")

    # subtitle rendering when SET still works (compact, 424px)
    page.evaluate("(a) => mk(a.width, a.cfg, false)", {"width": 424, "cfg": {**FENG1, "tank": {**FENG1["tank"], "subtitle": "葉萵苣"}}})
    page.wait_for_timeout(500)
    gotSub = page.evaluate("""() => {
      const r = document.querySelector('__TAG__').shadowRoot;
      return r.querySelector('.head .sub')?.textContent || null;
    }""".replace("__TAG__", TAG))
    check("compact: set subtitle still renders", gotSub == "葉萵苣", str(gotSub))
    # worst case (東1桶: all literal thresholds + the live sticky ▼ arrow on
    # EC — a falling value stretches that valrow 23→30px and the whole grid
    # row with it; reproduce the real dashboard state, not a fresh render)
    page.evaluate("(a) => mk(a.width, a.cfg, false)", {"width": 424, "cfg": FENG0})
    page.wait_for_timeout(400)
    page.evaluate("(s) => push(s)", {"sensor.t1_ec": {"state": "0.51", "attributes": {"unit_of_measurement": "mS/cm"}}})
    page.wait_for_timeout(600)
    gotH0 = page.evaluate(MEASURE_JS)
    check("FENG0: blank subtitle hides .sub", not gotH0["sub"], str(gotH0))
    check("FENG0: head margin-bottom 3px", gotH0["headMb"] == "3px", gotH0["headMb"])
    check("FENG0: vessel-wrap 96px", gotH0["wrapH"] == 96, str(gotH0["wrapH"]))
    check("FENG0: subgrid still 2 columns", gotH0["cols"] == 2, str(gotH0["cols"]))
    page.locator("#fixture").screenshot(path=str(OUT / "light_compact_424_v014.png"))
    # second live card shape (ph/ec without thresholds)
    page.evaluate("(a) => mk(a.width, a.cfg, false)", {"width": 424, "cfg": FENG1})
    page.wait_for_timeout(500)
    gotH1 = page.evaluate(MEASURE_JS)
    check("FENG1: blank subtitle hides .sub", not gotH1["sub"], str(gotH1))
    check("FENG1: subgrid still 2 columns", gotH1["cols"] == 2, str(gotH1["cols"]))
    combined = gotH0["h"] + gotH1["h"] + 8
    check("two-card stack fits 873px viewport (H0+H1+8 ≤ 873)", combined <= 873,
          f"H0={gotH0['h']} H1={gotH1['h']} combined={combined}")
    print(f"       [info] v0.1.4 compact@424: H0(東1桶 worst)={gotH0['h']} head={gotH0['headH']} hero={gotH0['heroH']} | H1={gotH1['h']} head={gotH1['headH']} hero={gotH1['heroH']} | combined+gap={combined}/873")

    # ---- genuinely narrow: subgrid collapses to 1 column ---------------------
    page.evaluate("(a) => mk(a.width, a.cfg, false)", {"width": 320, "cfg": CONFIG})
    page.wait_for_timeout(500)
    cols = page.evaluate("""() => {
      const r = document.querySelector('__TAG__').shadowRoot;
      return getComputedStyle(r.querySelector('.subgrid')).gridTemplateColumns.split(' ').length;
    }""".replace("__TAG__", TAG))
    check("very narrow 320px: subgrid 1 column", cols == 1, str(cols))
    page.locator("#fixture").screenshot(path=str(OUT / "light_narrow_320.png"))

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

    # ---- M2: EDITOR (native Lovelace path, no backend) ------------------------
    page.evaluate("""() => {
      window.editorEvents = [];
      document.body.innerHTML = '<div id="edfixture" style="width:640px;padding:10px;background:#F4F6FA"></div>';
      const ed = document.createElement('__EDTAG__');
      ed.addEventListener('config-changed', (e) => window.editorEvents.push(e.detail.config));
      ed.setConfig(JSON.parse(JSON.stringify(CFG)));
      ed.hass = window.hass;
      document.querySelector('#edfixture').append(ed);
      window.ed = ed;
    }""".replace("__EDTAG__", TAG + "-editor").replace("CFG", __import__("json").dumps(CONFIG)), None)
    page.wait_for_timeout(300)

    got5 = page.evaluate("""() => {
      const r = window.ed.shadowRoot;
      return {
        sections: r.querySelectorAll('.esec').length,
        tankFields: r.querySelectorAll('[data-tf]').length,
        subcards: r.querySelectorAll('[data-sc-block]').length,
        addButtons: r.querySelectorAll('[data-add]').length,
        banner: !!r.querySelector('.ebanner'),
      };
    }""")
    check("editor renders sections", got5["sections"] == 3, str(got5["sections"]))
    check("editor tank fields (8)", got5["tankFields"] == 8, str(got5["tankFields"]))
    check("editor subcard blocks (7)", got5["subcards"] == 7, str(got5["subcards"]))
    check("editor add buttons (4)", got5["addButtons"] == 4, str(got5["addButtons"]))
    check("editor clean config: no banner", not got5["banner"])
    page.locator("#edfixture").screenshot(path=str(OUT / "editor_light_640.png"))

    # value edit -> config-changed with the new value (no re-render, focus-safe)
    page.evaluate("""() => {
      const inp = window.ed.shadowRoot.querySelector('[data-tf="name"]');
      inp.value = '新名稱桶';
      inp.dispatchEvent(new Event('change', {bubbles: true}));
    }""")
    ev_name = page.evaluate("() => window.editorEvents.length ? window.editorEvents[window.editorEvents.length-1].tank.name : null")
    check("editor name edit dispatches", ev_name == "新名稱桶", str(ev_name))

    # add a metric subcard -> one more block + event
    page.click("#edfixture [data-add='metric']")
    page.wait_for_timeout(200)
    got6 = page.evaluate("""() => ({
      blocks: window.ed.shadowRoot.querySelectorAll('[data-sc-block]').length,
      lastType: window.editorEvents[window.editorEvents.length-1].subcards.slice(-1)[0].type,
    })""")
    check("editor add subcard re-renders", got6["blocks"] == 8, str(got6["blocks"]))
    check("editor add dispatches metric", got6["lastType"] == "metric", str(got6["lastType"]))

    # move the new last card up -> order swaps in the dispatched config
    page.click("#edfixture [data-sc-block='7'] [data-sc-act='up']")
    page.wait_for_timeout(200)
    moved = page.evaluate("""() => {
      const sc = window.editorEvents[window.editorEvents.length-1].subcards;
      return sc[6].type + '|' + sc[7].type;
    }""")
    check("editor move-up swaps order", moved == "metric|health" or moved.startswith("metric|"), moved)

    # delete it again -> back to 7
    page.click("#edfixture [data-sc-block='6'] [data-sc-act='del']")
    page.wait_for_timeout(200)
    got7 = page.evaluate("""() => ({
      blocks: window.ed.shadowRoot.querySelectorAll('[data-sc-block]').length,
      count: window.editorEvents[window.editorEvents.length-1].subcards.length,
    })""")
    check("editor delete subcard", got7["blocks"] == 7 and got7["count"] == 7, str(got7))

    # echo guard: setConfig with OUR OWN dispatched config must not re-render
    echo = page.evaluate("""() => {
      const before = window.ed.shadowRoot.querySelector('[data-sc-block]');
      const last = window.editorEvents[window.editorEvents.length-1];
      window.ed.setConfig(JSON.parse(JSON.stringify(last)));
      const after = window.ed.shadowRoot.querySelector('[data-sc-block]');
      return before === after; // same node => no re-render happened
    }""")
    check("editor echo guard (no re-render on own dispatch)", echo)

    # external setConfig (different JSON) DOES re-render and reflects the value
    page.evaluate("""(cfg) => { window.ed.setConfig(cfg); }""",
                  {**CONFIG, "tank": {**CONFIG["tank"], "name": "外部修改桶"}})
    page.wait_for_timeout(200)
    ext = page.evaluate("""() => window.ed.shadowRoot.querySelector('[data-tf="name"]').value""")
    check("editor external setConfig re-renders", ext == "外部修改桶", str(ext))

    # validation banner for a bad config
    page.evaluate("""(cfg) => { window.ed.setConfig(cfg); }""",
                  {**CONFIG, "tank": {**CONFIG["tank"], "level_sensor": "BAD"}})
    page.wait_for_timeout(200)
    got8 = page.evaluate("""() => {
      const b = window.ed.shadowRoot.querySelector('.ebanner');
      return {present: !!b, text: b ? b.textContent : ''};
    }""")
    check("editor validation banner", got8["present"] and "level_sensor" in got8["text"], got8["text"][:120])
    page.locator("#edfixture").screenshot(path=str(OUT / "editor_banner_640.png"))

    # editor never touches WebSocket
    ws2 = page.evaluate("() => window.wsCalls.length")
    check("editor zero WS calls", ws2 == 0, str(ws2))

    # getConfigElement native path: card static returns the editor element
    gce = page.evaluate("""() => {
      const cls = customElements.get('__TAG__');
      const el = cls.getConfigElement();
      return el ? el.tagName.toLowerCase() : null;
    }""".replace("__TAG__", TAG))
    check("getConfigElement returns editor tag", gce == TAG + "-editor", str(gce))

    # ---- v0.1.1 regression: bubbled native events from HA controls ----------
    # The REAL ha-entity-picker contains an inner <input>; typing fires a
    # native `change` that bubbles to the editor shell. The guard must route
    # those to the picker's own value-changed listener ONLY — the generic
    # [data-tf]/[data-sf] branches must never see them (dirty-value overwrite).
    page.evaluate("""() => {
      if (!customElements.get('ha-entity-picker')) {
        customElements.define('ha-entity-picker', class extends HTMLElement {
          connectedCallback() {
            if (this._built) return;
            this._built = true;
            const inp = document.createElement('input');
            inp.className = 'fake-inner';
            inp.addEventListener('change', () => {
              // mimic the real picker: inner input change bubbles AND the
              // picker fires its own value-changed with the picked value
              this.dispatchEvent(new CustomEvent('value-changed', {
                detail: {value: this.value || null}, bubbles: true, composed: true,
              }));
            });
            this.append(inp);
          }
          set value(v) { this._value = v; const i = this.querySelector('input'); if (i) i.value = v || ''; }
          get value() { return this._value; }
          set hass(v) { this._hass = v; }
          set selector(v) { this._selector = v; }
        });
      }
      if (!customElements.get('ha-switch')) {
        customElements.define('ha-switch', class extends HTMLElement {
          connectedCallback() {
            if (this._built) return;
            this._built = true;
            const btn = document.createElement('button');
            btn.addEventListener('click', () => {
              this.checked = !this.checked;
              this.dispatchEvent(new Event('change', {bubbles: true, composed: true}));
            });
            this.append(btn);
          }
          set checked(v) { this._checked = v; }
          get checked() { return this._checked; }
          set hass(v) { this._hass = v; }
        });
      }
    }""")
    page.evaluate("""() => {
      window.editorEvents = [];
      document.body.innerHTML = '<div id="edfixture" style="width:640px;padding:10px;background:#F4F6FA"></div>';
      const ed = document.createElement('__EDTAG__');
      ed.addEventListener('config-changed', (e) => window.editorEvents.push(e.detail.config));
      ed.setConfig(JSON.parse(JSON.stringify(CFG)));
      ed.hass = window.hass;   // first hass arrival triggers _enhance with the fakes present
      document.querySelector('#edfixture').append(ed);
      window.ed = ed;
    }""".replace("__EDTAG__", TAG + "-editor").replace("CFG", __import__("json").dumps(CONFIG)))
    page.wait_for_timeout(400)
    gotE = page.evaluate("""() => {
      const r = window.ed.shadowRoot;
      return {
        pickers: r.querySelectorAll('ha-entity-picker').length,
        switches: r.querySelectorAll('ha-switch').length,
        plainInputs: r.querySelectorAll('input[data-entity]').length,
      };
    }""")
    check("enhance: entity inputs upgraded to pickers", gotE["pickers"] >= 4 and gotE["plainInputs"] == 0, str(gotE))
    check("enhance: bool checkboxes upgraded to ha-switch", gotE["switches"] >= 1, str(gotE))

    # dirty bubbled change from a picker's inner input must NOT corrupt config
    page.evaluate("""() => {
      const picker = window.ed.shadowRoot.querySelector('[data-tf="name"] ~ ha-entity-picker, ha-entity-picker[data-tf]')
        || window.ed.shadowRoot.querySelector('ha-entity-picker');
      const inner = picker.querySelector('input');
      inner.value = 'DIRTY-VALUE';
      inner.dispatchEvent(new Event('change', {bubbles: true}));
    }""")
    page.wait_for_timeout(200)
    dirty = page.evaluate("""() => {
      const evs = window.editorEvents;
      if (!evs.length) return 'no-event';
      const last = evs[evs.length - 1];
      return JSON.stringify(last.tank);
    }""")
    check("bubbled inner-input change does not dirty tank config",
          "DIRTY-VALUE" not in str(dirty) and "level_sensor" in str(dirty), str(dirty)[:160])
    # the picker's own value-changed path still drives config (upgrade intact)
    page.evaluate("""() => {
      const picker = window.ed.shadowRoot.querySelector('ha-entity-picker[data-tf="level_sensor"]');
      picker.value = 'sensor.upgraded_ok';
      picker.querySelector('input').dispatchEvent(new Event('change', {bubbles: true}));
    }""")
    page.wait_for_timeout(200)
    upgraded = page.evaluate("""() => {
      const evs = window.editorEvents;
      return evs.length ? evs[evs.length - 1].tank.level_sensor : null;
    }""")
    check("picker value-changed still writes config", upgraded == "sensor.upgraded_ok", str(upgraded))
    # ha-switch toggle path
    page.evaluate("""() => {
      const sw = window.ed.shadowRoot.querySelector('ha-switch[data-sf="enabled"]');
      if (sw) sw.querySelector('button').click();
    }""")
    page.wait_for_timeout(200)
    swt = page.evaluate("""() => {
      const evs = window.editorEvents;
      if (!evs.length) return null;
      const sc = evs[evs.length - 1].subcards.find((s) => s.type === 'metric');
      return sc ? sc.enabled : 'none';
    }""")
    check("ha-switch toggle writes enabled", swt is False or swt is True, str(swt))
    ws3 = page.evaluate("() => window.wsCalls.length")
    check("editor+enhance zero WS calls", ws3 == 0, str(ws3))

    # ---- M3: engine degradation — no engine sensors → honest fallback --------
    # NOTE: rebuild with the FULL config (the badconfig card has no engine
    # subcard) and use a FRESH element each time — the card caches the engine
    # scan for 2s, so stale-cache flakiness is avoided by construction.
    page.evaluate("""() => {
      const keep = {};
      for (const [k, v] of Object.entries(window.hass.states)) {
        const a = v.attributes || {};
        const isEngine = 'rule_id' in a || 'group_id' in a || 'target' in a || 'faults' in a;
        if (!isEngine) keep[k] = v;
      }
      window.hass = {...window.hass, states: keep};
      mk(760, CFG, false); // fresh card scans the engine-less states
    }""".replace("__TAG__", TAG).replace("CFG", __import__("json").dumps(CONFIG)))
    page.wait_for_timeout(500)
    got9 = page.evaluate("""() => {
      const r = document.querySelector('__TAG__').shadowRoot;
      const panel = r.querySelector('[data-m="engine"]');
      return {
        pill: r.querySelector('[data-slot="engine-pill-6"]')?.textContent,
        empty: panel?.querySelector('.eempty')?.textContent || '',
        note: panel?.querySelector('.enote')?.textContent || '',
        rows: panel ? panel.querySelectorAll('.erow').length : -1,
      };
    }""".replace("__TAG__", TAG))
    check("no-engine pill 無引擎", got9["pill"] == "無引擎", str(got9["pill"]))
    check("no-engine honest fallback text", "未偵測到" in got9["empty"], got9["empty"][:60])
    check("no-engine keeps annotation", "非事實溯源" in got9["note"], got9["note"][:80])
    check("no-engine zero rows", got9["rows"] == 0, str(got9["rows"]))

    # epoch formatting: a rule with last_fired renders a readable time, not a raw float
    page.evaluate("""() => {
      window.hass = {...window.hass, states: {...window.hass.states, "sensor.rule_with_epoch": {
        state: "no_match",
        attributes: {
          rule_id: "r_epoch", group_id: "g_epoch", group: "測試",
          matched: false,
          conditions: [{kind: "compare", entity: "sensor.t1_level", op: "le", resolved: 0.4, current: 1.15, matched: false}],
          actions: [{kind: "device_turn_on", target: "switch.t1_refill"}],
          last_fired: 1797760761.827, fired_count: 7, actuation_enabled: true,
        },
      }}};
      mk(760, CFG, false); // fresh element → fresh engine scan
    }""".replace("CFG", __import__("json").dumps(CONFIG)))
    page.wait_for_timeout(500)
    epoch_txt = page.evaluate("""() => {
      const panel = document.querySelector('__TAG__').shadowRoot.querySelector('[data-m="engine"]');
      return panel ? panel.textContent : '';
    }""".replace("__TAG__", TAG))
    check("epoch rendered as time, not raw float", "1797760761" not in epoch_txt and "×7" in epoch_txt, epoch_txt[:200])
    page.locator("#fixture").screenshot(path=str(OUT / "light_epoch_engine_760.png"))

    chromium.close()

print()
if failures:
    print(f"HARNESS FAIL: {len(failures)} → {failures}")
    raise SystemExit(1)
print("HARNESS PASS — screenshots in", OUT)