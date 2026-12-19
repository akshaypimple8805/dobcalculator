#!/usr/bin/env python3
"""Static 86-URL site generator for DOBCalculator (dobcalculator.maharashtraboardsolutions.net)."""

import argparse
import hashlib
import html as html_lib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BASE = "https://dobcalculator.maharashtraboardsolutions.net"
BRAND_NAME = "DOBCalculator"
CONTACT_EMAIL = "marathijosh143@gmail.com"
ADSENSE_PUB = "pub-9331729140178091"
GSC_META = "oMStCj0zk7dWoqtt4HiTJuTRxqi1zZ3og45bGlebfhA"
LAST_UPDATED_ISO = "2026-12-16"

TEMPLATE_DIR = ROOT.parent / "templates"
if str(TEMPLATE_DIR) not in sys.path:
    sys.path.insert(0, str(TEMPLATE_DIR))
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from translate_template import LANGUAGES  # noqa: E402
from split_content import SPLIT_PAGES  # noqa: E402
from legal_content import LEGAL_PAGES  # noqa: E402

assert len(LANGUAGES) == 72, f"Expected 72 base languages, got {len(LANGUAGES)}"
WC_LANGUAGES = list(LANGUAGES) + [
    ("hi", "hi", "हिन्दी", False),
    ("mr", "mr", "मराठी", False),
]

RTL_CODES = {"ar", "fa", "he", "ur", "ps"}

BRAND_SVG = (
    '<svg class="brand-mark" viewBox="0 0 64 64" width="30" height="30" fill="none" aria-hidden="true">'
    '<rect x="4" y="4" width="56" height="56" rx="15" fill="#c2410c"/>'
    '<rect x="13" y="15" width="34" height="34" rx="7" fill="#ffffff" fill-opacity="0.16" stroke="#ffedd5" stroke-width="2.4"/>'
    '<path d="M13 24H47" stroke="#ffedd5" stroke-width="2.4"/>'
    '<path d="M22 11V18M38 11V18" stroke="#ffedd5" stroke-width="3" stroke-linecap="round"/>'
    '<circle cx="30" cy="36" r="7.5" fill="#fdfbf7" fill-opacity="0.95"/>'
    '<path d="M30 31.5V36L33.5 38" stroke="#9a3412" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    '<circle cx="46" cy="46" r="10.5" fill="#0d9488" stroke="#ffffff" stroke-width="2.4"/>'
    '<path d="M42.5 46L45 48.5L50 43" stroke="#ccfbf1" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    "</svg>"
)


def esc(val):
    return html_lib.escape(str(val or ""), quote=True)


def compute_asset_version():
    h = hashlib.sha256()
    for rel in ("styles.css", "assets/js/dob-engine.js", "assets/js/dob-ui.js"):
        p = ROOT / rel
        if p.exists():
            h.update(p.read_bytes())
    return h.hexdigest()[:8]


ASSET_VER = compute_asset_version()


def write_file(rel_path, content):
    full = ROOT / rel_path
    full.parent.mkdir(parents=True, exist_ok=True)
    full.write_text(content, encoding="utf-8", newline="\n")


def sanity_check_text(obj, context="", is_html=False):
    if isinstance(obj, dict):
        for k, v in obj.items():
            sanity_check_text(v, f"{context}.{k}", is_html)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            sanity_check_text(v, f"{context}[{i}]", is_html)
    elif isinstance(obj, str):
        if "\u2014" in obj:
            raise ValueError(f"Forbidden em-dash in {context}")
        text_only = re.sub(r"<!--[\s\S]*?-->", " ", obj) if is_html else obj
        if is_html:
            text_only = re.sub(r"<script[\s\S]*?</script>", " ", text_only, flags=re.I)
            text_only = re.sub(r"<style[\s\S]*?</style>", " ", text_only, flags=re.I)
            text_only = re.sub(r"<[^>]+>", " ", text_only)
        if "--" in text_only:
            raise ValueError(f"Forbidden double-hyphen in {context}")
        if "Direct Answer:" in obj or "Maharashtra, India" in obj:
            raise ValueError(f"Forbidden phrase in {context}")


