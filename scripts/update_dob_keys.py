#!/usr/bin/env python3
"""Update refreshed subtitle & art_s4_p1 keys across all 73 DOBCalculator locales."""
import concurrent.futures
import json
import sys
import time
import urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKSPACE = ROOT.parent
sys.path.insert(0, str(WORKSPACE / "templates"))
sys.path.insert(0, str(WORKSPACE / "dogagecalculator.maharashtraboardsolutions.net" / "scripts"))

import translate_template as tt  # noqa: E402
import translate_dog as td  # noqa: E402

tt.COMPLEX_LANGS.update({"hi", "mr"})
tt.SCRIPT_HINTS.update({"hi": "Hindi (हिन्दी)", "mr": "Marathi (मराठी)"})
tt.NON_LATIN_BANDS.update({"hi": [(0x0900, 0x097F)], "mr": [(0x0900, 0x097F)]})

WC_LANGUAGES = list(tt.LANGUAGES) + [
    ("hi", "hi", "हिन्दी", False),
    ("mr", "mr", "मराठी", False),
]

TARGET_KEYS = ["subtitle", "art_s4_p1"]


def sanitize(val):
    return str(val or "").replace("\u2014", ", ").replace("\u2013", "-").replace("--", "-").strip()


def update_one(code, lang_name, en, en_plain, tech_re, keys, idx):
    jp = ROOT / "lang" / f"{code}.json"
    cur = json.loads(jp.read_text(encoding="utf-8"))
    chunk = {k: en[k] for k in TARGET_KEYS}
    rem = list(TARGET_KEYS)
    for att in range(6):
        try:
            got = td.call_nim_clean("nvidia/nemotron-3-ultra-550b-a55b", keys[(idx + att) % len(keys)], lang_name, code, chunk)
            if isinstance(got, dict) and got:
                for k in list(rem):
                    v = sanitize(got.get(k, ""))
                    if v and tt.is_key_valid(code, k, v, en_plain, tech_re=tech_re):
                        cur[k] = v
                rem = [k for k in rem if k not in got or sanitize(got.get(k, "")) != cur.get(k)]
                if not rem:
                    tt.save_json_atomic(str(jp), cur, list(en.keys()))
                    return code, 0
                chunk = {k: en[k] for k in rem}
        except urllib.error.HTTPError as e:
            time.sleep(2.0 if e.code == 429 else 0.5)
        except Exception:
            time.sleep(0.5)
    tt.save_json_atomic(str(jp), cur, list(en.keys()))
    return code, len(rem)


def main():
    en = json.loads((ROOT / "lang" / "en.json").read_text(encoding="utf-8"))
    en_plain = {k: tt.plain(v) for k, v in en.items()}
    tech_re = tt.build_preserve_regex(
        en_plain,
        extra_tokens=(
            "DOBCalculator", "DOB", "DD/MM/YYYY", "YYYY-MM-DD", "MM/DD/YYYY",
            "PNG", "CSV", "TXT", "UPSC", "SSC", "NDA", "CGL", "AVMA", "AAHA",
            "Akshay Pimple", "Feb", "Mar", "Aug", "localStorage", "WebAudio",
        ),
    )
    keys = td.load_nim_keys()
    targets = [(i, c, n) for i, (c, _, n, _) in enumerate(WC_LANGUAGES) if c != "en"]
    print(f"Updating {len(TARGET_KEYS)} keys across {len(targets)} DOBCalculator locales...", flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        futs = [ex.submit(update_one, c, n, en, en_plain, tech_re, keys, i) for i, c, n in targets]
        done = 0
        for f in concurrent.futures.as_completed(futs):
            c, rem = f.result()
            done += 1
            if rem > 0 or done % 15 == 0 or done == len(targets):
                print(f"  [{done}/{len(targets)}] {c}: rem={rem}", flush=True)


if __name__ == "__main__":
    main()
