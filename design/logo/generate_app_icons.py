#!/usr/bin/env python3
"""Render the approved Daily Spark vector into every RepBreak brand asset.

Run: uv run --with pillow --with resvg-py python design/logo/generate_app_icons.py
The canonical paths were traced from the user's selected Higgsfield concept.
"""
from __future__ import annotations

import io
import json
from pathlib import Path

from PIL import Image, ImageDraw
import resvg_py

ROOT = Path(__file__).resolve().parents[2]
DESIGN = ROOT / "design/logo"
SPEC = json.loads((DESIGN / "daily-spark.json").read_text())
CORAL, INK, BACKGROUND = (SPEC[k] for k in ("coral", "ink", "background"))


def paths_svg(paths: list[dict], color: str) -> str:
    return "".join(
        f'<path fill="{color}" transform="translate({p["translate"][0]} {p["translate"][1]})" d="{p["d"]}"/>'
        for p in paths
    )


def svg(body: str, width: int = 1024, height: int = 1024) -> str:
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
            f'width="{width}" height="{height}"><title>RepBreak Daily Spark</title>{body}</svg>\n')


def mark_svg(color: str = CORAL, background: str | None = None) -> str:
    base = f'<rect width="1024" height="1024" fill="{background}"/>' if background else ""
    return svg(base + paths_svg(SPEC["markPaths"], color))


def render(source: str, width: int, height: int | None = None) -> Image.Image:
    return Image.open(io.BytesIO(resvg_py.svg_to_bytes(
        svg_string=source, width=width, height=height or width,
        skip_system_fonts=True,
    ))).convert("RGBA")


def make_master(size: int = 1024) -> Image.Image:
    # Opaque and square: iOS applies its own platform corner mask.
    return render(mark_svg(background=BACKGROUND), size).convert("RGB")