def load_json(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    sanity_check_text(data, str(path))
    return data


def lang_options_html(selected_code="en"):
    opts = []
    for code, _, native, _ in WC_LANGUAGES:
        href = "/" if code == "en" else f"/{code}/"
        sel = " selected" if code == selected_code else ""
        opts.append(f'<option value="{href}"{sel}>{esc(native)}</option>')
    return "".join(opts)


def hreflang_block():
    lines = []
    for code, href, _, _ in WC_LANGUAGES:
        u = f"{BASE}/" if code == "en" else f"{BASE}/{code}/"
        lines.append(f'  <link rel="alternate" hreflang="{href}" href="{u}">')
    lines.append(f'  <link rel="alternate" hreflang="x-default" href="{BASE}/">')
    return "\n".join(lines)


def head_common_html(title, desc, canonical_url, is_multilang=False):
    hl = f"\n{hreflang_block()}" if is_multilang else ""
    og_img = f"{BASE}/assets/img/og-image.png"
    return f"""  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="{GSC_META}">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}">
  <link rel="canonical" href="{canonical_url}">{hl}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="{BRAND_NAME}">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(desc)}">
  <meta property="og:url" content="{canonical_url}">
  <meta property="og:image" content="{og_img}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{esc(title)}">
  <meta name="twitter:description" content="{esc(desc)}">
  <meta name="twitter:image" content="{og_img}">
  <meta name="theme-color" content="#c2410c">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="/assets/img/favicon-16x16.png">
  <link rel="shortcut icon" href="/favicon.ico">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/img/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <script>try{{var t=localStorage.getItem("dob_theme_v1");if(t==="night")document.documentElement.setAttribute("data-theme","night");}}catch(e){{}}</script>
  <link rel="stylesheet" href="/styles.css?v={ASSET_VER}">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-{ADSENSE_PUB}" crossorigin="anonymous"></script>"""


def header_html(active="home", selected_lang="en", t=None, is_tool=True):
    home_href = "/" if selected_lang == "en" else f"/{selected_lang}/"
    start_href = "#tool-shell" if is_tool else "/#tool-shell"
    cls = lambda k: ' class="active" aria-current="page"' if active == k else ""
    return f"""  <header id="site-header" class="site-header">
    <div class="container header-inner">
      <a href="{home_href}" class="brand" aria-label="{esc(t['brand_name'])}">
        {BRAND_SVG}
        <span class="brand-name">{esc(t['brand_name'])}</span>
      </a>
      <nav id="main-nav" class="main-nav" aria-label="Primary navigation">
        <a href="{home_href}"{cls('home')}>{esc(t['nav_home'])}</a>
        <a href="/age-difference-calculator/"{cls('difference')}>{esc(t['nav_diff'])}</a>
        <a href="/chronological-age-calculator/"{cls('chronological')}>{esc(t['nav_chrono'])}</a>
        <a href="/birthday-countdown/"{cls('countdown')}>{esc(t['nav_bday'])}</a>
        <a href="/birth-year-calculator/"{cls('birthyear')}>{esc(t['nav_birthyear'])}</a>
        <a href="/exam-age-calculator/"{cls('exam')}>{esc(t['nav_exam'])}</a>
        <a href="/pet-age-calculator/"{cls('pet')}>{esc(t['nav_pet'])}</a>
        <a href="/number-counter/"{cls('tally')}>{esc(t['nav_tally'])}</a>
      </nav>
      <div class="header-controls">
        <a id="nav-start-btn" href="{start_href}">{esc(t['start_cta'])}</a>
        <select id="lang-switcher" aria-label="Language">
          {lang_options_html(selected_lang)}
        </select>
        <button id="theme-toggle" type="button" aria-label="Toggle theme" aria-pressed="false">
          <svg id="icon-sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" hidden aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
          <svg id="icon-moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </button>
        <button id="nav-toggle" type="button" aria-label="Menu" aria-expanded="false" aria-controls="main-nav">Menu</button>
      </div>
    </div>
  </header>"""


def footer_html(t):
    return f"""  <footer id="site-footer" class="site-footer">
    <div class="container footer-inner">
      <p>&copy; 2026 {esc(t['brand_name'])} | Developed by <a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener"><strong>Akshay Pimple</strong></a> &bull; {esc(t['footer_note'])}</p>
      <div class="footer-links">
        <a href="/about/">About Us</a>
        <a href="/contact/">Contact Us</a>
        <a href="/privacy-policy/">Privacy Policy</a>
        <a href="/disclaimer/">Disclaimer</a>
        <a href="/terms/">Terms &amp; Conditions</a>
      </div>
    </div>
  </footer>"""


def i18n_data_html(t):
    payload = {
        "live_placeholder": t["live_placeholder"],
        "sticky_prompt": t["sticky_prompt"],
        "msg_enter_dob": t["msg_enter_dob"],
        "toast_copied": t["toast_copied"],
        "toast_copy_err": t["toast_copy_err"],
        "toast_pasted": t["toast_pasted"],
        "toast_paste_err": t["toast_paste_err"],
        "toast_reset": t["toast_reset"],
        "toast_card_saved": t["toast_card_saved"],
    }
    raw = json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")
    return f"""  <script id="i18n-data" type="application/json">{raw}</script>
  <script>window.__DOB_I18N=JSON.parse(document.getElementById("i18n-data").textContent);</script>"""


def dob_studio_shell_html(t, page_mode="studio"):
    exam_block = ""
    if page_mode == "exam":
        exam_block = """      <div class="studio-options-grid">
        <div>
          <label class="field-label" for="exam-cutoff-input">Official Cutoff Date</label>
          <input id="exam-cutoff-input" class="studio-input" type="date">
          <div class="pill-group" style="margin-top:6px;">
            <button class="pill-btn" type="button" data-cutoff-md="01-01">Jan 1</button>
            <button class="pill-btn" type="button" data-cutoff-md="07-01">Jul 1</button>
            <button class="pill-btn" type="button" data-cutoff-md="08-01">Aug 1</button>
          </div>
        </div>
        <div>
          <label class="field-label" for="exam-min-years">Minimum Age (Years)</label>
          <input id="exam-min-years" class="studio-input" type="number" min="0" max="100" value="21">
        </div>
        <div>
          <label class="field-label" for="exam-max-years">Maximum Age (Years)</label>
          <input id="exam-max-years" class="studio-input" type="number" min="0" max="100" value="32">
        </div>
      </div>
      <div class="pill-row">
        <span class="pill-label">Exam Presets:</span>
        <div class="pill-group">
          <button class="pill-btn" type="button" data-exam-preset="upsc" data-min="21" data-max="32" data-md="08-01">UPSC (21-32, Aug 1)</button>
          <button class="pill-btn" type="button" data-exam-preset="ssc" data-min="18" data-max="27" data-md="01-01">SSC CGL (18-27, Jan 1)</button>
          <button class="pill-btn" type="button" data-exam-preset="nda" data-min="16" data-max="19" data-md="07-01">NDA (16-19, Jul 1)</button>
        </div>
      </div>
      <div id="exam-verdict-card" class="verdict-card">
        <span id="exam-verdict-badge" class="verdict-badge">Waiting for DOB</span>
        <p id="exam-verdict-text" style="margin:0 0 4px;font-weight:700;">Enter your date of birth and cutoff date to check exam eligibility.</p>
        <small id="exam-window-text" style="color:var(--muted);">-</small>
      </div>"""

    countdown_block = ""
    if page_mode == "countdown":
        countdown_block = """      <div class="age-hero-card">
        <div class="countdown-grid">
          <div class="kpi-card is-primary"><span class="kpi-label">Days Left</span><span id="cd-days" class="kpi-val">0</span></div>
          <div class="kpi-card"><span class="kpi-label">Hours</span><span id="cd-hours" class="kpi-val">00</span></div>
          <div class="kpi-card"><span class="kpi-label">Minutes</span><span id="cd-minutes" class="kpi-val">00</span></div>
          <div class="kpi-card"><span class="kpi-label">Seconds</span><span id="cd-seconds" class="kpi-val">00</span></div>
        </div>
        <div class="summary-chips-row">
          <span class="sub-chip">Next Birthday: <strong id="cd-next-date">-</strong></span>
          <span class="sub-chip">Turning: <strong id="cd-turning-age">-</strong></span>
          <span class="sub-chip">Half Birthday: <strong id="cd-half-bday">-</strong></span>
          <span class="sub-chip">10,000 Days: <strong id="cd-10k-days">-</strong></span>
          <span class="sub-chip">1B Seconds: <strong id="cd-1b-sec">-</strong></span>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Year</th><th>Observed Birthday</th><th>Weekday</th><th>Turning Age</th></tr></thead>
          <tbody id="cd-10yr-tbody"></tbody>
        </table>
      </div>"""

    chrono_block = ""
    if page_mode == "chronological":
        chrono_block = """      <div class="stats-mini-grid">
        <div class="stat-item"><span class="stat-item-k">Clinical Y-M-D Format</span><span id="chrono-ymd-line" class="stat-item-v">-</span></div>
        <div class="stat-item"><span class="stat-item-k">Decimal Chronological Age</span><span id="chrono-decimal-age" class="stat-item-v">-</span></div>
        <div class="stat-item"><span class="stat-item-k">Total Months + Days</span><span id="chrono-months-line" class="stat-item-v">-</span></div>
        <div class="stat-item"><span class="stat-item-k">Total Weeks + Days</span><span id="chrono-weeks-line" class="stat-item-v">-</span></div>
      </div>"""

    return f"""    <section id="tool-shell" aria-label="{esc(t['brand_name'])}">
      <div class="dob-input-card">
        <div class="dob-dual-row">
          <div>
            <label class="field-label" for="dob-text-input">{esc(t['lbl_dob_text'])}</label>
            <input id="dob-text-input" class="studio-input" type="text" inputmode="text" autocomplete="bday" placeholder="{esc(t['dob_placeholder'])}" aria-label="{esc(t['lbl_dob_text'])}">
          </div>
          <div>
            <label class="field-label" for="dob-date-input">{esc(t['lbl_dob_date'])}</label>
            <input id="dob-date-input" class="studio-input" type="date" aria-label="{esc(t['lbl_dob_date'])}">
          </div>
          <div class="dob-order-group">
            <div>
              <span class="field-label">{esc(t['lbl_date_order'])}</span>
              <div class="segmented-toggle" role="group" aria-label="{esc(t['lbl_date_order'])}">
                <button id="btn-order-dmy" class="seg-btn is-active" type="button" aria-pressed="true">{esc(t['order_dmy'])}</button>
                <button id="btn-order-mdy" class="seg-btn" type="button" aria-pressed="false">{esc(t['order_mdy'])}</button>
              </div>
            </div>
          </div>
        </div>
        <small id="dob-format-hint" class="field-hint">{esc(t['dob_hint'])}</small>
        <div id="dob-error-box" class="field-error" role="alert" hidden></div>
      </div>

      <div class="pill-row">
        <span class="pill-label">{esc(t['lbl_presets'])}</span>
        <div id="dob-presets" class="pill-group">
          <button class="pill-btn" type="button" data-dob-preset="1990-06-15">{esc(t['preset_1990'])}</button>
          <button class="pill-btn" type="button" data-dob-preset="1995-08-15">{esc(t['preset_1995'])}</button>
          <button class="pill-btn" type="button" data-dob-preset="2000-02-29">{esc(t['preset_2000_leap'])}</button>
          <button class="pill-btn" type="button" data-dob-preset="2005-05-10">{esc(t['preset_2005'])}</button>
          <button class="pill-btn" type="button" data-dob-preset="2010-09-20">{esc(t['preset_2010'])}</button>
        </div>
      </div>

      <div id="age-result-card" class="age-hero-card">
        <div class="age-kpi-grid">
          <div class="kpi-card is-primary">
            <span class="kpi-label">{esc(t['kpi_years'])}</span>
            <span id="res-years" class="kpi-val">0</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">{esc(t['kpi_months'])}</span>
            <span id="res-months" class="kpi-val">0</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">{esc(t['kpi_days'])}</span>
            <span id="res-days" class="kpi-val">0</span>
          </div>
        </div>
        <div class="live-counter-bar">
          <span class="live-counter-label">{esc(t['lbl_live_counter'])}</span>
          <span id="live-tick-counter">{esc(t['live_placeholder'])}</span>
        </div>
        <div class="summary-chips-row">
          <span class="sub-chip">{esc(t['lbl_born_weekday'])}: <strong id="res-weekday">-</strong></span>
          <span class="sub-chip">{esc(t['lbl_next_bday'])}: <strong id="res-next-bday">-</strong></span>
          <span class="sub-chip">{esc(t['lbl_turning'])}: <strong id="res-turning">-</strong></span>
        </div>
      </div>

{exam_block}{countdown_block}{chrono_block}

      <div class="studio-options-grid">
        <div>
          <label class="field-label" for="target-date-input">{esc(t['lbl_target_date'])}</label>
          <div style="display:flex;gap:6px;">
            <input id="target-text-input" class="studio-input" type="text" placeholder="YYYY-MM-DD" aria-label="{esc(t['lbl_target_date'])}">
            <input id="target-date-input" class="studio-input" type="date" aria-label="{esc(t['lbl_target_date'])} picker">
            <button id="btn-target-today" class="btn-ghost" type="button">{esc(t['btn_today'])}</button>
          </div>
        </div>
        <div>
          <label class="field-label" for="birth-time-input">{esc(t['lbl_birth_time'])}</label>
          <input id="birth-time-input" class="studio-input" type="time">
        </div>
        <div>
          <span class="field-label">{esc(t['lbl_leap_rule'])}</span>
          <div class="segmented-toggle" role="group" aria-label="{esc(t['lbl_leap_rule'])}">
            <button id="btn-leap-mar1" class="seg-btn is-active" type="button" aria-pressed="true">{esc(t['leap_mar1'])}</button>
            <button id="btn-leap-feb28" class="seg-btn" type="button" aria-pressed="false">{esc(t['leap_feb28'])}</button>
          </div>
        </div>
      </div>

      <div class="action-bar">
        <div class="action-group">
          <button id="btn-paste-dob" class="btn-ghost" type="button">{esc(t['btn_paste'])}</button>
          <button id="btn-copy-summary" class="btn-primary" type="button">{esc(t['btn_copy_summary'])}</button>
          <button id="btn-download-card" class="btn-secondary" type="button">{esc(t['btn_download_card'])}</button>
        </div>
        <button id="btn-reset-all" class="btn-ghost" type="button">{esc(t['btn_reset'])}</button>
      </div>

      <div id="analytics-bento">
        <div id="bento-tabs" class="bento-tabs" role="tablist">
          <button id="tab-timeline" class="bento-tab is-active" type="button" role="tab" aria-selected="true" data-bento-tab="timeline">{esc(t['tab_timeline'])}</button>
          <button id="tab-milestones" class="bento-tab" type="button" role="tab" aria-selected="false" data-bento-tab="milestones">{esc(t['tab_milestones'])}</button>
          <button id="tab-planets" class="bento-tab" type="button" role="tab" aria-selected="false" data-bento-tab="planets">{esc(t['tab_planets'])}</button>
        </div>

        <div id="panel-timeline" data-bento-panel="timeline" role="tabpanel">
          <div class="stats-mini-grid">
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_total_months'])}</span><span id="stat-total-months" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_total_weeks'])}</span><span id="stat-total-weeks" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_total_days'])}</span><span id="stat-total-days" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_total_hours'])}</span><span id="stat-total-hours" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_total_minutes'])}</span><span id="stat-total-minutes" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_total_seconds'])}</span><span id="stat-total-seconds" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_korean_age'])}</span><span id="stat-korean-age" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_half_bday'])}</span><span id="stat-half-bday" class="stat-item-v">-</span></div>
          </div>
        </div>

        <div id="panel-milestones" data-bento-panel="milestones" role="tabpanel" hidden>
          <div class="stats-mini-grid">
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_western_zodiac'])}</span><span id="stat-western-zodiac" class="stat-item-v">-</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_chinese_zodiac'])}</span><span id="stat-chinese-zodiac" class="stat-item-v">-</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_birthstone'])}</span><span id="stat-birthstone" class="stat-item-v">-</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_generation'])}</span><span id="stat-generation" class="stat-item-v">-</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_days_10k'])}</span><span id="stat-days-10k" class="stat-item-v">-</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_days_15k'])}</span><span id="stat-days-15k" class="stat-item-v">-</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_days_20k'])}</span><span id="stat-days-20k" class="stat-item-v">-</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_billion_sec'])}</span><span id="stat-billion-sec" class="stat-item-v">-</span></div>
          </div>
        </div>

        <div id="panel-planets" data-bento-panel="planets" role="tabpanel" hidden>
          <div class="stats-mini-grid">
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_heartbeats'])}</span><span id="stat-heartbeats" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_breaths'])}</span><span id="stat-breaths" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_sleep_years'])}</span><span id="stat-sleep-years" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_mercury'])}</span><span id="stat-planet-mercury" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_venus'])}</span><span id="stat-planet-venus" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_mars'])}</span><span id="stat-planet-mars" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_jupiter'])}</span><span id="stat-planet-jupiter" class="stat-item-v">0</span></div>
            <div class="stat-item"><span class="stat-item-k">{esc(t['stat_saturn'])}</span><span id="stat-planet-saturn" class="stat-item-v">0</span></div>
          </div>
        </div>
      </div>
    </section>"""


def difference_shell_html(t):
    return f"""    <section id="tool-shell" aria-label="Age Difference Calculator">
      <div class="diff-inputs-grid">
        <div class="diff-person-box">
          <label class="field-label" for="diff-name-a">Person A Name (Optional)</label>
          <input id="diff-name-a" class="studio-input" type="text" placeholder="Person A" style="margin-bottom:8px;">
          <label class="field-label" for="diff-dob-a-text">Person A Date of Birth</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <input id="diff-dob-a-text" class="studio-input" type="text" placeholder="DD/MM/YYYY or YYYY-MM-DD">
            <input id="diff-dob-a-date" class="studio-input" type="date" aria-label="Person A Calendar">
          </div>
        </div>
        <button id="btn-swap-diff" class="btn-ghost" type="button" title="Swap Person A and B">Swap</button>
        <div class="diff-person-box">
          <label class="field-label" for="diff-name-b">Person B Name (Optional)</label>
          <input id="diff-name-b" class="studio-input" type="text" placeholder="Person B" style="margin-bottom:8px;">
          <label class="field-label" for="diff-dob-b-text">Person B Date of Birth</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <input id="diff-dob-b-text" class="studio-input" type="text" placeholder="DD/MM/YYYY or YYYY-MM-DD">
            <input id="diff-dob-b-date" class="studio-input" type="date" aria-label="Person B Calendar">
          </div>
        </div>
      </div>
      <div id="diff-error-box" class="field-error" role="alert" hidden></div>

      <div class="pill-row">
        <span class="pill-label">Quick Compare:</span>
        <div class="pill-group">
          <button class="pill-btn" type="button" data-diff-a="1992-05-14" data-diff-b="1998-11-03">1992 vs 1998</button>
          <button class="pill-btn" type="button" data-diff-a="1965-03-20" data-diff-b="1995-08-15">Parent vs Child</button>
          <button class="pill-btn" type="button" data-diff-a="2000-02-29" data-diff-b="2004-02-29">Leap Year Twins</button>
        </div>
      </div>

      <div class="age-hero-card">
        <div class="age-kpi-grid">
          <div class="kpi-card is-primary"><span class="kpi-label">Years Apart</span><span id="diff-years" class="kpi-val">0</span></div>
          <div class="kpi-card"><span class="kpi-label">Months</span><span id="diff-months" class="kpi-val">0</span></div>
          <div class="kpi-card"><span class="kpi-label">Days</span><span id="diff-days" class="kpi-val">0</span></div>
        </div>
        <div class="live-counter-bar">
          <span class="live-counter-label">Comparison Verdict</span>
          <span id="diff-older-label">Enter both dates of birth above to compare age gap.</span>
        </div>
        <div class="stats-mini-grid" style="margin-top:10px;grid-template-columns:repeat(3,minmax(0,1fr));">
          <div class="stat-item"><span class="stat-item-k">Total Days Apart</span><span id="diff-total-days" class="stat-item-v">-</span></div>
          <div class="stat-item"><span class="stat-item-k">Total Weeks + Days</span><span id="diff-total-weeks" class="stat-item-v">-</span></div>
          <div class="stat-item"><span class="stat-item-k">Total Months + Days</span><span id="diff-total-months" class="stat-item-v">-</span></div>
        </div>
      </div>

      <div class="action-bar">
        <button id="btn-copy-summary" class="btn-primary" type="button">{esc(t['btn_copy_summary'])}</button>
        <button id="btn-reset-all" class="btn-ghost" type="button">{esc(t['btn_reset'])}</button>
      </div>
    </section>"""


def birthyear_shell_html(t):
    return f"""    <section id="tool-shell" aria-label="Birth Year Calculator">
      <div class="studio-options-grid">
        <div>
          <label class="field-label" for="by-age-input">Current Age (Years)</label>
          <input id="by-age-input" class="studio-input" type="number" min="0" max="150" placeholder="e.g. 28">
        </div>
        <div>
          <label class="field-label" for="by-ref-year-input">Reference Year</label>
          <input id="by-ref-year-input" class="studio-input" type="number" min="1800" max="2200" value="2026">
        </div>
        <div>
          <span class="field-label">Birthday Passed This Year?</span>
          <div class="segmented-toggle" role="group" aria-label="Birthday passed yet">
            <button id="btn-passed-yes" class="seg-btn is-active" type="button">Yes (Passed)</button>
            <button id="btn-passed-no" class="seg-btn" type="button">No (Upcoming)</button>
          </div>
        </div>
      </div>

      <div class="age-hero-card">
        <div class="age-kpi-grid">
          <div class="kpi-card is-primary"><span class="kpi-label">Birth Year</span><span id="by-year-out" class="kpi-val">0</span></div>
          <div class="kpi-card"><span class="kpi-label">Generation</span><span id="by-generation-out" class="kpi-val" style="font-size:1.05rem;">-</span></div>
          <div class="kpi-card"><span class="kpi-label">Chinese Zodiac</span><span id="by-zodiac-out" class="kpi-val" style="font-size:1.05rem;">-</span></div>
        </div>
        <div class="live-counter-bar">
          <span class="live-counter-label">Birth Window</span>
          <span id="by-window-out">Enter an age above to see your exact birth year window.</span>
        </div>
      </div>

      <div class="action-bar">
        <button id="btn-copy-summary" class="btn-primary" type="button">{esc(t['btn_copy_summary'])}</button>
        <a class="btn-secondary" href="/if-i-was-born/">If I Was Born in YYYY &rarr; Age</a>
        <div style="min-width:220px;flex:1;max-width:340px;">
          <input id="by-table-filter" class="studio-input" type="search" placeholder="Filter Born in YYYY table (e.g. 1995 or Millennial)" aria-label="Filter birth year table">
        </div>
      </div>

      <div class="table-wrap" style="max-height:360px;overflow-y:auto;">
        <table>
          <thead><tr><th>Birth Year</th><th>Current Age</th><th>Generation</th><th>Chinese Zodiac</th></tr></thead>
          <tbody id="by-table-tbody"></tbody>
        </table>
      </div>
    </section>"""


def ifborn_shell_html(t):
    return f"""    <section id="tool-shell" aria-label="If I Was Born Age Lookup">
      <div class="studio-options-grid">
        <div>
          <label class="field-label" for="ifb-year-input">Birth Year (YYYY)</label>
          <input id="ifb-year-input" class="studio-input" type="number" min="1900" max="2026" placeholder="e.g. 1972 or 2005">
        </div>
        <div>
          <label class="field-label" for="ifb-month-select">Birth Month (Optional)</label>
          <select id="ifb-month-select" class="studio-select">
            <option value="all" selected>Any Month (Show Exact Age Range)</option>
            <option value="1">January</option>
            <option value="2">February</option>
            <option value="3">March</option>
            <option value="4">April</option>
            <option value="5">May</option>
            <option value="6">June</option>
            <option value="7">July</option>
            <option value="8">August</option>
            <option value="9">September</option>
            <option value="10">October</option>
            <option value="11">November</option>
            <option value="12">December</option>
          </select>
        </div>
        <div>
          <label class="field-label" for="ifb-ref-year-input">Check Age In Year</label>
          <input id="ifb-ref-year-input" class="studio-input" type="number" min="1900" max="2200" value="2026">
        </div>
      </div>

      <div class="pill-row">
        <span class="pill-label">Popular Birth Years:</span>
        <div class="pill-group">
          <button class="pill-btn" type="button" data-ifb-preset="1960">Born 1960</button>
          <button class="pill-btn" type="button" data-ifb-preset="1972">Born 1972</button>
          <button class="pill-btn" type="button" data-ifb-preset="1990">Born 1990</button>
          <button class="pill-btn" type="button" data-ifb-preset="1995">Born 1995</button>
          <button class="pill-btn" type="button" data-ifb-preset="2000">Born 2000</button>
          <button class="pill-btn" type="button" data-ifb-preset="2005">Born 2005</button>
          <button class="pill-btn" type="button" data-ifb-preset="2010">Born 2010</button>
        </div>
      </div>

      <div class="age-hero-card">
        <div class="age-kpi-grid">
          <div class="kpi-card is-primary"><span class="kpi-label">Age If Born In Year</span><span id="ifb-age-out" class="kpi-val">-</span></div>
          <div class="kpi-card"><span class="kpi-label">Generation Cohort</span><span id="ifb-gen-out" class="kpi-val" style="font-size:1.05rem;">-</span></div>
          <div class="kpi-card"><span class="kpi-label">Chinese Zodiac</span><span id="ifb-zodiac-out" class="kpi-val" style="font-size:1.05rem;">-</span></div>
        </div>
        <div class="live-counter-bar">
          <span class="live-counter-label">Exact Answer</span>
          <span id="ifb-milestones-out">Enter any birth year above or tap a quick year button to see exact age &amp; milestones.</span>
        </div>
        <div class="stats-mini-grid" style="margin-top:10px;">
          <div class="stat-item"><span class="stat-item-k">Turned / Turns 18</span><span id="ifb-retire-18" class="stat-item-v">-</span></div>
          <div class="stat-item"><span class="stat-item-k">Early Social Security</span><span id="ifb-retire-62" class="stat-item-v">-</span></div>
          <div class="stat-item"><span class="stat-item-k">Full Retirement (FRA)</span><span id="ifb-retire-fra" class="stat-item-v">-</span></div>
          <div class="stat-item"><span class="stat-item-k">RMD Age Rule</span><span id="ifb-retire-rmd" class="stat-item-v">-</span></div>
        </div>
      </div>

      <div class="action-bar">
        <div class="action-group">
          <button id="btn-copy-summary" class="btn-primary" type="button">{esc(t['btn_copy_summary'])}</button>
          <a class="btn-secondary" href="/birth-year-calculator/">Age &rarr; Birth Year Tool</a>
          <button id="btn-reset-all" class="btn-ghost" type="button">{esc(t['btn_reset'])}</button>
        </div>
        <div style="min-width:220px;flex:1;max-width:340px;">
          <input id="ifb-table-filter" class="studio-input" type="search" placeholder="Filter 1940 to 2025 (e.g. 1972 or Gen X)" aria-label="Filter born in year lookup table">
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;margin-top:12px;">
        <div class="table-wrap" style="max-height:330px;overflow-y:auto;">
          <table>
            <thead><tr><th>Birth Month</th><th>Exact Age Today</th><th>Birthday Status</th></tr></thead>
            <tbody id="ifb-month-tbody"></tbody>
          </table>
        </div>
        <div class="table-wrap" style="max-height:330px;overflow-y:auto;">
          <table>
            <thead><tr><th>Birth Year</th><th>Age Range</th><th>Generation</th><th>Full Retirement Age</th></tr></thead>
            <tbody id="ifb-table-tbody"></tbody>
          </table>
        </div>
      </div>
    </section>"""


def pet_shell_html(t):
    return f"""    <section id="tool-shell" aria-label="Pet Age Calculator">
      <div class="studio-options-grid">
        <div>
          <span class="field-label">Pet Species</span>
          <div class="segmented-toggle" role="group" aria-label="Pet species">
            <button id="btn-species-dog" class="seg-btn is-active" type="button">Dog</button>
            <button id="btn-species-cat" class="seg-btn" type="button">Cat</button>
          </div>
        </div>
        <div id="pet-size-wrap">
          <label class="field-label" for="pet-size-select">Dog Adult Weight Class</label>
          <select id="pet-size-select" class="studio-select">
            <option value="small">Small (Under 10 kg / 22 lbs)</option>
            <option value="medium" selected>Medium (10 to 25 kg / 22-55 lbs)</option>
            <option value="large">Large (25 to 45 kg / 55-100 lbs)</option>
            <option value="giant">Giant (Over 45 kg / 100+ lbs)</option>
          </select>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div>
            <label class="field-label" for="pet-years">Years</label>
            <input id="pet-years" class="studio-input" type="number" min="0" max="40" value="3">
          </div>
          <div>
            <label class="field-label" for="pet-months">Months</label>
            <input id="pet-months" class="studio-input" type="number" min="0" max="11" value="0">
          </div>
        </div>
      </div>

      <div class="pill-row">
        <span class="pill-label">Quick Examples:</span>
        <div class="pill-group">
          <button class="pill-btn" type="button" data-pet-species="dog" data-pet-y="0" data-pet-m="6" data-pet-size="medium">Puppy 6m</button>
          <button class="pill-btn" type="button" data-pet-species="dog" data-pet-y="5" data-pet-m="0" data-pet-size="large">Large Dog 5y</button>
          <button class="pill-btn" type="button" data-pet-species="cat" data-pet-y="8" data-pet-m="0">Cat 8y</button>
        </div>
      </div>

      <div class="age-hero-card">
        <div class="age-kpi-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));">
          <div class="kpi-card is-primary"><span class="kpi-label">Human Equivalent Age</span><span id="pet-human-years" class="kpi-val">29 human yrs</span></div>
          <div class="kpi-card"><span class="kpi-label">Veterinary Life Stage</span><span id="pet-life-stage" class="kpi-val">Mature Adult</span></div>
        </div>
        <div class="live-counter-bar">
          <span class="live-counter-label">AVMA / AAHA Curve</span>
          <span id="pet-formula-note">3 years, 0 months (medium dog) converts to about 29 human years.</span>
        </div>
      </div>

      <div class="action-bar">
        <button id="btn-copy-summary" class="btn-primary" type="button">{esc(t['btn_copy_summary'])}</button>
      </div>
    </section>"""


def tally_shell_html():
    return """    <section id="tool-shell" aria-label="Number Counter Studio">
      <div class="action-bar">
        <div id="tally-tabs" class="tally-counter-tabs"></div>
        <div class="action-group">
          <button id="btn-tally-add" class="btn-secondary" type="button">+ New Counter</button>
          <button id="btn-tally-del" class="btn-ghost" type="button">Delete</button>
        </div>
      </div>

      <div class="tally-stage">
        <div class="tally-display-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <input id="tally-name-input" class="studio-input" type="text" value="Counter 1" style="max-width:240px;" aria-label="Counter Name">
            <div class="action-group">
              <button id="btn-tally-undo" class="btn-ghost" type="button" disabled>Undo (Z)</button>
              <button id="btn-tally-reset" class="btn-ghost" type="button">Reset</button>
            </div>
          </div>
          <div id="tally-value" class="tally-big-val">0</div>
          <div class="tally-btn-grid">
            <button id="btn-tally-minus1" class="tally-step-btn" type="button">-1</button>
            <button id="btn-tally-plus1" class="tally-step-btn is-plus" type="button">+1</button>
            <button id="btn-tally-plus5" class="tally-step-btn" type="button">+5</button>
            <button id="btn-tally-plus-step" class="tally-step-btn" type="button">+1</button>
          </div>
        </div>

        <div class="dob-input-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
              <label class="field-label" for="tally-step-input">Custom Step</label>
              <div style="display:flex;gap:6px;">
                <input id="tally-step-input" class="studio-input" type="number" value="1">
                <button id="btn-tally-minus-step" class="btn-ghost" type="button">-1</button>
              </div>
            </div>
            <div>
              <label class="field-label" for="tally-goal-input">Goal Target</label>
              <input id="tally-goal-input" class="studio-input" type="number" min="0" value="100">
            </div>
          </div>

          <div class="goal-track-wrap">
            <div class="goal-track"><div id="tally-goal-fill"></div></div>
            <span id="tally-goal-status" style="font-size:0.84rem;font-weight:700;color:var(--muted);">0 / 100 (0%)</span>
          </div>

          <div class="pill-row">
            <label class="toggle-chip" for="chk-tally-keys"><input id="chk-tally-keys" type="checkbox" checked><span>Space / + / - Shortcuts</span></label>
            <label class="toggle-chip" for="chk-tally-sound"><input id="chk-tally-sound" type="checkbox"><span>Sound Click</span></label>
          </div>

          <div class="action-group">
            <button id="btn-tally-csv" class="btn-primary" type="button">Export .CSV</button>
            <button id="btn-tally-txt" class="btn-ghost" type="button">Export .TXT</button>
          </div>
        </div>
      </div>
    </section>"""


def mobile_sticky_and_toast(t):
    return f"""    <div id="mobile-sticky-bar">
      <span id="sticky-info">{esc(t['sticky_prompt'])}</span>
      <button id="sticky-copy-btn" class="btn-primary" type="button">{esc(t['sticky_copy'])}</button>
    </div>
    <div id="toast" role="status" aria-live="polite" hidden></div>"""


def quick_howto_html(h2, s1_t, s1_p, s2_t, s2_p, s3_t, s3_p):
    return f"""    <section id="quick-howto">
      <h2>{esc(h2)}</h2>
      <div class="steps-grid">
        <div class="step-box">
          <span class="step-num">{esc(s1_t)}</span>
          <p>{esc(s1_p)}</p>
        </div>
        <div class="step-box">
          <span class="step-num">{esc(s2_t)}</span>
          <p>{esc(s2_p)}</p>
        </div>
        <div class="step-box">
          <span class="step-num">{esc(s3_t)}</span>
          <p>{esc(s3_p)}</p>
        </div>
      </div>
    </section>"""


def tool_graph_jsonld(page_url, title, desc, faqs, steps, crumbs):
    graph = [
        {
            "@type": "WebSite",
            "@id": f"{BASE}/#website",
            "url": f"{BASE}/",
            "name": BRAND_NAME,
            "publisher": {"@type": "Person", "name": "Akshay Pimple", "url": "https://akshaypimple8805.github.io/"},
        },
        {
            "@type": "WebPage",
            "@id": f"{page_url}#webpage",
            "url": page_url,
            "name": title,
            "description": desc,
            "dateModified": LAST_UPDATED_ISO,
            "isPartOf": {"@id": f"{BASE}/#website"},
        },
        {
            "@type": "WebApplication",
            "name": BRAND_NAME,
            "url": page_url,
            "applicationCategory": "UtilitiesApplication",
            "operatingSystem": "Any",
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
            "featureList": [
                "Exact Gregorian chronological age in years, months, days, and live 1-second ticking counter",
                "Verified February 29 leap-year borrowing with selectable March 1 vs February 28 anniversary toggle",
                "Flexible DD/MM/YYYY, YYYY-MM-DD, MM/DD/YYYY, and natural month parsing",
                "Local HTML5 Canvas shareable PNG age card download with zero server uploads",
                "Integrated Age Difference, Exam Cutoff Eligibility, Birth Year, Birthday Countdown, Pet Age, and Multi-Tally Counter tools",
            ],
        },
        {
            "@type": "HowTo",
            "name": title,
            "step": [
                {"@type": "HowToStep", "position": i + 1, "name": s_title, "text": s_text}
                for i, (s_title, s_text) in enumerate(steps)
            ],
        },
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": i + 1, "name": name, "item": url}
                for i, (name, url) in enumerate(crumbs)
            ],
        },
        {
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": q,
                    "acceptedAnswer": {"@type": "Answer", "text": a},
                }
                for q, a in faqs
            ],
        },
    ]
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/")


