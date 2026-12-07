"""
Generate 4x supersampled dark-mode telemetry gauges, studio-framed PDF spreads,
and cohesive obsidian/glacial-teal atmospheric backdrops for Proof Explanation Studio.
"""
from __future__ import annotations

import math
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ASSETS_DIR = Path(__file__).resolve().parent / "assets"
RENDER_DIR = ASSETS_DIR / "rendered"
CINEMATIC_DIR = ASSETS_DIR / "cinematic"

# Unified Noir Glacial-Teal Palette
OBSIDIAN = (9, 12, 16)          # #090C10
SURFACE = (16, 22, 29)          # #10161D
RING_TRACK = (32, 42, 54, 210)  # subtle dark ring groove
SILVER = (146, 160, 174, 235)   # Terra comparison ring
SILVER_DIM = (84, 96, 110, 180)
CYAN = (74, 198, 210, 255)      # #4AC6D2 primary glacial accent
CYAN_GLOW = (74, 198, 210, 110)
WHITE = (242, 246, 249, 255)
ALERT = (196, 108, 100, 240)    # restrained muted coral-oxblood


def _draw_arc_supersampled(
    size: int,
    outer_frac: float,
    inner_frac: float | None = None,
    outer_color=CYAN,
    inner_color=SILVER,
    ticks: int = 36,
    segmented: int | None = None,
) -> Image.Image:
    """Render an ultra-crisp 4x supersampled radial telemetry ring with subtle glow."""
    scale = 4
    S = size * scale
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))

    draw = ImageDraw.Draw(img)
    gdraw = ImageDraw.Draw(glow)

    cx, cy = S // 2, S // 2
    r_outer = int(S * 0.41)
    w_outer = int(S * 0.042)
    r_inner = int(S * 0.325)
    w_inner = int(S * 0.022)
    r_tick_in = int(S * 0.455)
    r_tick_out = int(S * 0.478)

    # Outer fine precision ticks (Supercar / aerospace telemetry vibe)
    for i in range(ticks):
        ang = math.radians(-90 + (360.0 * i / ticks))
        is_major = (i % max(1, ticks // 4) == 0)
        r1 = r_tick_in - (int(S * 0.008) if is_major else 0)
        r2 = r_tick_out + (int(S * 0.008) if is_major else 0)
        x1, y1 = cx + r1 * math.cos(ang), cy + r1 * math.sin(ang)
        x2, y2 = cx + r2 * math.cos(ang), cy + r2 * math.sin(ang)
        col = (115, 134, 150, 175) if is_major else (58, 72, 86, 120)
        draw.line([(x1, y1), (x2, y2)], fill=col, width=max(2, int(S * (0.0045 if is_major else 0.0025))))

    # Base dark tracks
    bbox_out = [cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer]
    draw.arc(bbox_out, 0, 360, fill=RING_TRACK, width=w_outer)

    if inner_frac is not None:
        bbox_in = [cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner]
        draw.arc(bbox_in, 0, 360, fill=(26, 34, 44, 180), width=w_inner)

    # Active outer arc (or segmented dial)
    if segmented:
        gap = 8.0
        span = (360.0 / segmented) - gap
        for k in range(segmented):
            a0 = -90.0 + k * (360.0 / segmented) + gap / 2.0
            a1 = a0 + span
            col = outer_color if k < round(outer_frac * segmented) else (56, 68, 82, 200)
            draw.arc(bbox_out, a0, a1, fill=col, width=w_outer)
            if k < round(outer_frac * segmented):
                gdraw.arc(bbox_out, a0, a1, fill=(outer_color[0], outer_color[1], outer_color[2], 125), width=int(w_outer * 1.9))
    else:
        sweep = max(4.0, min(360.0, 360.0 * outer_frac))
        start = -90.0
        end = start + sweep
        # Subtle glow pass
        gdraw.arc(bbox_out, start, end, fill=(outer_color[0], outer_color[1], outer_color[2], 130), width=int(w_outer * 2.1))
        # Crisp foreground arc
        draw.arc(bbox_out, start, end, fill=outer_color, width=w_outer)
        # Bright end-cap dot when not full circle
        if sweep < 358.0:
            ang_end = math.radians(end)
            rc = r_outer - w_outer * 0.5
            ex = cx + rc * math.cos(ang_end)
            ey = cy + rc * math.sin(ang_end)
            cap_r = w_outer * 0.55
            draw.ellipse([ex - cap_r, ey - cap_r, ex + cap_r, ey + cap_r], fill=WHITE)
            gdraw.ellipse([ex - cap_r * 2.2, ey - cap_r * 2.2, ex + cap_r * 2.2, ey + cap_r * 2.2], fill=CYAN_GLOW)

    # Inner comparison arc (e.g. Terra vs Astra!)
    if inner_frac is not None:
        bbox_in = [cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner]
        sweep_in = max(4.0, min(360.0, 360.0 * inner_frac))
        draw.arc(bbox_in, -90.0, -90.0 + sweep_in, fill=inner_color, width=w_inner)

    # Composite glow underneath crisp foreground
    glow = glow.filter(ImageFilter.GaussianBlur(radius=int(S * 0.022)))
    out = Image.alpha_composite(glow, img)
    return out.resize((size, size), Image.Resampling.LANCZOS)


def build_gauges() -> None:
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    # 1. Slide 06: 1st-pass Gate (Astra 3/3 = 100%, Terra 2/3 = 66.7%)
    _draw_arc_supersampled(640, outer_frac=1.0, inner_frac=2.0 / 3.0, outer_color=CYAN, inner_color=SILVER).save(
        RENDER_DIR / "gauge-gate.png"
    )
    # 2. Slide 06: Revision Depth Surge (Astra +92% -> 0.92, Terra +10% -> 0.10)
    _draw_arc_supersampled(640, outer_frac=0.92, inner_frac=0.10, outer_color=CYAN, inner_color=SILVER).save(
        RENDER_DIR / "gauge-depth.png"
    )
    # 3. Slide 06: Tier-3 Lean Coverage (Astra 100%, Terra 87.5%)
    _draw_arc_supersampled(640, outer_frac=1.0, inner_frac=0.875, outer_color=CYAN, inner_color=SILVER).save(
        RENDER_DIR / "gauge-coverage.png"
    )
    # 4. Slide 09: Subjective 1-5 Segmented Dial (neutral silver-slate, contrasting objective rubric)
    _draw_arc_supersampled(
        560, outer_frac=0.6, inner_frac=None, outer_color=SILVER, ticks=30, segmented=5
    ).save(RENDER_DIR / "gauge-subjective-1to5.png")
    print("Generated 4 radial telemetry gauges in", RENDER_DIR)


def build_darkroom_paper_cards() -> None:
    """Frame the real monochrome A4 Tychonoff PDF pages with subtle obsidian dark-room studio shadows."""
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    for idx in (1, 2):
        src_path = ASSETS_DIR / f"paper-tychonoff-p{idx}.png"
        if not src_path.exists():
            continue
        page = Image.open(src_path).convert("RGBA")
        pw, ph = page.size  # 1323 x 1871 (exact A4)
        pad_x, pad_top, pad_bot = 80, 56, 110
        cw, ch = pw + pad_x * 2, ph + pad_top + pad_bot

        canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))

        # Subtle cool glacial ambient back-rim halo (very gentle, museum-lit!)
        halo = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        hdraw = ImageDraw.Draw(halo)
        hdraw.rectangle([pad_x - 6, pad_top - 6, pad_x + pw + 6, pad_top + ph + 6], fill=(74, 198, 210, 38))
        halo = halo.filter(ImageFilter.GaussianBlur(radius=34))
        canvas = Image.alpha_composite(canvas, halo)

        # Deep physical cast shadow below & around the floating paper sheet
        shadow = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        sdraw = ImageDraw.Draw(shadow)
        sdraw.rectangle([pad_x + 12, pad_top + 28, pad_x + pw + 12, pad_top + ph + 32], fill=(0, 0, 0, 210))
        shadow = shadow.filter(ImageFilter.GaussianBlur(radius=32))
        canvas = Image.alpha_composite(canvas, shadow)

        # Paste crisp unmodified monochrome LaTeX page
        canvas.paste(page, (pad_x, pad_top), page)

        # Hairline crisp 2px architectural border around paper edge
        cdraw = ImageDraw.Draw(canvas)
        cdraw.rectangle([pad_x - 1, pad_top - 1, pad_x + pw, pad_top + ph], outline=(210, 224, 232, 190), width=2)

        canvas.save(RENDER_DIR / f"paper-darkroom-p{idx}.png")
    print("Generated studio-framed darkroom PDF cards in", RENDER_DIR)


