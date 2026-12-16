#!/usr/bin/env python3
"""Generate DOBCalculator brand icons, favicons, manifest.webmanifest, and 1200x630 OG image."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
IMG_DIR = ROOT / "assets" / "img"
IMG_DIR.mkdir(parents=True, exist_ok=True)

# Warm Sandstone Cream & Terracotta Studio palette
BG_SAND = (253, 251, 247, 255)       # #fdfbf7
SURFACE_WARM = (246, 241, 234, 255)  # #f6f1ea
BORDER = (231, 223, 213, 255)        # #e7dfd5
INK = (28, 25, 23, 255)              # #1c1917
MUTED = (98, 89, 81, 255)            # #625951
TERRACOTTA = (194, 65, 12, 255)      # #c2410c
TERRA_DARK = (154, 52, 18, 255)      # #9a3412
TERRA_SOFT = (255, 237, 213, 255)    # #ffedd5
TEAL = (13, 148, 136, 255)           # #0d9488
TEAL_SOFT = (204, 251, 241, 255)     # #ccfbf1
WHITE = (255, 255, 255, 255)


def write_favicon_svg() -> None:
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" fill="none">
  <defs>
    <linearGradient id="dobTerra" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#c2410c"/>
      <stop offset="100%" stop-color="#9a3412"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="56" height="56" rx="15" fill="url(#dobTerra)"/>
  <rect x="13" y="15" width="34" height="34" rx="7" fill="#ffffff" fill-opacity="0.16" stroke="#ffedd5" stroke-width="2.4"/>
  <path d="M13 24H47" stroke="#ffedd5" stroke-width="2.4"/>
  <path d="M22 11V18M38 11V18" stroke="#ffedd5" stroke-width="3" stroke-linecap="round"/>
  <circle cx="30" cy="36" r="7.5" fill="#fdfbf7" fill-opacity="0.95"/>
  <path d="M30 31.5V36L33.5 38" stroke="#9a3412" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="46" cy="46" r="10.5" fill="#0d9488" stroke="#ffffff" stroke-width="2.4"/>
  <path d="M42.5 46L45 48.5L50 43" stroke="#ccfbf1" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
"""
    (ROOT / "favicon.svg").write_text(svg, encoding="utf-8")


def draw_brand_icon(size: int) -> Image.Image:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    pad = int(s * 0.06)
    rad = int(s * 0.23)
    d.rounded_rectangle([pad, pad, s - pad, s - pad], radius=rad, fill=TERRACOTTA)

    # Calendar frame
    cx0, cy0, cx1, cy1 = int(s * 0.20), int(s * 0.23), int(s * 0.74), int(s * 0.77)
    stroke_w = max(2, int(s * 0.038))
    d.rounded_rectangle(
        [cx0, cy0, cx1, cy1],
        radius=max(2, int(s * 0.10)),
        fill=(255, 255, 255, 40),
        outline=TERRA_SOFT,
        width=stroke_w,
    )
    # Calendar top bar & binding pins
    bar_y = int(s * 0.37)
    d.line([cx0, bar_y, cx1, bar_y], fill=TERRA_SOFT, width=stroke_w)
    pin_w = max(2, int(s * 0.046))
    for px_frac in (0.34, 0.60):
        px = int(s * px_frac)
        d.line([px, int(s * 0.16), px, int(s * 0.28)], fill=TERRA_SOFT, width=pin_w)

    # Inner clock dial representing live age counter
    dial_cx, dial_cy, dial_r = int(s * 0.47), int(s * 0.57), max(3, int(s * 0.12))
    d.ellipse([dial_cx - dial_r, dial_cy - dial_r, dial_cx + dial_r, dial_cy + dial_r], fill=BG_SAND)
    hand_w = max(2, int(s * 0.036))
    d.line([dial_cx, dial_cy - int(dial_r * 0.62), dial_cx, dial_cy], fill=TERRA_DARK, width=hand_w)
    d.line([dial_cx, dial_cy, dial_cx + int(dial_r * 0.52), dial_cy + int(dial_r * 0.28)], fill=TERRA_DARK, width=hand_w)

    # Teal precision badge
    bx, by, br = int(s * 0.72), int(s * 0.72), max(4, int(s * 0.165))
    d.ellipse([bx - br, by - br, bx + br, by + br], fill=TEAL, outline=WHITE, width=max(2, int(s * 0.036)))
    cw = max(2, int(s * 0.04))
    d.line([bx - int(br * 0.35), by + int(br * 0.02), bx - int(br * 0.06), by + int(br * 0.32)], fill=TEAL_SOFT, width=cw)
    d.line([bx - int(br * 0.06), by + int(br * 0.32), bx + int(br * 0.40), by - int(br * 0.26)], fill=TEAL_SOFT, width=cw)

    return img.resize((size, size), Image.Resampling.LANCZOS)


def load_font(size: int, bold: bool = False):
    candidates = [
        "C:/Windows/Fonts/segoeui.ttf" if not bold else "C:/Windows/Fonts/segoeuib.ttf",
        "C:/Windows/Fonts/arial.ttf" if not bold else "C:/Windows/Fonts/arialbd.ttf",
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size=size)
        except OSError:
            continue
    return ImageFont.load_default()


