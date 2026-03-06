#!/usr/bin/env python3
"""Generate extension icons for Chrome Web Store."""

from PIL import Image, ImageDraw

SIZES = [16, 32, 48, 128]
ORANGE = (247, 161, 0)  # Funda orange
WHITE = (255, 255, 255)
DARK = (60, 60, 60)


def draw_icon(size: int) -> Image.Image:
    """Draw floorplan + download icon."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pad = max(2, size // 6)
    w = max(1, size // 16)

    # Floorplan outline (rectangle with room dividers)
    d.rectangle([pad, pad, size - pad, size - pad], outline=ORANGE, width=w)
    mid = size // 2
    d.line([(mid, pad), (mid, size - pad)], fill=ORANGE, width=w)
    d.line([(pad, mid), (mid, mid)], fill=ORANGE, width=w)

    # Download arrow (small, bottom-right)
    arrow_sz = max(2, size // 8)
    cx, cy = size - pad - arrow_sz, size - pad - arrow_sz
    d.polygon(
        [(cx, cy), (cx + arrow_sz, cy), (cx + arrow_sz // 2, cy + arrow_sz)],
        fill=ORANGE,
    )
    d.rectangle([cx + arrow_sz // 4, cy + arrow_sz, cx + 3 * arrow_sz // 4, size - pad], fill=ORANGE)

    return img


def main():
    import os
    os.makedirs("icons", exist_ok=True)
    for s in SIZES:
        img = draw_icon(s)
        img.save(f"icons/icon{s}.png")
        print(f"Created icons/icon{s}.png")


if __name__ == "__main__":
    main()