def faq_section_html(h2, faqs):
    items = "\n".join(
        f'      <details class="faq-item"><summary>{esc(q)}</summary><p>{esc(a)}</p></details>'
        for q, a in faqs
    )
    return f"""    <section class="faq-section">
      <h2>{esc(h2)}</h2>
{items}
    </section>"""


def if_born_card_html(code, t):
    if code != "en":
        return ""
    return f"""
      <a class="split-card" href="/if-i-was-born/">
        <div><h3>If I Was Born in YYYY</h3><p>Check how old you are today for any birth year, month, generation, or retirement milestone.</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/age-in-months-days-seconds/">
        <div><h3>Age in Months, Days &amp; Seconds</h3><p>Convert any birth date to see my age in months, my age in days, and live ticking my age in seconds.</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>"""


def render_home_or_locale(code, dir_attr, t):
    page_url = f"{BASE}/" if code == "en" else f"{BASE}/{code}/"
    faqs = [(t[f"q{i}"], t[f"a{i}"]) for i in range(1, 11)]
    steps = [(t["step1_t"], t["step1_p"]), (t["step2_t"], t["step2_p"]), (t["step3_t"], t["step3_p"])]
    crumbs = [(t["brand_name"], page_url)]
    schema_json = tool_graph_jsonld(page_url, t["title"], t["description"], faqs, steps, crumbs)

    return f"""<!DOCTYPE html>
<html lang="{code}" dir="{dir_attr}" data-theme="day">
<head>
{head_common_html(t['title'], t['description'], page_url, is_multilang=True)}
  <script type="application/ld+json">{schema_json}</script>
</head>
<body>
{header_html(active='home', selected_lang=code, t=t, is_tool=True)}
  <main id="main-content" class="container" data-page-mode="studio">
    <section class="hero-section">
      <div class="hero-top">
        <h1>{esc(t['h1'])}</h1>
        <p class="hero-sub">{esc(t['subtitle'])}</p>
      </div>
{dob_studio_shell_html(t, page_mode='studio')}
    </section>

{quick_howto_html(t['howto_h2'], t['step1_t'], t['step1_p'], t['step2_t'], t['step2_p'], t['step3_t'], t['step3_p'])}

    <section class="trust-grid">
      <div class="trust-card"><h3>{esc(t['trust1_t'])}</h3><p>{esc(t['trust1_p'])}</p></div>
      <div class="trust-card"><h3>{esc(t['trust2_t'])}</h3><p>{esc(t['trust2_p'])}</p></div>
      <div class="trust-card"><h3>{esc(t['trust3_t'])}</h3><p>{esc(t['trust3_p'])}</p></div>
    </section>

    <section class="split-cards-grid">
      <a class="split-card" href="/age-difference-calculator/">
        <div><h3>{esc(t['nav_diff'])}</h3><p>{esc(t['card_diff_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/chronological-age-calculator/">
        <div><h3>{esc(t['nav_chrono'])}</h3><p>{esc(t['card_chrono_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/birthday-countdown/">
        <div><h3>{esc(t['nav_bday'])}</h3><p>{esc(t['card_bday_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/birth-year-calculator/">
        <div><h3>{esc(t['nav_birthyear'])}</h3><p>{esc(t['card_birthyear_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/exam-age-calculator/">
        <div><h3>{esc(t['nav_exam'])}</h3><p>{esc(t['card_exam_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/pet-age-calculator/">
        <div><h3>{esc(t['nav_pet'])}</h3><p>{esc(t['card_pet_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/number-counter/">
        <div><h3>{esc(t['nav_tally'])}</h3><p>{esc(t['card_tally_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>{if_born_card_html(code, t)}
    </section>

    <article class="article-wrap">
      <p>{esc(t['intro_p'])}</p>

      <h2>{esc(t['art_s1_h2'])}</h2>
      <p>{esc(t['art_s1_p1'])}</p>
      <p>{esc(t['art_s1_p2'])}</p>

      <h2>{esc(t['art_s2_h2'])}</h2>
      <p>{esc(t['art_s2_p1'])}</p>
      <p>{esc(t['art_s2_p2'])}</p>

      <h2>{esc(t['art_s3_h2'])}</h2>
      <p>{esc(t['art_s3_p1'])}</p>
      <p>{esc(t['art_s3_p2'])}</p>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{esc(t['tbl_h_metric'])}</th>
              <th>{esc(t['tbl_h_rule'])}</th>
              <th>{esc(t['tbl_h_best'])}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>{esc(t['tbl_m1_name'])}</strong></td><td>{esc(t['tbl_m1_rule'])}</td><td>{esc(t['tbl_m1_best'])}</td></tr>
            <tr><td><strong>{esc(t['tbl_m2_name'])}</strong></td><td>{esc(t['tbl_m2_rule'])}</td><td>{esc(t['tbl_m2_best'])}</td></tr>
            <tr><td><strong>{esc(t['tbl_m3_name'])}</strong></td><td>{esc(t['tbl_m3_rule'])}</td><td>{esc(t['tbl_m3_best'])}</td></tr>
            <tr><td><strong>{esc(t['tbl_m4_name'])}</strong></td><td>{esc(t['tbl_m4_rule'])}</td><td>{esc(t['tbl_m4_best'])}</td></tr>
            <tr><td><strong>{esc(t['tbl_m5_name'])}</strong></td><td>{esc(t['tbl_m5_rule'])}</td><td>{esc(t['tbl_m5_best'])}</td></tr>
          </tbody>
        </table>
      </div>

      <h2>{esc(t['art_s4_h2'])}</h2>
      <p>{esc(t['art_s4_p1'])}</p>
      <p>{esc(t['art_s4_p2'])}</p>

      <h2>{esc(t['art_s5_h2'])}</h2>
      <p>{esc(t['art_s5_p1'])}</p>
      <p>{esc(t['art_s5_p2'])}</p>
    </article>

{faq_section_html(t['faq_h2'], faqs)}
{mobile_sticky_and_toast(t)}
  </main>
{footer_html(t)}
{i18n_data_html(t)}
  <script src="/assets/js/dob-engine.js?v={ASSET_VER}" defer></script>
  <script src="/assets/js/dob-ui.js?v={ASSET_VER}" defer></script>
  <script>if("serviceWorker"in navigator){{window.addEventListener("load",function(){{navigator.serviceWorker.register("/sw.js").catch(function(){{}});}});}}</script>
</body>
</html>
"""