def generate_og_image() -> None:
    w, h = 1200, 630
    img = Image.new("RGBA", (w, h), BG_SAND)
    d = ImageDraw.Draw(img)

    # Top Terracotta & Teal stripes
    d.rectangle([0, 0, w, 10], fill=TERRACOTTA)
    d.rectangle([0, 10, w, 15], fill=TEAL)

    # Right Live Age Studio Card Preview
    d.rounded_rectangle([646, 52, 1144, 578], radius=24, fill=WHITE, outline=BORDER, width=2)

    f_lbl = load_font(15, bold=True)
    f_val = load_font(34, bold=True)
    f_subcard = load_font(19, bold=True)
    f_row = load_font(19, bold=False)

    # Primary age boxes
    kpis = [
        ("YEARS", "26", TERRACOTTA, TERRA_SOFT),
        ("MONTHS", "9", TEAL, TEAL_SOFT),
        ("DAYS", "17", INK, SURFACE_WARM),
    ]
    kx = 674
    kw = 138
    for lbl, val, fg, bg in kpis:
        d.rounded_rectangle([kx, 80, kx + kw, 174], radius=14, fill=bg, outline=BORDER, width=1)
        d.text((kx + 16, 94), lbl, font=f_lbl, fill=MUTED)
        d.text((kx + 16, 120), val, font=f_val, fill=fg)
        kx += kw + 14

    # Live ticking counter bar
    d.rounded_rectangle([674, 196, 1116, 266], radius=14, fill=TERRA_DARK)
    d.text((696, 206), "LIVE AGE COUNTER (1s TICK)", font=f_lbl, fill=TERRA_SOFT)
    d.text((696, 228), "26y  09m  17d  14h  22m  08s", font=f_subcard, fill=WHITE)

    # Breakdown rows
    d.rounded_rectangle([674, 286, 1116, 474], radius=16, fill=BG_SAND, outline=BORDER, width=2)
    d.text((698, 304), "Exact Leap-Year Math (Feb 29 Verified)", font=f_subcard, fill=TERRACOTTA)
    d.text((698, 340), "Formats: DD/MM/YYYY, YYYY-MM-DD, MM/DD/YYYY", font=f_row, fill=INK)
    d.text((698, 374), "Next Birthday Countdown & Half Birthday", font=f_row, fill=INK)
    d.text((698, 408), "Exam Eligibility, Age Difference & Pet Years", font=f_row, fill=TEAL)
    d.text((698, 442), "Zodiac, Generation, Planets & PNG Card", font=f_row, fill=MUTED)

    # Bottom footer inside right preview
    d.rounded_rectangle([674, 494, 1116, 548], radius=12, fill=SURFACE_WARM, outline=BORDER, width=1)
    d.text((698, 510), "100% Client-Side Engine  |  74 Languages", font=f_subcard, fill=TERRA_DARK)

    # Left branding & headline
    icon = draw_brand_icon(84)
    img.paste(icon, (60, 60), icon)

    f_brand = load_font(34, bold=True)
    f_title = load_font(50, bold=True)
    f_sub = load_font(23, bold=False)
    f_badge = load_font(18, bold=True)

    d.text((160, 82), "DOBCalculator", font=f_brand, fill=TERRA_DARK)
    d.text((60, 182), "DOB Calculator &", font=f_title, fill=INK)
    d.text((60, 248), "Live Age Counter", font=f_title, fill=TERRACOTTA)
    d.text((60, 336), "Exact Years, Months, Days & Ticking Seconds", font=f_sub, fill=MUTED)
    d.text((60, 374), "Age Difference, Exam Cutoff & Birthday Timer", font=f_sub, fill=MUTED)

    pills = ["Exact Age", "Live Seconds", "Feb 29 Fix", "Exam Cutoff"]
    px = 60
    for label in pills:
        pw = len(label) * 11 + 30
        d.rounded_rectangle([px, 464, px + pw, 510], radius=23, fill=TERRA_SOFT, outline=TERRACOTTA, width=2)
        d.text((px + 15, 477), label, font=f_badge, fill=TERRA_DARK)
        px += pw + 12

    img.convert("RGB").save(IMG_DIR / "og-image.png", format="PNG", optimize=True)


def write_manifest() -> None:
    manifest = {
        "name": "DOBCalculator Studio",
        "short_name": "DOBCalculator",
        "description": "Calculate exact age from date of birth in years, months, days, and live ticking seconds locally in your browser.",
        "start_url": "/",
        "display": "standalone",
        "background_color": "#fdfbf7",
        "theme_color": "#c2410c",
        "icons": [
            {"src": "/assets/img/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "/assets/img/icon-512.png", "sizes": "512x512", "type": "image/png"},
        ],
    }
    (ROOT / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    write_favicon_svg()

    icon16 = draw_brand_icon(16)
    icon32 = draw_brand_icon(32)
    icon48 = draw_brand_icon(48)
    icon180 = draw_brand_icon(180)
    icon192 = draw_brand_icon(192)
    icon512 = draw_brand_icon(512)

    icon16.save(IMG_DIR / "favicon-16x16.png", format="PNG", optimize=True)
    icon32.save(IMG_DIR / "favicon-32x32.png", format="PNG", optimize=True)
    icon180.save(IMG_DIR / "apple-touch-icon.png", format="PNG", optimize=True)
    icon192.save(IMG_DIR / "icon-192.png", format="PNG", optimize=True)
    icon512.save(IMG_DIR / "icon-512.png", format="PNG", optimize=True)

    icon48.save(ROOT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    generate_og_image()
    write_manifest()
    print("DOB_ASSETS_GENERATED_OK")


if __name__ == "__main__":
    main()
