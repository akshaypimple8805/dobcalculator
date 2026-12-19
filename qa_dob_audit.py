#!/usr/bin/env python3
"""Comprehensive QA audit script for DOBCalculator (dobcalculator.maharashtraboardsolutions.net)."""

import argparse
import hashlib
import html as html_lib
import json
import re
import sys
from pathlib import Path
from xml.etree import ElementTree as ET

SITE = Path(__file__).resolve().parent
ROOT = SITE.parent
BASE = "https://dobcalculator.maharashtraboardsolutions.net"

sys.path.insert(0, str(ROOT / "templates"))
import translate_template as tt  # noqa: E402

tt.COMPLEX_LANGS.update({"hi", "mr"})
tt.SCRIPT_HINTS.update({"hi": "Hindi (हिन्दी)", "mr": "Marathi (मराठी)"})
tt.NON_LATIN_BANDS.update({"hi": [(0x0900, 0x097F)], "mr": [(0x0900, 0x097F)]})

WC_LANGUAGES = list(tt.LANGUAGES) + [
    ("hi", "hi", "हिन्दी", False),
    ("mr", "mr", "मराठी", False),
]

RTL_CODES = {"ar", "fa", "he", "ur", "ps"}

SHARED_IDS = [
    "site-header", "nav-toggle", "main-nav", "nav-start-btn",
    "lang-switcher", "theme-toggle", "icon-sun", "icon-moon",
]

HOME_REQUIRED_IDS = SHARED_IDS + [
    "main-content", "tool-shell", "dob-text-input", "dob-date-input", "dob-format-hint",
    "btn-order-dmy", "btn-order-mdy", "dob-presets", "age-result-card",
    "res-years", "res-months", "res-days", "live-tick-counter",
    "res-weekday", "res-next-bday", "res-turning",
    "target-text-input", "target-date-input", "btn-target-today", "birth-time-input",
    "btn-leap-mar1", "btn-leap-feb28", "btn-paste-dob", "btn-copy-summary",
    "btn-download-card", "btn-reset-all", "analytics-bento", "bento-tabs",
    "tab-timeline", "tab-milestones", "tab-planets",
    "panel-timeline", "panel-milestones", "panel-planets",
    "mobile-sticky-bar", "sticky-info", "sticky-copy-btn", "i18n-data", "toast",
]

SPLIT_MODES = {
    "age-difference-calculator": ("difference", SHARED_IDS + [
        "main-content", "tool-shell", "diff-dob-a-text", "diff-dob-a-date",
        "diff-dob-b-text", "diff-dob-b-date", "btn-swap-diff",
        "diff-years", "diff-months", "diff-days", "diff-older-label",
        "btn-copy-summary", "btn-reset-all", "mobile-sticky-bar", "toast",
    ]),
    "chronological-age-calculator": ("chronological", HOME_REQUIRED_IDS + [
        "chrono-ymd-line", "chrono-decimal-age", "chrono-months-line", "chrono-weeks-line",
    ]),
    "birthday-countdown": ("countdown", HOME_REQUIRED_IDS + [
        "cd-days", "cd-hours", "cd-minutes", "cd-seconds", "cd-10yr-tbody",
    ]),
    "birth-year-calculator": ("birthyear", SHARED_IDS + [
        "main-content", "tool-shell", "by-age-input", "by-ref-year-input",
        "btn-passed-yes", "btn-passed-no", "by-year-out", "by-window-out",
        "by-table-filter", "by-table-tbody", "mobile-sticky-bar", "toast",
    ]),
    "if-i-was-born": ("ifborn", SHARED_IDS + [
        "main-content", "tool-shell", "ifb-year-input", "ifb-month-select",
        "ifb-ref-year-input", "ifb-age-out", "ifb-gen-out", "ifb-zodiac-out",
        "ifb-milestones-out", "ifb-retire-18", "ifb-retire-62", "ifb-retire-fra",
        "ifb-retire-rmd", "ifb-month-tbody", "ifb-table-filter", "ifb-table-tbody",
        "btn-copy-summary", "btn-reset-all", "mobile-sticky-bar", "toast",
    ]),
    "exam-age-calculator": ("exam", HOME_REQUIRED_IDS + [
        "exam-cutoff-input", "exam-min-years", "exam-max-years",
        "exam-verdict-card", "exam-verdict-badge", "exam-verdict-text",
    ]),
    "pet-age-calculator": ("pet", SHARED_IDS + [
        "main-content", "tool-shell", "btn-species-dog", "btn-species-cat",
        "pet-size-select", "pet-years", "pet-months",
        "pet-human-years", "pet-life-stage", "mobile-sticky-bar", "toast",
    ]),
    "number-counter": ("tally", SHARED_IDS + [
        "main-content", "tool-shell", "tally-tabs", "btn-tally-add",
        "tally-value", "btn-tally-plus1", "btn-tally-minus1", "btn-tally-plus5",
        "tally-step-input", "tally-goal-input", "tally-goal-fill",
        "chk-tally-keys", "chk-tally-sound", "btn-tally-undo", "btn-tally-reset",
        "btn-tally-csv", "btn-tally-txt", "mobile-sticky-bar", "toast",
    ]),
    "age-in-months-days-seconds": ("studio", HOME_REQUIRED_IDS),
}