def polish_cinematic_backdrops() -> None:
    """
    Normalize generated atmospheric backdrops to exact 2560x1440 (16:9),
    unify obsidian shadow floor (#090C10), and apply directional dark readability
    vignettes tailored to each slide's typography layout.
    """
    if not CINEMATIC_DIR.exists():
        print("Cinematic directory not ready yet; skipping backdrop polish.")
        return

    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    # Per-slide directional dark vignette specs: (filename, out_name, vignette_mode)
    specs = [
        ("bg-s01-cover.png", "bg-s01-ready.png", "cover"),
        ("bg-s02-prism.png", "bg-s02-ready.png", "sides_heavy"),
        ("bg-s05-collapse.png", "bg-s05-ready.png", "right_dark"),
        ("bg-s11-closing.png", "bg-s11-ready.png", "top_right_dark"),
    ]

    W, H = 2560, 1440
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xn = xx / float(W)
    yn = yy / float(H)

    for src_name, out_name, mode in specs:
        src = CINEMATIC_DIR / src_name
        if not src.exists():
            print(f"Missing {src}; skipping.")
            continue

        im = Image.open(src).convert("RGB")
        # Aspect-preserving center-crop to exact 16:9
        iw, ih = im.size
        target_ratio = W / H
        cur_ratio = iw / ih
        if cur_ratio > target_ratio:
            new_w = int(ih * target_ratio)
            left = (iw - new_w) // 2
            im = im.crop((left, 0, left + new_w, ih))
        else:
            new_h = int(iw / target_ratio)
            top = (ih - new_h) // 2
            im = im.crop((0, top, iw, top + new_h))
        im = im.resize((W, H), Image.Resampling.LANCZOS)

        arr = np.asarray(im, dtype=np.float32)

        # Build smooth darkness mask (0 = keep image, 1 = blend to obsidian #090C10)
        if mode == "cover":
            # Keep glowing monolith dramatic in center-left/center, darken far-right callout & top/bottom HUD rails
            right_mask = np.clip((xn - 0.56) / 0.34, 0.0, 1.0) ** 1.4 * 0.72
            left_mask = np.clip((0.36 - xn) / 0.36, 0.0, 1.0) ** 1.6 * 0.38
            top_mask = np.clip((0.15 - yn) / 0.15, 0.0, 1.0) ** 1.5 * 0.78
            bot_mask = np.clip((yn - 0.84) / 0.16, 0.0, 1.0) ** 1.5 * 0.82
            mask = np.clip(np.maximum.reduce([right_mask, left_mask, top_mask, bot_mask]), 0.0, 0.88)
        elif mode == "sides_heavy":
            # Keep prism beam visible in center, quiet dark obsidian on left code & right 3-layer stack
            left_mask = np.clip((0.40 - xn) / 0.30, 0.0, 1.0) ** 1.3 * 0.72
            right_mask = np.clip((xn - 0.44) / 0.30, 0.0, 1.0) ** 1.3 * 0.76
            top_mask = np.clip((0.22 - yn) / 0.22, 0.0, 1.0) ** 1.3 * 0.88
            bot_mask = np.clip((yn - 0.85) / 0.15, 0.0, 1.0) ** 1.4 * 0.88
            mask = np.clip(np.maximum.reduce([left_mask, right_mask, top_mask, bot_mask]), 0.18, 0.90)
        elif mode == "right_dark":
            # Dramatic fracturing lattice visible on left-lower-center, crisp deep obsidian on right failure matrix
            right_mask = np.clip((xn - 0.34) / 0.22, 0.0, 1.0) ** 1.2 * 0.92
            top_mask = np.clip((0.23 - yn) / 0.23, 0.0, 1.0) ** 1.3 * 0.90
            bot_mask = np.clip((yn - 0.86) / 0.14, 0.0, 1.0) ** 1.4 * 0.85
            mask = np.clip(np.maximum.reduce([right_mask, top_mask, bot_mask]), 0.12, 0.94)
        else:  # top_right_dark (Slide 11 closing horizon)
            # Keep serene glowing horizon in lower-left/bottom band, calm dark obsidian across upper 75% for clean links/AI table
            top_mask = np.clip((0.76 - yn) / 0.50, 0.0, 1.0) ** 1.15 * 0.76
            right_mask = np.clip((xn - 0.44) / 0.28, 0.0, 1.0) ** 1.2 * 0.62
            mask = np.clip(np.maximum(top_mask, right_mask), 0.08, 0.88)

        obs = np.array(OBSIDIAN, dtype=np.float32).reshape(1, 1, 3)
        blended = arr * (1.0 - mask[..., None]) + obs * mask[..., None]
        # Subtle micro film grain for editorial cohesion (deterministic seed)
        rng = np.random.default_rng(42)
        grain = rng.normal(0.0, 1.4, size=blended.shape).astype(np.float32)
        blended = np.clip(blended + grain, 0, 255).astype(np.uint8)

        out_path = RENDER_DIR / out_name
        Image.fromarray(blended, mode="RGB").save(out_path, optimize=True)
        print(f"Polished {src_name} -> {out_path}")


if __name__ == "__main__":
    build_gauges()
    build_darkroom_paper_cards()
    polish_cinematic_backdrops()
