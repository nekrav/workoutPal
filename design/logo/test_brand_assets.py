"""Regression checks for approved brand geometry and platform icon contracts."""
import json
import unittest
import xml.etree.ElementTree as ET
from typing import cast

from PIL import Image, ImageChops

from generate_app_icons import ROOT, SPEC, make_master, mark_svg, render

ANDROID = "{http://schemas.android.com/apk/res/android}"


class BrandAssetsTest(unittest.TestCase):
    def test_three_part_approved_silhouette(self):
        self.assertEqual(len(SPEC['markPaths']), 3)
        source = Image.open(ROOT / 'design/logo/source/daily-spark-icon-concept.png').convert('RGB')
        r, g, b = source.split()
        high = ImageChops.lighter(ImageChops.lighter(r, g), b)
        low = ImageChops.darker(ImageChops.darker(r, g), b)
        expected = ImageChops.multiply(ImageChops.subtract(high, low).point([255 if v > 65 else 0 for v in range(256)]), high.point([255 if v > 110 else 0 for v in range(256)]))
        actual = render(mark_svg(), 1024).getchannel('A').point([255 if v > 127 else 0 for v in range(256)])
        intersection = ImageChops.darker(expected, actual).histogram()[255]
        union = ImageChops.lighter(expected, actual).histogram()[255]
        self.assertGreater(intersection / union, .97)

    def test_ios_manifest_sizes_and_master_pixels(self):
        folder = ROOT / 'ios/RepBreak/Images.xcassets/AppIcon.appiconset'
        manifest = json.loads((folder / 'Contents.json').read_text())
        self.assertEqual(len(manifest['images']), 9)
        master = make_master()
        for item in manifest['images']:
            size = int(float(item['size'].split('x')[0]) * int(item['scale'][0]))
            with Image.open(folder / item['filename']) as icon:
                self.assertEqual(icon.size, (size, size))
                self.assertEqual(icon.mode, 'RGB')
                expected = master.resize((size, size), Image.Resampling.LANCZOS)
                self.assertIsNone(ImageChops.difference(icon, expected).getbbox())

    def test_android_legacy_and_round(self):
        for density, size in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
            folder = ROOT / f'android/app/src/main/res/mipmap-{density}'
            with Image.open(folder / 'ic_launcher.png') as icon:
                self.assertEqual(icon.size, (size, size))
                self.assertEqual(icon.mode, 'RGB')
            with Image.open(folder / 'ic_launcher_round.png') as icon:
                self.assertEqual(icon.size, (size, size))
                self.assertEqual(cast(tuple[int, ...], icon.getpixel((0, 0)))[3], 0)
                self.assertEqual(cast(tuple[int, ...], icon.getpixel((size // 2, size // 2)))[3], 255)

    def test_adaptive_and_themed_resources(self):
        res = ROOT / 'android/app/src/main/res'
        for version in (26, 33):
            for name in ('ic_launcher', 'ic_launcher_round'):
                xml = ET.parse(res / f'mipmap-anydpi-v{version}/{name}.xml').getroot()
                foreground = xml.find('foreground')
                assert foreground is not None
                self.assertEqual(foreground.get(ANDROID + 'drawable'), '@drawable/ic_repbreak_foreground')
                self.assertEqual(xml.find('monochrome') is not None, version == 33)
        foreground = ET.parse(res / 'drawable/ic_repbreak_foreground.xml').getroot()
        group = foreground.find('group')
        assert group is not None
        self.assertEqual(group.get(ANDROID + 'scaleX'), '0.0703125')
        self.assertEqual(group.get(ANDROID + 'translateX'), '18')
        # Actual glyph is safely inside the 66dp circular adaptive mask.
        alpha = render(mark_svg(), 72).getchannel('A')
        for y in range(72):
            for x in range(72):
                if cast(int, alpha.getpixel((x, y))) > 127:
                    self.assertLessEqual((x + 18 - 54) ** 2 + (y + 18 - 54) ** 2, 33 ** 2)

    def test_notification_is_white_vector_not_launcher_square(self):
        xml = ET.parse(ROOT / 'android/app/src/main/res/drawable/ic_stat_repbreak.xml').getroot()
        paths = xml.findall('.//path')
        self.assertEqual(len(paths), 3)
        self.assertTrue(all(p.get(ANDROID + 'fillColor') == '#FFFFFF' for p in paths))
        source = (ROOT / 'src/services/notifications.ts').read_text()
        self.assertEqual(source.count("smallIcon: 'ic_stat_repbreak'"), 2)
        self.assertNotIn("smallIcon: 'ic_launcher'", source)

    def test_vector_exports_are_real_paths(self):
        folder = ROOT / 'design/logo'
        for name in ['repbreak-mark-color.svg', 'repbreak-mark-black.svg', 'repbreak-mark-white.svg', 'repbreak-lockup-horizontal.svg', 'repbreak-app-icon.svg', 'repbreak-logo-board.svg']:
            text = (folder / name).read_text()
            self.assertIn('<path ', text)
            self.assertNotIn('<image', text)
            self.assertNotIn('M330 775', text)
            self.assertNotIn('#58CC02', text)
        with Image.open(folder / 'repbreak-lockup-horizontal.png') as logo:
            self.assertEqual(logo.mode, 'RGBA')
            self.assertEqual(cast(tuple[int, ...], logo.getpixel((0, 0)))[3], 0)

    def test_splash_and_in_app_assets(self):
        self.assertIn('image="BrandMark"', (ROOT / 'ios/RepBreak/LaunchScreen.storyboard').read_text())
        for scale in (1, 2, 3):
            suffix = '' if scale == 1 else f'@{scale}x'
            with Image.open(ROOT / f'src/assets/brand/daily-spark{suffix}.png') as icon:
                self.assertEqual(icon.size, (48 * scale, 48 * scale))
                self.assertEqual(icon.mode, 'RGBA')


if __name__ == '__main__':
    unittest.main()