LEGAL_SLUGS = {"about", "contact", "privacy-policy", "disclaimer", "terms"}

REQUIRED_USER_PHRASES = (
    "dob calculator",
    "date of birth calculator",
    "age calculator",
    "age counter",
    "count my age",
    "what is my age",
    "what is my age today",
    "what is my age now",
    "what is my age calculator",
    "what is my current age",
    "how old am i",
    "how old are you",
    "how old am i now",
    "how old am i if i was born",
    "age finder",
    "my age in months",
    "my age in days",
    "my age in seconds",
)

I18N_REQUIRED_KEYS = (
    "live_placeholder", "sticky_prompt", "msg_enter_dob",
    "toast_copied", "toast_copy_err", "toast_pasted", "toast_paste_err",
    "toast_reset", "toast_card_saved",
)


def compute_asset_version():
    h = hashlib.sha256()
    for rel in ("styles.css", "assets/js/dob-engine.js", "assets/js/dob-ui.js"):
        p = SITE / rel
        if p.exists():
            h.update(p.read_bytes())
    return h.hexdigest()[:8]


def strip_tags(txt):
    t = re.sub(r"<script[\s\S]*?</script>", " ", txt, flags=re.I)
    t = re.sub(r"<style[\s\S]*?</style>", " ", t, flags=re.I)
    t = re.sub(r"<!--[\s\S]*?-->", " ", t)
    t = re.sub(r"<[^>]+>", " ", t)
    return html_lib.unescape(re.sub(r"\s+", " ", t)).strip()


def has_id(html_text, dom_id):
    return bool(re.search(rf'\bid=["\']{re.escape(dom_id)}["\']', html_text))


