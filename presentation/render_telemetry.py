"""
Generate 4x supersampled Alabaster/Obsidian/Lacquer-Crimson radial telemetry gauges
and museum-lit studio-framed PDF cards for Proof Explanation Studio.
"""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ASSETS_DIR = Path(__file__).resolve().parent / "assets"
RENDER_DIR = ASSETS_DIR / "rendered"

# Alabaster + Obsidian + Deep Lacquer Crimson Palette (inspired by Demon Awaken)
RING_TRACK_LIGHT = (214, 212, 208, 220)   # crisp recessed groove on #EFEFED canvas
RING_INNER_TRACK = (224, 222, 218, 210)
CRIMSON = (158, 24, 30, 255)              # #9E181E Astra primary lacquer crimson
CRIMSON_GLOW = (158, 24, 30, 65)
OBSIDIAN = (24, 22, 24, 245)              # crisp obsidian tip / accent
SILVER_DARK = (118, 114, 118, 235)        # Terra comparison inner ring


def _draw_light_gauge(
    size: int,
    outer_frac: float,
    inner_frac: float | None = None,
    outer_color=CRIMSON,
    inner_color=SILVER_DARK,
    ticks: int = 36,
) -> Image.Image:
    """Render a 4x supersampled dual-concentric radial telemetry dial for light alabaster slides."""
    scale = 4
    S = size * scale
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))

    draw = ImageDraw.Draw(img)
    gdraw = ImageDraw.Draw(glow)

    cx, cy = S // 2, S // 2
    r_outer = int(S * 0.41)
    w_outer = int(S * 0.046)
    r_inner = int(S * 0.32)
    w_inner = int(S * 0.024)
    r_tick_in = int(S * 0.455)
    r_tick_out = int(S * 0.478)

    for i in range(ticks):
        ang = math.radians(-90 + (360.0 * i / ticks))
        is_major = (i % max(1, ticks // 4) == 0)
        r1 = r_tick_in - (int(S * 0.010) if is_major else 0)
        r2 = r_tick_out + (int(S * 0.008) if is_major else 0)
        x1, y1 = cx + r1 * math.cos(ang), cy + r1 * math.sin(ang)
        x2, y2 = cx + r2 * math.cos(ang), cy + r2 * math.sin(ang)
        col = (60, 56, 58, 190) if is_major else (168, 164, 162, 160)
        draw.line([(x1, y1), (x2, y2)], fill=col, width=max(2, int(S * (0.005 if is_major else 0.0028))))

    bbox_out = [cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer]
    draw.arc(bbox_out, 0, 360, fill=RING_TRACK_LIGHT, width=w_outer)

    if inner_frac is not None:
        bbox_in = [cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner]
        draw.arc(bbox_in, 0, 360, fill=RING_INNER_TRACK, width=w_inner)

    sweep = max(4.0, min(360.0, 360.0 * outer_frac))
    start = -90.0
    end = start + sweep
    gdraw.arc(bbox_out, start, end, fill=CRIMSON_GLOW, width=int(w_outer * 1.85))
    draw.arc(bbox_out, start, end, fill=outer_color, width=w_outer)

    if sweep < 358.0:
        ang_end = math.radians(end)
        rc = r_outer - w_outer * 0.5
        ex = cx + rc * math.cos(ang_end)
        ey = cy + rc * math.sin(ang_end)
        cap_r = w_outer * 0.56
        draw.ellipse([ex - cap_r, ey - cap_r, ex + cap_r, ey + cap_r], fill=OBSIDIAN)

    if inner_frac is not None:
        bbox_in = [cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner]
        sweep_in = max(4.0, min(360.0, 360.0 * inner_frac))
        draw.arc(bbox_in, -90.0, -90.0 + sweep_in, fill=inner_color, width=w_inner)

    glow = glow.filter(ImageFilter.GaussianBlur(radius=int(S * 0.018)))
    out = Image.alpha_composite(glow, img)
    return out.resize((size, size), Image.Resampling.LANCZOS)


def build_gauges() -> None:
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    # 1. 1st-pass Gate (Astra 3/3 = 100%, Terra 2/3 = 66.7%)
    _draw_light_gauge(640, outer_frac=1.0, inner_frac=2.0 / 3.0).save(RENDER_DIR / "gauge-gate.png")
    # 2. Revision Depth Surge (Astra +92%, Terra +10%)
    _draw_light_gauge(640, outer_frac=0.92, inner_frac=0.10).save(RENDER_DIR / "gauge-depth.png")
    # 3. Tier-3 Lean Coverage (Astra 100%, Terra 87.5%)
    _draw_light_gauge(640, outer_frac=1.0, inner_frac=0.875).save(RENDER_DIR / "gauge-coverage.png")
    print("Generated 3 Alabaster/Crimson radial telemetry gauges in", RENDER_DIR)


def build_gallery_paper_cards() -> None:
    """Frame the real monochrome A4 Tychonoff PDF pages with soft architectural drop shadows for alabaster light canvas."""
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    for idx in (1, 2):
        src_path = ASSETS_DIR / f"paper-tychonoff-p{idx}.png"
        if not src_path.exists():
            continue
        page = Image.open(src_path).convert("RGBA")
        pw, ph = page.size  # 1323 x 1871 (exact A4)
        pad_x, pad_top, pad_bot = 74, 48, 102
        cw, ch = pw + pad_x * 2, ph + pad_top + pad_bot

        canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))

        # Soft architectural gallery drop shadow
        shadow = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        sdraw = ImageDraw.Draw(shadow)
        sdraw.rectangle([pad_x + 14, pad_top + 26, pad_x + pw + 14, pad_top + ph + 30], fill=(16, 12, 14, 92))
        shadow = shadow.filter(ImageFilter.GaussianBlur(radius=30))
        canvas = Image.alpha_composite(canvas, shadow)

        canvas.paste(page, (pad_x, pad_top), page)

        cdraw = ImageDraw.Draw(canvas)
        cdraw.rectangle([pad_x - 1, pad_top - 1, pad_x + pw, pad_top + ph], outline=(36, 32, 34, 150), width=2)

        canvas.save(RENDER_DIR / f"paper-gallery-p{idx}.png")
    print("Generated gallery-framed PDF cards in", RENDER_DIR)


if __name__ == "__main__":
    build_gauges()
    build_gallery_paper_cards()