def render_split_page(spec, en_t):
    slug = spec["slug"]
    page_mode = spec["page_mode"]
    page_url = f"{BASE}/{slug}/"
    steps = [
        (spec["step1_t"], spec["step1_p"]),
        (spec["step2_t"], spec["step2_p"]),
        (spec["step3_t"], spec["step3_p"]),
    ]
    crumbs = [(BRAND_NAME, f"{BASE}/"), (spec["h1"], page_url)]
    schema_json = tool_graph_jsonld(page_url, spec["title"], spec["description"], spec["faqs"], steps, crumbs)

    if page_mode == "difference":
        shell = difference_shell_html(en_t)
    elif page_mode == "birthyear":
        shell = birthyear_shell_html(en_t)
    elif page_mode == "ifborn":
        shell = ifborn_shell_html(en_t)
    elif page_mode == "pet":
        shell = pet_shell_html(en_t)
    elif page_mode == "tally":
        shell = tally_shell_html()
    else:
        shell = dob_studio_shell_html(en_t, page_mode=page_mode)

    sections_html = []
    for sec in spec["sections"]:
        sections_html.append(f'      <h2>{esc(sec["h2"])}</h2>')
        for p in sec["paragraphs"]:
            sections_html.append(f"      <p>{esc(p)}</p>")
        if "table" in sec:
            tbl = sec["table"]
            ths = "".join(f"<th>{esc(h)}</th>" for h in tbl["headers"])
            trs = "\n".join(
                "            <tr>" + "".join(f"<td>{esc(c)}</td>" for c in row) + "</tr>"
                for row in tbl["rows"]
            )
            sections_html.append(
                f'      <div class="table-wrap">\n        <table>\n          <thead><tr>{ths}</tr></thead>\n          <tbody>\n{trs}\n          </tbody>\n        </table>\n      </div>'
            )

    return f"""<!DOCTYPE html>
<html lang="en" dir="ltr" data-theme="day">
<head>
{head_common_html(spec['title'], spec['description'], page_url, is_multilang=False)}
  <script type="application/ld+json">{schema_json}</script>
</head>
<body>
{header_html(active=page_mode, selected_lang='en', t=en_t, is_tool=True)}
  <main id="main-content" class="container" data-page-mode="{page_mode}">
    <section class="hero-section">
      <div class="hero-top">
        <h1>{esc(spec['h1'])}</h1>
        <p class="hero-sub">{esc(spec['subtitle'])}</p>
      </div>
{shell}
    </section>

{quick_howto_html(spec['howto_h2'], spec['step1_t'], spec['step1_p'], spec['step2_t'], spec['step2_p'], spec['step3_t'], spec['step3_p'])}

    <article class="article-wrap">
      <p>{esc(spec['intro_p'])}</p>
{chr(10).join(sections_html)}
    </article>

{faq_section_html(spec.get('faq_h2') or f"Frequently Asked Questions: {en_t[spec['nav_key']]}", spec['faqs'])}
{mobile_sticky_and_toast(en_t)}
  </main>
{footer_html(en_t)}
{i18n_data_html(en_t)}
  <script src="/assets/js/dob-engine.js?v={ASSET_VER}" defer></script>
  <script src="/assets/js/dob-ui.js?v={ASSET_VER}" defer></script>
  <script>if("serviceWorker"in navigator){{window.addEventListener("load",function(){{navigator.serviceWorker.register("/sw.js").catch(function(){{}});}});}}</script>
</body>
</html>
"""


