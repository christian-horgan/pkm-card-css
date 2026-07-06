# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["pillow", "rembg[cpu]", "numba>=0.59"]
# ///
"""
Generate the holo-region mask for the Kyogre Gold Star cosmos card.

The mask is grayscale, same size as the scan (600x825): white = shine
visible, black = shine hidden. Regions (matching real Gold Star foiling):

  1. the art window, MINUS Kyogre's silhouette (the printed Pokemon
     occludes the foil on a real card) — silhouette comes from rembg
     background removal on the art-window crop;
  2. a thin frame ring just outside the art window (the "window pane");
  3. a thin frame ring around the attack/move text box.

Edges get a slight gaussian feather so the foil boundary blends like print.

Run:  uv run scripts/generate_kyogre_mask.py
Outputs:
  public/masks/kyogre-holo.png   — the mask used by the app
  scripts/debug/kyogre-mask-preview.png — scan with mask tinted red, for tuning

Reuse for other cards: copy, adjust SCAN/regions, rerun. For cards where
the subject should NOT punch out of the foil, skip the rembg step.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter
from rembg import remove

ROOT = Path(__file__).resolve().parent.parent
SCAN = ROOT / "cards" / "kyogre_cosmos_rare.webp"
OUT_MASK = ROOT / "public" / "masks" / "kyogre-holo.png"
OUT_PREVIEW = Path(__file__).resolve().parent / "debug" / "kyogre-mask-preview.png"

# --- Regions, measured on the 600x825 scan (tune by eye via the preview) ---

# Art window (the holo picture box)
ART = (47, 78, 553, 399)  # left, top, right, bottom

# Window pane: foil frame hugging the art window. Contiguous with the
# window, so it's drawn as a solid rect — the window fills its interior.
PANE_OUTER = (37, 68, 563, 411)

# Attack/move text box: frame ring around the rounded box that holds
# Critical Collection / Sheer Cold
ATTACK_OUTER = (76, 415, 548, 737)
ATTACK_WIDTH = 7
ATTACK_RADIUS = 24

FEATHER = 1.5  # gaussian blur radius on the final mask
SILHOUETTE_GROW = 1  # dilate the silhouette slightly to avoid halo bleed


def ring(draw: ImageDraw.ImageDraw, outer: tuple[int, int, int, int], width: int, radius: int = 0) -> None:
    """Draw a white frame strip: outer rounded-rect minus inner rounded-rect."""
    l, t, r, b = outer
    inner = (l + width, t + width, r - width, b - width)
    if radius:
        draw.rounded_rectangle(outer, radius=radius, fill=255)
        draw.rounded_rectangle(inner, radius=max(radius - width, 1), fill=0)
    else:
        draw.rectangle(outer, fill=255)
        draw.rectangle(inner, fill=0)


def main() -> None:
    scan = Image.open(SCAN).convert("RGBA")
    w, h = scan.size

    # 1. Kyogre silhouette from the art-window crop
    art_crop = scan.crop(ART)
    print("running rembg on the art window crop…")
    cutout = remove(art_crop)  # RGBA, background transparent
    silhouette = cutout.getchannel("A")
    # binarize + slightly grow so no foil halo hugs the outline
    silhouette = silhouette.point(lambda a: 255 if a > 120 else 0)
    if SILHOUETTE_GROW:
        silhouette = silhouette.filter(ImageFilter.MaxFilter(2 * SILHOUETTE_GROW + 1))

    # 2. Compose the mask — rings first (their inner black fill would
    # otherwise erase the art window), then the window, then the punch-out
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)

    ring(draw, ATTACK_OUTER, ATTACK_WIDTH, radius=ATTACK_RADIUS)

    # window pane + art window (pane interior == window, so solid rects)…
    draw.rectangle(PANE_OUTER, fill=255)
    draw.rectangle(ART, fill=255)
    # …minus the Pokemon
    black = Image.new("L", silhouette.size, 0)
    mask.paste(black, ART[:2], mask=silhouette)

    mask = mask.filter(ImageFilter.GaussianBlur(FEATHER))

    # CSS raster masks use the ALPHA channel (mask-mode: match-source), so
    # encode the mask as white-with-alpha. A plain grayscale PNG has no
    # alpha and masks nothing in Safari/Firefox (Chrome nonstandardly
    # falls back to luminance, which hides the mistake).
    rgba_mask = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    rgba_mask.putalpha(mask)

    OUT_MASK.parent.mkdir(parents=True, exist_ok=True)
    rgba_mask.save(OUT_MASK)
    print(f"wrote {OUT_MASK}")

    # 3. Debug preview: mask tinted red over the scan
    tint = Image.new("RGBA", (w, h), (255, 0, 60, 0))
    tint.putalpha(mask.point(lambda v: int(v * 0.55)))
    preview = Image.alpha_composite(scan, tint)
    OUT_PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    preview.convert("RGB").save(OUT_PREVIEW)
    print(f"wrote {OUT_PREVIEW}")


if __name__ == "__main__":
    main()
