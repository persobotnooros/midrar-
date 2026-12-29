#!/usr/bin/env python3
"""Generate Android launcher icons, adaptive icon layers, and splash screens for Midrar."""

from __future__ import annotations

import sys
from pathlib import Path
from PIL import Image, ImageDraw

BG_COLOR_HEX = "#04150f"
BG_COLOR_RGB = (4, 21, 15, 255)

LEGACY_SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

ADAPTIVE_SIZES = {
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}


def make_round_icon(img: Image.Image) -> Image.Image:
    size = img.size[0]
    supersample = size * 4
    mask = Image.new("L", (supersample, supersample), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, supersample - 1, supersample - 1), fill=255)
    mask = mask.resize((size, size), Image.Resampling.LANCZOS)

    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img.convert("RGBA"), (0, 0), mask)
    return out


def make_rounded_square_icon(img: Image.Image) -> Image.Image:
    size = img.size[0]
    radius = round(size * 0.22)
    supersample = size * 4
    mask = Image.new("L", (supersample, supersample), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle(
        (0, 0, supersample - 1, supersample - 1),
        radius=radius * 4,
        fill=255,
    )
    mask = mask.resize((size, size), Image.Resampling.LANCZOS)

    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img.convert("RGBA"), (0, 0), mask)
    return out


def make_splash(icon: Image.Image, width: int, height: int) -> Image.Image:
    canvas = Image.new("RGBA", (width, height), BG_COLOR_RGB)
    target = max(64, int(min(width, height) * 0.34))
    resized = make_rounded_square_icon(
        icon.resize((target, target), Image.Resampling.LANCZOS)
    )
    pos_x = (width - target) // 2
    pos_y = (height - target) // 2
    canvas.paste(resized, (pos_x, pos_y), resized)
    return canvas.convert("RGB")


def main() -> int:
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(".")
    res_dir = root / "android" / "app" / "src" / "main" / "res"
    src_any = root / "public" / "pwa-512x512.png"
    src_maskable = root / "public" / "pwa-maskable-512x512.png"

    if not res_dir.is_dir():
        print(f"ERROR: Android res directory not found: {res_dir}", file=sys.stderr)
        return 1
    if not src_any.is_file() or not src_maskable.is_file():
        print("ERROR: Source PNG icons missing in public/.", file=sys.stderr)
        return 1

    icon_any = Image.open(src_any).convert("RGBA")
    icon_maskable = Image.open(src_maskable).convert("RGBA")

    # 1. Legacy & round launcher icons
    for folder, size in LEGACY_SIZES.items():
        out_dir = res_dir / folder
        out_dir.mkdir(parents=True, exist_ok=True)
        resized = icon_any.resize((size, size), Image.Resampling.LANCZOS)
        make_rounded_square_icon(resized).save(out_dir / "ic_launcher.png", "PNG")
        make_round_icon(resized).save(out_dir / "ic_launcher_round.png", "PNG")

    # 2. Adaptive icon foreground & full-bleed background layers
    for folder, size in ADAPTIVE_SIZES.items():
        out_dir = res_dir / folder
        out_dir.mkdir(parents=True, exist_ok=True)
        fg = icon_maskable.resize((size, size), Image.Resampling.LANCZOS)
        fg.save(out_dir / "ic_launcher_foreground.png", "PNG")
        bg = icon_any.resize((size, size), Image.Resampling.LANCZOS)
        bg.save(out_dir / "ic_launcher_background.png", "PNG")

    # 3. Update adaptive icon XML descriptors to use our full-bleed background & foreground
    anydpi_dir = res_dir / "mipmap-anydpi-v26"
    anydpi_dir.mkdir(parents=True, exist_ok=True)
    adaptive_xml = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
"""
    (anydpi_dir / "ic_launcher.xml").write_text(adaptive_xml, encoding="utf-8")
    (anydpi_dir / "ic_launcher_round.xml").write_text(adaptive_xml, encoding="utf-8")

    # 4. Update ic_launcher_background.xml fallback color
    values_dir = res_dir / "values"
    values_dir.mkdir(parents=True, exist_ok=True)
    (values_dir / "ic_launcher_background.xml").write_text(
        f"""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">{BG_COLOR_HEX}</color>
</resources>
""",
        encoding="utf-8",
    )

    # 5. Replace default Capacitor splash.png images with Midrar splash
    splash_count = 0
    for splash_path in res_dir.glob("drawable*/splash.png"):
        with Image.open(splash_path) as existing:
            w, h = existing.size
        make_splash(icon_any, w, h).save(splash_path, "PNG")
        splash_count += 1

    print(
        f"Generated Midrar Android launcher icons across {len(LEGACY_SIZES)} densities "
        f"and updated {splash_count} splash screens."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