def render_legal_page(spec, en_t):
    slug = spec["slug"]
    page_url = f"{BASE}/{slug}/"
    graph = []
    if slug == "about":
        graph.append({
            "@type": "AboutPage",
            "name": spec["title"],
            "url": page_url,
            "dateModified": LAST_UPDATED_ISO,
        })
        graph.append({
            "@type": "Person",
            "name": "Akshay Pimple",
            "url": "https://akshaypimple8805.github.io/",
            "sameAs": ["https://github.com/akshaypimple8805", "https://akshaypimple8805.github.io/"],
            "jobTitle": "Independent Software Engineer",
        })
        graph.append({
            "@type": "Organization",
            "name": BRAND_NAME,
            "url": f"{BASE}/",
            "logo": f"{BASE}/assets/img/icon-512.png",
        })
    else:
        graph.append({
            "@type": "WebPage",
            "name": spec["title"],
            "url": page_url,
            "dateModified": LAST_UPDATED_ISO,
        })
    graph.append({
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": BRAND_NAME, "item": f"{BASE}/"},
            {"@type": "ListItem", "position": 2, "name": spec["title"], "item": page_url},
        ],
    })
    schema_json = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/")

    contact_script = ""
    if slug == "contact":
        contact_script = f"""  <script>
    (function(){{
      var copyBtn=document.getElementById("btn-copy-email");
      var copyStat=document.getElementById("copy-email-status");
      if(copyBtn){{
        copyBtn.addEventListener("click",function(){{
          if(navigator.clipboard&&navigator.clipboard.writeText){{
            navigator.clipboard.writeText("{CONTACT_EMAIL}").then(function(){{
              if(copyStat)copyStat.textContent="Copied {CONTACT_EMAIL} to clipboard.";
            }});
          }}
        }});
      }}
      var form=document.getElementById("contact-form");
      var stat=document.getElementById("cf-status");
      if(form){{
        form.addEventListener("submit",function(e){{
          e.preventDefault();
          var n=(document.getElementById("cf-name").value||"").trim();
          var tp=(document.getElementById("cf-topic").value||"Feedback").trim();
          var m=(document.getElementById("cf-msg").value||"").trim();
          var subj=encodeURIComponent("[DOBCalculator] "+tp+" from "+n);
          var body=encodeURIComponent("Name: "+n+"\\nTopic: "+tp+"\\n\\n"+m);
          if(stat)stat.textContent="Opening your email client to send to {CONTACT_EMAIL}...";
          window.location.href="mailto:{CONTACT_EMAIL}?subject="+subj+"&body="+body;
        }});
      }}
    }})();
  </script>"""

    return f"""<!DOCTYPE html>
<html lang="en" dir="ltr" data-theme="day">
<head>
{head_common_html(spec['title'], spec['description'], page_url, is_multilang=False)}
  <script type="application/ld+json">{schema_json}</script>
</head>
<body>
{header_html(active=slug, selected_lang='en', t=en_t, is_tool=False)}
  <main id="main-content" class="container legal-main" data-page-mode="legal">
{spec['body']}
  </main>
{footer_html(en_t)}
{contact_script}
  <script src="/assets/js/dob-engine.js?v={ASSET_VER}" defer></script>
  <script src="/assets/js/dob-ui.js?v={ASSET_VER}" defer></script>
  <script>if("serviceWorker"in navigator){{window.addEventListener("load",function(){{navigator.serviceWorker.register("/sw.js").catch(function(){{}});}});}}</script>
</body>
</html>
"""