def main():
    parser = argparse.ArgumentParser(description="QA audit for DOBCalculator")
    parser.add_argument("--skip-locales", action="store_true", help="Skip validation of non-English locale JSONs")
    args = parser.parse_args()

    errors = []

    if len(WC_LANGUAGES) != 74:
        errors.append(f"BAD_WC_LANGUAGES_COUNT:{len(WC_LANGUAGES)}")

    required_root = [
        "CNAME", "ads.txt", "robots.txt", "llms.txt", "manifest.webmanifest", "sw.js", "sitemap.xml",
        "favicon.svg", "favicon.ico",
        "assets/img/favicon-16x16.png", "assets/img/favicon-32x32.png",
        "assets/img/apple-touch-icon.png", "assets/img/icon-192.png", "assets/img/icon-512.png",
        "assets/img/og-image.png",
        "styles.css", "assets/js/dob-engine.js", "assets/js/dob-ui.js", "lang/en.json",
    ]
    for fn in required_root:
        p = SITE / fn
        if not p.exists() or p.stat().st_size == 0:
            errors.append(f"MISSING_ROOT:{fn}")

    cname = (SITE / "CNAME").read_text(encoding="utf-8").strip() if (SITE / "CNAME").exists() else ""
    if cname != "dobcalculator.maharashtraboardsolutions.net":
        errors.append(f"BAD_CNAME:{cname}")

    ads_txt = (SITE / "ads.txt").read_text(encoding="utf-8").strip() if (SITE / "ads.txt").exists() else ""
    if ads_txt != "google.com, pub-9331729140178091, DIRECT, f08c47fec0942fa0":
        errors.append(f"BAD_ADS_TXT:{ads_txt}")

    robots_txt = (SITE / "robots.txt").read_text(encoding="utf-8") if (SITE / "robots.txt").exists() else ""
    for bot in ("GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "Google-Extended", "Applebot-Extended"):
        if bot not in robots_txt:
            errors.append(f"ROBOTS_MISSING_BOT:{bot}")

    asset_ver = compute_asset_version()
    sw_txt = (SITE / "sw.js").read_text(encoding="utf-8") if (SITE / "sw.js").exists() else ""
    if f"dobcalc-{asset_ver}" not in sw_txt or f"?v={asset_ver}" not in sw_txt:
        errors.append(f"SW_HASH_MISMATCH:expected={asset_ver}")

    css_txt = (SITE / "styles.css").read_text(encoding="utf-8") if (SITE / "styles.css").exists() else ""
    if "fonts.googleapis.com" in css_txt or "fonts.gstatic.com" in css_txt:
        errors.append("EXTERNAL_FONT_CDN_IN_CSS")
    if re.search(r"#nav-start-btn\s*\{\s*display\s*:\s*none", css_txt):
        errors.append("MOBILE_START_BTN_HIDDEN_IN_CSS")
    if "line-clamp" in css_txt:
        errors.append("FORBIDDEN_LINE_CLAMP_TRUNCATION_IN_CSS")

    ui_js_txt = (SITE / "assets/js/dob-ui.js").read_text(encoding="utf-8") if (SITE / "assets/js/dob-ui.js").exists() else ""
    if "nav-start-btn" not in ui_js_txt or "focusToolWorkspace" not in ui_js_txt:
        errors.append("START_BTN_HANDLER_MISSING_IN_JS")

    en = json.loads((SITE / "lang" / "en.json").read_text(encoding="utf-8"))
    en_plain = {k: tt.plain(v) for k, v in en.items()}
    tech_re = tt.build_preserve_regex(
        en_plain,
        extra_tokens=(
            "DOBCalculator", "DOB", "DD/MM/YYYY", "YYYY-MM-DD", "MM/DD/YYYY",
            "PNG", "CSV", "TXT", "UPSC", "SSC", "NDA", "CGL", "AVMA", "AAHA",
            "Akshay Pimple", "Feb", "Mar", "Aug", "localStorage", "WebAudio",
        ),
    )

    for k, v in en.items():
        if "\u2014" in v or "--" in v or "Direct Answer:" in v or "Maharashtra, India" in v:
            errors.append(f"BANNED_TEXT_EN_JSON:{k}")

    present_langs = 0
    for code, *_ in WC_LANGUAGES:
        jp = SITE / "lang" / f"{code}.json"
        if not jp.exists():
            continue
        present_langs += 1
        if code == "en" or args.skip_locales:
            continue
        data = json.loads(jp.read_text(encoding="utf-8"))
        missing = [k for k in en if k not in data]
        bad = []
        for k in en:
            if k not in data:
                continue
            v = data[k]
            if k == "brand_name" and isinstance(v, str) and v.strip():
                continue
            if not tt.is_key_valid(code, k, v, en_plain, tech_re=tech_re):
                bad.append((k, tt.has_contamination(code, v, tech_re=tech_re) or "invalid"))
        if missing or bad:
            errors.append(f"BAD_LOCALE_JSON:{code}:missing={len(missing)}:bad={bad[:5]}")

    htmls = sorted(SITE.rglob("index.html"))
    if not (SITE / "index.html").exists():
        errors.append("MISSING_HOME_HTML")
    for slug in SPLIT_MODES:
        if not (SITE / slug / "index.html").exists():
            errors.append(f"MISSING_SPLIT:{slug}")
    for slug in LEGAL_SLUGS:
        if not (SITE / slug / "index.html").exists():
            errors.append(f"MISSING_LEGAL:{slug}")

    html_urls = set()
    home_words = 0
    split_words = {}

    for hp in htmls:
        rel = hp.relative_to(SITE).as_posix()
        folder = "" if rel == "index.html" else rel[: -len("/index.html")]
        page_url = f"{BASE}/" if folder == "" else f"{BASE}/{folder}/"
        html_urls.add(page_url)

        txt = hp.read_text(encoding="utf-8")
        plain = strip_tags(txt)
        plain_lower = plain.lower()

        if 'href="#"' in txt:
            errors.append(f"DEAD_HREF:{rel}")
        if "../" in txt:
            errors.append(f"RELATIVE_DOTDOT_PATH:{rel}")
        if "\u2014" in txt or "Direct Answer:" in txt or "Maharashtra, India" in txt:
            errors.append(f"BANNED_TEXT:{rel}")
        if "--" in plain:
            errors.append(f"DOUBLE_HYPHEN_PROSE:{rel}")
        if "fonts.googleapis.com" in txt or "fonts.gstatic.com" in txt:
            errors.append(f"EXTERNAL_FONT_CDN:{rel}")
        if "oMStCj0zk7dWoqtt4HiTJuTRxqi1zZ3og45bGlebfhA" not in txt:
            errors.append(f"MISSING_GSC_META:{rel}")
        if "ca-pub-9331729140178091" not in txt:
            errors.append(f"MISSING_ADSENSE:{rel}")
        for tok in ("__VER__", "TODO", "FIXME", "pub-XXXXXXXXXXXXXXXX"):
            if tok in txt:
                errors.append(f"PLACEHOLDER_TOKEN:{rel}:{tok}")
        if re.search(r"\{\{[A-Za-z0-9_.-]+\}\}", txt):
            errors.append(f"PLACEHOLDER_TOKEN:{rel}:mustache")
        if "&amp;amp;" in txt:
            errors.append(f"DOUBLE_ESCAPE:{rel}")
        if 'data-theme="day"' not in txt:
            errors.append(f"NO_DAY_THEME_DEFAULT:{rel}")
        if 'class="author-strip"' in txt:
            errors.append(f"FORBIDDEN_AUTHOR_STRIP:{rel}")

        m_dir = re.search(r'<html\s+lang="([^"]+)"\s+dir="([^"]+)"', txt)
        if not m_dir:
            errors.append(f"MISSING_HTML_LANG_DIR:{rel}")
        else:
            expected_dir = "rtl" if folder in RTL_CODES else "ltr"
            if m_dir.group(2) != expected_dir:
                errors.append(f"WRONG_DIR:{rel}:got={m_dir.group(2)}:expected={expected_dir}")

        if f'<link rel="canonical" href="{page_url}">' not in txt:
            errors.append(f"BAD_CANONICAL:{rel}")
        for icon in (
            "/favicon.svg", "/favicon.ico", "/assets/img/favicon-32x32.png",
            "/assets/img/favicon-16x16.png", "/assets/img/apple-touch-icon.png",
            "/manifest.webmanifest", "/assets/img/og-image.png",
        ):
            if icon not in txt:
                errors.append(f"MISSING_ICON_OR_OG_REF:{rel}:{icon}")

        for asset in (
            f"styles.css?v={asset_ver}",
            f"assets/js/dob-engine.js?v={asset_ver}",
            f"assets/js/dob-ui.js?v={asset_ver}",
        ):
            if asset not in txt:
                errors.append(f"MISSING_CACHE_BUST:{rel}:{asset}")

        for href in re.findall(r'(?:href|src)="(/[^"#?]*)"', txt):
            if href == "/":
                target = SITE / "index.html"
            elif href.endswith("/"):
                target = SITE / href.strip("/") / "index.html"
            else:
                target = SITE / href.lstrip("/")
            if not target.exists():
                errors.append(f"BROKEN_LOCAL_REF:{rel}:{href}")

        ld_matches = re.findall(r'<script type="application/ld\+json">([\s\S]*?)</script>', txt)
        if not ld_matches:
            errors.append(f"MISSING_JSONLD:{rel}")
            graph = []
        else:
            try:
                schema = json.loads(ld_matches[0])
                graph = schema.get("@graph", [])
                if not graph:
                    errors.append(f"EMPTY_JSONLD_GRAPH:{rel}")
                if "AggregateRating" in ld_matches[0] or "reviewCount" in ld_matches[0]:
                    errors.append(f"FAKE_RATING_SCHEMA:{rel}")
            except Exception as exc:
                errors.append(f"INVALID_JSONLD:{rel}:{exc}")
                graph = []

        opt_count = len(re.findall(r'<option value="[^"]+"', txt.split('id="lang-switcher"')[1].split("</select>")[0])) if 'id="lang-switcher"' in txt else 0
        if opt_count != len(WC_LANGUAGES):
            errors.append(f"LANG_SWITCHER_COUNT:{rel}:{opt_count}")

        is_home_or_locale = folder == "" or any(c == folder for c, *_ in WC_LANGUAGES)
        if is_home_or_locale:
            hreflang_cnt = len(re.findall(r'<link rel="alternate" hreflang="', txt))
            if hreflang_cnt != len(WC_LANGUAGES) + 1:
                errors.append(f"HREFLANG_COUNT:{rel}:{hreflang_cnt}")
            for req_id in HOME_REQUIRED_IDS:
                if not has_id(txt, req_id):
                    errors.append(f"MISSING_HOME_ID:{rel}:{req_id}")
            if 'data-page-mode="studio"' not in txt:
                errors.append(f"BAD_PAGE_MODE:{rel}")
            if folder == "":
                home_words = len(plain.split())
                if home_words < 1700:
                    errors.append(f"THIN_HOME_WORD_COUNT:{home_words}")
                for phrase in REQUIRED_USER_PHRASES:
                    if phrase not in plain_lower:
                        errors.append(f"MISSING_USER_PHRASE_HOME:{phrase}")
        elif folder in SPLIT_MODES:
            exp_mode, req_ids = SPLIT_MODES[folder]
            for req_id in req_ids:
                if not has_id(txt, req_id):
                    errors.append(f"MISSING_SPLIT_ID:{rel}:{req_id}")
            if f'data-page-mode="{exp_mode}"' not in txt:
                errors.append(f"BAD_SPLIT_PAGE_MODE:{rel}:expected={exp_mode}")
            sw = len(plain.split())
            split_words[folder] = sw
            if sw < 1200:
                errors.append(f"THIN_SPLIT_WORD_COUNT:{folder}:{sw}")
        elif folder in LEGAL_SLUGS:
            for req_id in SHARED_IDS:
                if not has_id(txt, req_id):
                    errors.append(f"MISSING_LEGAL_ID:{rel}:{req_id}")
            if 'href="/#tool-shell"' not in txt:
                errors.append(f"LEGAL_START_LINK_BAD:{rel}")
            if folder == "contact" and ("marathijosh143@gmail.com" not in txt or not has_id(txt, "contact-form") or not has_id(txt, "btn-copy-email")):
                errors.append("CONTACT_MISSING_EMAIL_OR_FORM")
            if folder == "privacy-policy" and ("policies.google.com/technologies/partner-sites" not in txt or "google.com/settings/ads" not in txt):
                errors.append("PRIVACY_MISSING_GOOGLE_LINKS")
            if folder == "terms" and "laws of India" not in txt:
                errors.append("TERMS_MISSING_INDIA_LAW")

        if is_home_or_locale or folder in SPLIT_MODES:
            for h_tag in re.findall(r"<h[23][^>]*>([\s\S]*?)</h[23]>", txt, flags=re.I):
                if re.search(r"\bGuide\b", strip_tags(h_tag), flags=re.I):
                    errors.append(f"BANNED_GUIDE_HEADING:{rel}:{strip_tags(h_tag)}")
            m_i18n = re.search(r'<script id="i18n-data" type="application/json">([\s\S]*?)</script>', txt)
            if not m_i18n:
                errors.append(f"MISSING_I18N_DATA:{rel}")
            else:
                try:
                    i18n_obj = json.loads(m_i18n.group(1))
                    missing_rt = [k for k in I18N_REQUIRED_KEYS if not i18n_obj.get(k)]
                    if missing_rt:
                        errors.append(f"MISSING_I18N_KEYS:{rel}:{missing_rt[:5]}")
                except Exception as exc:
                    errors.append(f"INVALID_I18N_DATA:{rel}:{exc}")

            vis_faqs = [
                (html_lib.unescape(q).strip(), html_lib.unescape(a).strip())
                for q, a in re.findall(r'<details class="faq-item"[^>]*>\s*<summary>([\s\S]*?)</summary>\s*<p>([\s\S]*?)</p>', txt)
            ]
            faq_nodes = [n for n in graph if n.get("@type") == "FAQPage"]
            if not faq_nodes:
                errors.append(f"MISSING_FAQ_SCHEMA:{rel}")
            else:
                sch_faqs = [
                    (m.get("name", "").strip(), m.get("acceptedAnswer", {}).get("text", "").strip())
                    for m in faq_nodes[0].get("mainEntity", [])
                ]
                min_faqs = 10 if is_home_or_locale else 8
                if vis_faqs != sch_faqs or len(vis_faqs) < min_faqs:
                    errors.append(f"FAQ_SCHEMA_MISMATCH:{rel}:vis={len(vis_faqs)}:sch={len(sch_faqs)}")

    if (SITE / "sitemap.xml").exists():
        tree = ET.fromstring((SITE / "sitemap.xml").read_text(encoding="utf-8"))
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        sm_urls = {el.text.strip() for el in tree.findall("sm:url/sm:loc", ns) if el.text}
        if sm_urls != html_urls:
            missing_sm = sorted(html_urls - sm_urls)
            extra_sm = sorted(sm_urls - html_urls)
            errors.append(f"SITEMAP_PARITY_ERR:missing={missing_sm[:5]}:extra={extra_sm[:5]}")

    print(
        f"QA_AUDIT_SUMMARY asset_ver={asset_ver} en_keys={len(en)} present_langs={present_langs} "
        f"html_files={len(htmls)} home_words={home_words} split_words={split_words} ERRORS: {len(errors)}"
    )
    for err in errors[:50]:
        print("ERR:", err)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