def save_resized(master: Image.Image, path: Path, size: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    master.resize((size, size), Image.Resampling.LANCZOS).save(path, format="PNG", optimize=True)


def write_generated(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)


def generate_ios(master: Image.Image) -> None:
    catalog = ROOT / "ios/RepBreak/Images.xcassets"
    icon_dir = catalog / "AppIcon.appiconset"
    specs = [("iphone", "20x20", "2x", 40), ("iphone", "20x20", "3x", 60),
             ("iphone", "29x29", "2x", 58), ("iphone", "29x29", "3x", 87),
             ("iphone", "40x40", "2x", 80), ("iphone", "40x40", "3x", 120),
             ("iphone", "60x60", "2x", 120), ("iphone", "60x60", "3x", 180),
             ("ios-marketing", "1024x1024", "1x", 1024)]
    images = []
    for idiom, logical_size, scale, pixels in specs:
        filename = f"repbreak-{logical_size.replace('x', '-')}-{scale}.png"
        save_resized(master, icon_dir / filename, pixels)
        images.append(dict(filename=filename, idiom=idiom, scale=scale, size=logical_size))
    write_generated(icon_dir / "Contents.json", json.dumps({"images": images, "info": {"author": "xcode", "version": 1}}, indent=2) + "\n")
    brand_dir = catalog / "BrandMark.imageset"
    images = []
    transparent = render(mark_svg(), 1024)
    for scale in (1, 2, 3):
        filename = f"brand-mark@{scale}x.png"
        save_resized(transparent, brand_dir / filename, 144 * scale)
        images.append(dict(filename=filename, idiom="universal", scale=f"{scale}x"))
    write_generated(brand_dir / "Contents.json", json.dumps({"images": images, "info": {"author": "xcode", "version": 1}}, indent=2) + "\n")


def android_vector(color: str, adaptive: bool = False) -> str:
    size = 108 if adaptive else 24
    viewport = 108 if adaptive else 1024
    body = ""
    for path in SPEC["markPaths"]:
        x, y = path["translate"]
        body += f'<group android:translateX="{x}" android:translateY="{y}"><path android:fillColor="{color}" android:pathData="{path["d"]}"/></group>'
    if adaptive:
        # The actual artwork stays inside the adaptive-icon 66dp safe circle.
        body = f'<group android:translateX="18" android:translateY="18" android:scaleX="0.0703125" android:scaleY="0.0703125">{body}</group>'
    return (f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{size}dp" '
            f'android:height="{size}dp" android:viewportWidth="{viewport}" android:viewportHeight="{viewport}">{body}</vector>\n')


def generate_android(master: Image.Image) -> None:
    res = ROOT / "android/app/src/main/res"
    for density, pixels in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
        folder = res / f"mipmap-{density}"
        save_resized(master, folder / "ic_launcher.png", pixels)
        rounded = master.resize((pixels, pixels), Image.Resampling.LANCZOS).convert("RGBA")
        mask = Image.new("L", (pixels * 4, pixels * 4))
        ImageDraw.Draw(mask).ellipse((0, 0, pixels * 4 - 1, pixels * 4 - 1), fill=255)
        rounded.putalpha(mask.resize((pixels, pixels), Image.Resampling.LANCZOS))
        rounded.save(folder / "ic_launcher_round.png", optimize=True)
    write_generated(res / "values/repbreak_brand.xml", f'<resources><color name="repbreak_icon_background">{BACKGROUND}</color></resources>\n')
    write_generated(res / "drawable/ic_repbreak_foreground.xml", android_vector(CORAL, adaptive=True))
    write_generated(res / "drawable/ic_repbreak_monochrome.xml", android_vector("#FFFFFF", adaptive=True))
    write_generated(res / "drawable/ic_stat_repbreak.xml", android_vector("#FFFFFF"))
    for version in (26, 33):
        monochrome = '<monochrome android:drawable="@drawable/ic_repbreak_monochrome"/>' if version == 33 else ""
        adaptive = ('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">'
                    '<background android:drawable="@color/repbreak_icon_background"/>'
                    f'<foreground android:drawable="@drawable/ic_repbreak_foreground"/>{monochrome}</adaptive-icon>\n')
        for name in ("ic_launcher", "ic_launcher_round"):
            write_generated(res / f"mipmap-anydpi-v{version}/{name}.xml", adaptive)


def generate_brand_exports(master: Image.Image) -> None:
    for name, color in (("color", CORAL), ("black", "#151515"), ("white", "#FFFFFF")):
        source = mark_svg(color)
        write_generated(DESIGN / f"repbreak-mark-{name}.svg", source)
        render(source, 1024).save(DESIGN / f"repbreak-mark-{name}.png", optimize=True)
    write_generated(DESIGN / "repbreak-app-icon.svg", mark_svg(background=BACKGROUND))
    save_resized(master, DESIGN / "repbreak-app-icon-production.png", 1024)
    word_scale = 760 / SPEC["wordmarkSize"][0]
    word_y = (400 - SPEC["wordmarkSize"][1] * word_scale) / 2
    lockup = svg('<g transform="scale(.390625)">' + paths_svg(SPEC["markPaths"], CORAL) + '</g>'
                 + f'<g transform="translate(400 {word_y}) scale({word_scale})">'
                 + paths_svg(SPEC["wordmarkPaths"], INK) + '</g>', 1200, 400)
    write_generated(DESIGN / "repbreak-lockup-horizontal.svg", lockup)
    render(lockup, 1200, 400).save(DESIGN / "repbreak-lockup-horizontal.png", optimize=True)
    write_generated(DESIGN / "repbreak-logo-board.svg", lockup)
    board = Image.new("RGB", (1200, 400), BACKGROUND)
    board.paste(render(lockup, 1200, 400), mask=render(lockup, 1200, 400).getchannel("A"))
    board.save(DESIGN / "repbreak-logo-board.png", optimize=True)
    mark = render(mark_svg(), 1024)
    for scale in (1, 2, 3):
        suffix = "" if scale == 1 else f"@{scale}x"
        save_resized(mark, ROOT / f"src/assets/brand/daily-spark{suffix}.png", 48 * scale)


if __name__ == "__main__":
    logo = make_master()
    generate_ios(logo)
    generate_android(logo)
    generate_brand_exports(logo)
    print("Generated Daily Spark: iOS, Android legacy/adaptive/themed/notification, splash, in-app and vector logo assets.")