def render_sw_js():
    return f"""const CACHE_NAME = "dobcalc-{ASSET_VER}";
const PRECACHE = [
  "/",
  "/styles.css?v={ASSET_VER}",
  "/assets/js/dob-engine.js?v={ASSET_VER}",
  "/assets/js/dob-ui.js?v={ASSET_VER}",
  "/manifest.webmanifest"
];

self.addEventListener("install", (event) => {{
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
}});

self.addEventListener("activate", (event) => {{
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
}});

self.addEventListener("fetch", (event) => {{
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isVersionedAsset =
    url.search.includes("v=") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".webmanifest");

  if (isVersionedAsset && event.request.mode !== "navigate") {{
    event.respondWith(
      caches.match(event.request).then((cached) => {{
        if (cached) return cached;
        return fetch(event.request).then((res) => {{
          if (res && res.status === 200) {{
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }}
          return res;
        }});
      }})
    );
    return;
  }}

  event.respondWith(
    fetch(event.request)
      .then((res) => {{
        if (res && res.status === 200) {{
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }}
        return res;
      }})
      .catch(() => caches.match(event.request))
  );
}});
"""


def render_root_infra(urls):
    write_file("CNAME", "dobcalculator.maharashtraboardsolutions.net\n")
    write_file("ads.txt", f"google.com, {ADSENSE_PUB}, DIRECT, f08c47fec0942fa0\n")
    write_file(
        "robots.txt",
        "\n".join([
            "User-agent: *",
            "Allow: /",
            "",
            "User-agent: GPTBot",
            "Allow: /",
            "",
            "User-agent: OAI-SearchBot",
            "Allow: /",
            "",
            "User-agent: ChatGPT-User",
            "Allow: /",
            "",
            "User-agent: PerplexityBot",
            "Allow: /",
            "",
            "User-agent: ClaudeBot",
            "Allow: /",
            "",
            "User-agent: Google-Extended",
            "Allow: /",
            "",
            "User-agent: Applebot-Extended",
            "Allow: /",
            "",
            f"Sitemap: {BASE}/sitemap.xml",
            "",
        ]),
    )
    write_file(
        "llms.txt",
        f"""# {BRAND_NAME} ({BASE}/)

> 100% client-side Gregorian DOB calculator, 1-second live age counter, Feb 29 leap-year verified age studio, and 7 specialized age & tally tools in 74 languages.

## Core Tools
- [DOB Calculator & Live Age Counter]({BASE}/): Exact years, months, days, 1-second ticking live age counter, DD/MM/YYYY + YYYY-MM-DD + MM/DD/YYYY input, zodiac, planetary ages, and PNG age card download.
- [Age Difference Calculator]({BASE}/age-difference-calculator/): Compare two birth dates side by side in years, months, days, weeks, and total days.
- [Chronological Age Calculator]({BASE}/chronological-age-calculator/): Clinical and school testing DOB + assessment date format in Y-M-D, total months, and decimal years.
- [Birthday Countdown]({BASE}/birthday-countdown/): 1-second live countdown, half birthday, 10,000-day and 1B-second milestones, and 10-year weekday schedule.
- [Birth Year Calculator]({BASE}/birth-year-calculator/): Reverse age-to-birth-year lookup with interactive 1940 to 2025 birth year table.
- [How Old Am I If I Was Born in YYYY?]({BASE}/if-i-was-born/): Instant birth-year-to-age lookup with month-by-month status and SSA/Medicare/RMD retirement milestones.
- [Age in Months, Days & Seconds Calculator]({BASE}/age-in-months-days-seconds/): Live breakdown for my age in months, my age in days, my age in seconds, 10,000-day anniversaries, and 1 billion seconds.
- [Exam Age Calculator]({BASE}/exam-age-calculator/): Cutoff eligibility checker for Jan 1, Jul 1, and Aug 1 with UPSC, SSC, and NDA presets.
- [Pet Age Calculator]({BASE}/pet-age-calculator/): Weight-adjusted dog and cat human-years converter using AVMA/AAHA veterinary curves.
- [Number Counter]({BASE}/number-counter/): Multi-counter tally clicker with +1/-1/+5, Spacebar shortcuts, goal bar, optional WebAudio click, and CSV/TXT export.

## Trust & Legal
- Creator: Akshay Pimple (https://akshaypimple8805.github.io/)
- Contact: {CONTACT_EMAIL}
- Privacy: Zero server uploads; all calculations and PNG canvas renders run strictly inside browser RAM.
""",
    )
    write_file("sw.js", render_sw_js())

    sm_entries = []
    for u in urls:
        prio = "1.0" if u == f"{BASE}/" else ("0.9" if any(s in u for s in SPLIT_PAGES) else ("0.4" if any(s in u for s in LEGAL_PAGES) else "0.8"))
        sm_entries.append(f"  <url>\n    <loc>{u}</loc>\n    <lastmod>{LAST_UPDATED_ISO}</lastmod>\n    <priority>{prio}</priority>\n  </url>")
    write_file(
        "sitemap.xml",
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(sm_entries)
        + "\n</urlset>\n",
    )


