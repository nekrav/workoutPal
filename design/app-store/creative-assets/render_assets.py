#!/usr/bin/env python3
"""Render RepBreak App Store creative assets from real app captures."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
SHOTS = ROOT / "design/marketing/originals"
ICON = ROOT / "design/logo/repbreak-app-icon-production.png"

CREAM = "#FFFBF8"
PAPER = "#FFFFFF"
PLUM = "#33263B"
MUTED = "#6C5D6E"
CORAL = "#FF704B"
PEACH = "#FFEDE4"
SAGE = "#EDF1E9"
LINE = "#E8DCD6"

FONT_REG = "/System/Library/Fonts/SFNS.ttf"
FONT_BOLD = "/System/Library/Fonts/SFNS.ttf"


def font(size, bold=False):
    path = FONT_BOLD if bold else FONT_REG
    return ImageFont.truetype(path, size=size)


def rounded_mask(size, radius):
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius, fill=255)
    return mask


def paste_shadow(base, box, radius=70, blur=55, offset=(0, 28), color=(32, 16, 38, 75)):
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x, y, w, h = box
    d.rounded_rectangle((x + offset[0], y + offset[1], x + w + offset[0], y + h + offset[1]), radius, fill=color)
    base.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))


def phone(base, screenshot_name, xy, height, angle=0):
    shot = Image.open(SHOTS / screenshot_name).convert("RGBA")
    inner_h = height - 34
    inner_w = round(shot.width * inner_h / shot.height)
    shot = shot.resize((inner_w, inner_h), Image.Resampling.LANCZOS)
    frame = Image.new("RGBA", (inner_w + 34, height), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    fd.rounded_rectangle((0, 0, frame.width - 1, frame.height - 1), 58, fill="#18131A", outline="#5A495F", width=3)
    frame.paste(shot, (17, 17), rounded_mask(shot.size, 44))
    if angle:
        frame = frame.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    x, y = xy
    paste_shadow(base, (x, y, frame.width, frame.height), radius=70, blur=60, offset=(0, 32))
    base.alpha_composite(frame, (x, y))
    return frame.size


def brand_lockup(base, xy, icon_size, text_size, light=False):
    x, y = xy
    icon = Image.open(ICON).convert("RGB")
    icon = icon.crop((70, 70, icon.width - 70, icon.height - 70)).resize((icon_size, icon_size), Image.Resampling.LANCZOS)
    base.paste(icon, (x, y))
    d = ImageDraw.Draw(base)
    d.text((x + icon_size + 28, y + icon_size * .12), "RepBreak", font=font(text_size, True), fill=CREAM if light else PLUM)


def header():
    W, H = 3840, 1646
    im = Image.new("RGBA", (W, H), CREAM)
    d = ImageDraw.Draw(im)

    # Purposeful editorial field: warm paper, plum stage, coral motion path.
    d.rounded_rectangle((2170, -210, 4090, 1850), 420, fill=PLUM)
    d.arc((2140, 145, 3790, 1595), 195, 343, fill=CORAL, width=42)
    d.ellipse((3320, 210, 3428, 318), fill=CORAL)
    d.rounded_rectangle((235, 245, 2010, 1410), 110, fill=PAPER, outline=LINE, width=3)

    brand_lockup(im, (390, 365), 112, 76)
    d.text((390, 630), "Move through\nyour workday.", font=font(190, True), fill=PLUM, spacing=-8)
    d.rounded_rectangle((394, 1160, 1110, 1286), 63, fill=PEACH)
    d.ellipse((445, 1200, 473, 1228), fill=CORAL)
    d.text((500, 1189), "Short movement breaks", font=font(48, True), fill=PLUM)

    phone(im, "app-home.png", (2660, 155), 1350, angle=-2)
    return im.convert("RGB")


def search():
    W, H = 3840, 2560
    im = Image.new("RGBA", (W, H), CREAM)
    d = ImageDraw.Draw(im)

    d.rounded_rectangle((140, 140, 3700, 2420), 180, fill=PAPER, outline=LINE, width=4)
    d.rounded_rectangle((140, 140, 3700, 730), 180, fill=PLUM)
    d.rectangle((140, 520, 3700, 730), fill=PLUM)
    d.arc((2380, -180, 3780, 890), 185, 345, fill=CORAL, width=38)
    brand_lockup(im, (330, 285), 100, 68, light=True)
    d.text((330, 470), "Short breaks. Real progress.", font=font(145, True), fill=CREAM)

    # Functional labels remain sparse; the actual UI carries the detail.
    d.rounded_rectangle((365, 865, 1190, 1000), 68, fill=PEACH)
    d.ellipse((420, 916, 447, 943), fill=CORAL)
    d.text((478, 895), "Guided movement", font=font(53, True), fill=PLUM)
    d.rounded_rectangle((2460, 865, 3300, 1000), 68, fill=SAGE)
    d.ellipse((2515, 916, 2542, 943), fill=CORAL)
    d.text((2573, 895), "Progress tracking", font=font(53, True), fill=PLUM)

    phone(im, "app-session.png", (520, 1045), 1280, angle=-3)
    phone(im, "app-stats.png", (2475, 1045), 1280, angle=3)

    # Connecting rhythm line makes the two real experiences read as one loop.
    d.line((1510, 1750, 2300, 1750), fill=LINE, width=12)
    for x in (1660, 1905, 2150):
        d.ellipse((x - 25, 1725, x + 25, 1775), fill=CORAL if x == 1905 else PEACH, outline=CORAL, width=6)
    d.text((1630, 1855), "move  •  recover  •  repeat", font=font(48, True), fill=MUTED)
    return im.convert("RGB")


def contact_sheet(header_im, search_im):
    canvas = Image.new("RGB", (1600, 1280), "#F4EEE9")
    h = header_im.copy(); h.thumbnail((1480, 635))
    s = search_im.copy(); s.thumbnail((760, 505))
    canvas.paste(h, ((1600-h.width)//2, 55))
    canvas.paste(s, ((1600-s.width)//2, 735))
    canvas.save(OUT / "repbreak-creative-assets-preview.png", optimize=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    h = header(); s = search()
    h.save(OUT / "repbreak-product-page-header-3840x1646.png", optimize=True)
    s.save(OUT / "repbreak-search-results-3840x2560.png", optimize=True)
    contact_sheet(h, s)


if __name__ == "__main__":
    main()
