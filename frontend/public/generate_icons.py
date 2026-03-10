"""
Generate favicon assets using pure Pillow (no native SVG deps required).
Outputs: apple-touch-icon.png (180), icon-192.png, icon-512.png, favicon.ico (16+32+48)
Design: indigo rounded-rect background, white rocket + queue lines (flat/monochrome).
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

OUT_DIR = Path(__file__).parent
INDIGO  = (79, 70, 229, 255)   # #4f46e5
WHITE   = (255, 255, 255, 255)


def rounded_rect(draw: ImageDraw.ImageDraw, xy, radius: float, fill):
    x0, y0, x1, y1 = xy
    r = radius
    draw.rectangle([x0 + r, y0, x1 - r, y1], fill=fill)
    draw.rectangle([x0, y0 + r, x1, y1 - r], fill=fill)
    draw.ellipse([x0, y0, x0 + 2*r, y0 + 2*r], fill=fill)
    draw.ellipse([x1 - 2*r, y0, x1, y0 + 2*r], fill=fill)
    draw.ellipse([x0, y1 - 2*r, x0 + 2*r, y1], fill=fill)
    draw.ellipse([x1 - 2*r, y1 - 2*r, x1, y1], fill=fill)


def draw_icon(size: int) -> Image.Image:
    """Draw the LaunchList icon at the given square pixel size."""
    s = size
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # ── Background rounded square ──────────────────────────────────────────
    radius = s * 0.22
    rounded_rect(draw, (0, 0, s, s), radius, INDIGO)

    # Scale factor for placing elements (design grid is 64x64)
    f = s / 64.0

    # ── Rocket ─────────────────────────────────────────────────────────────
    # Rocket body: tilted ~45° pointing upper-right.
    # Body is an elongated ellipse, drawn as a filled rotated polygon.
    # We define the rocket in 64-unit space, then scale.

    def p(x, y):
        return (x * f, y * f)

    # Rocket body polygon (nose up-right, tail down-left)
    body = [
        p(28,  8),   # nose tip
        p(38, 18),   # right shoulder
        p(34, 34),   # lower right
        p(18, 38),   # lower left
        p(14, 24),   # upper left
    ]
    draw.polygon(body, fill=WHITE)

    # Rocket window (circle near nose)
    wx, wy, wr = 31*f, 22*f, 4*f
    draw.ellipse(
        [(wx - wr, wy - wr), (wx + wr, wy + wr)],
        fill=INDIGO
    )

    # Left fin
    left_fin = [p(18, 38), p(11, 46), p(20, 44)]
    draw.polygon(left_fin, fill=WHITE)

    # Right fin
    right_fin = [p(34, 34), p(43, 27), p(40, 36)]
    draw.polygon(right_fin, fill=WHITE)

    # Exhaust flame (small rounded triangle below tail)
    flame_cx = 21 * f
    flame_cy = 44 * f
    flame_r  = 3.5 * f
    draw.ellipse(
        [(flame_cx - flame_r, flame_cy - flame_r),
         (flame_cx + flame_r, flame_cy + flame_r)],
        fill=WHITE
    )

    # ── Queue / List lines ─────────────────────────────────────────────────
    # 3 lines of decreasing width, bottom-right quadrant
    line_h = max(2, int(3 * f))
    dot_r  = max(1, int(1.8 * f))
    gap    = int(6 * f)

    for i, (lx, ly, lw) in enumerate([
        (36, 41, 19),   # line 1  (longest)
        (36, 47, 15),   # line 2
        (36, 53, 10),   # line 3  (shortest)
    ]):
        # Bullet dot
        dx = int((lx - 5) * f)
        dy = int(ly * f)
        draw.ellipse(
            [(dx - dot_r, dy - dot_r), (dx + dot_r, dy + dot_r)],
            fill=WHITE
        )
        # Line bar (rounded ends via ellipse-capped rect)
        lx0 = int(lx * f)
        ly0 = int(ly * f) - line_h // 2
        lx1 = int((lx + lw) * f)
        ly1 = ly0 + line_h
        draw.rounded_rectangle([lx0, ly0, lx1, ly1], radius=line_h // 2, fill=WHITE)

    return img


# ── Produce all sizes ──────────────────────────────────────────────────────
png_specs = [
    ("apple-touch-icon.png", 180),
    ("icon-192.png",         192),
    ("icon-512.png",         512),
]

supersampling = 4   # render at 4x then downscale for anti-aliasing

for filename, size in png_specs:
    big  = draw_icon(size * supersampling)
    out  = big.resize((size, size), Image.LANCZOS)
    out.save(OUT_DIR / filename, format="PNG")
    print(f"  created {filename}  ({size}x{size})")

# ── favicon.ico (16 + 32 + 48) ─────────────────────────────────────────────
ico_frames = []
for s in [16, 32, 48]:
    big  = draw_icon(s * supersampling)
    out  = big.resize((s, s), Image.LANCZOS)
    ico_frames.append(out)

ico_frames[0].save(
    OUT_DIR / "favicon.ico",
    format="ICO",
    sizes=[(s, s) for s in [16, 32, 48]],
    append_images=ico_frames[1:],
)
print("  created favicon.ico  (16, 32, 48)")
print("\nAll favicon assets generated successfully.")