def main():
    parser = argparse.ArgumentParser(description="Build DOBCalculator static site")
    parser.add_argument("--en-only", action="store_true", help="Skip non-English lang/*.json folders even if present")
    args = parser.parse_args()

    en_data = load_json(ROOT / "lang" / "en.json")
    built_urls = []

    home_html = render_home_or_locale("en", "ltr", en_data)
    sanity_check_text(home_html, "index.html", is_html=True)
    write_file("index.html", home_html)
    built_urls.append(f"{BASE}/")

    rendered_locales = 1
    if not args.en_only:
        for code, _, _, is_rtl in WC_LANGUAGES:
            if code == "en":
                continue
            lp = ROOT / "lang" / f"{code}.json"
            if not lp.exists():
                continue
            ldata = load_json(lp)
            merged = dict(en_data)
            merged.update({k: v for k, v in ldata.items() if isinstance(v, str) and v.strip()})
            if any(k not in ldata for k in en_data):
                continue
            dir_attr = "rtl" if (is_rtl or code in RTL_CODES) else "ltr"
            lhtml = render_home_or_locale(code, dir_attr, merged)
            sanity_check_text(lhtml, f"{code}/index.html", is_html=True)
            write_file(f"{code}/index.html", lhtml)
            built_urls.append(f"{BASE}/{code}/")
            rendered_locales += 1

    for slug, spec in SPLIT_PAGES.items():
        shtml = render_split_page(spec, en_data)
        sanity_check_text(shtml, f"{slug}/index.html", is_html=True)
        write_file(f"{slug}/index.html", shtml)
        built_urls.append(f"{BASE}/{slug}/")

    for slug, spec in LEGAL_PAGES.items():
        lhtml = render_legal_page(spec, en_data)
        sanity_check_text(lhtml, f"{slug}/index.html", is_html=True)
        write_file(f"{slug}/index.html", lhtml)
        built_urls.append(f"{BASE}/{slug}/")

    render_root_infra(built_urls)
    print(f"BUILD_SUCCESS locales={rendered_locales} splits={len(SPLIT_PAGES)} legals={len(LEGAL_PAGES)} total_urls={len(built_urls)} asset_ver={ASSET_VER}")


if __name__ == "__main__":
    main()
