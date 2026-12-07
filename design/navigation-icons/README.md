# RepBreak • Navigation marks

Six original, hand-authored vector constructions for the existing playful health UI. No stock paths, icon fonts, emoji, or traced assets. Scope is artwork only; application integration is intentionally not included.

## Design system

- **Grid:** `viewBox="0 0 28 28"`; nominal display **24 × 24 React Native points**.
- **Geometry:** predominantly 2.1-unit rounded outlines with rounded joins, softened corners, and generous outer clearance. Slightly adjusted interior strokes preserve small details. Forms occupy approximately the central 22 units, allowing wide roof/trophy silhouettes without cropping.
- **Inactive:** monochrome slate `#718096`, a deliberate cooler, stronger icon neutral than the current `textMuted`. No theme file was modified.
- **Active:** the existing theme's `primary #58CC02`, `primaryEdge #46A302`, `blue #1CB0F6`, and `blueEdge #1899D6`. White reversals appear only inside colored bodies. The outside canvas stays transparent.
- **Selection:** outline bodies become filled bodies. Selection is not color-only, and the original silhouette remains recognizable. Preserve the existing selected tab's `blueSoft #DDF4FF` background and blue border.
- **Fit:** designed against `App.tsx`'s white tab bar, rounded 12-point selected tiles, 2-point borders, and small bold labels. Do not stretch icons or increase their size to compensate for individual shapes.

## The six metaphors

| Asset key | Existing label | Metaphor / decision |
|---|---|---|
| `home` | Home | Soft-roofed house; open door provides a true transparent counter in the filled state. Blue roof and green body echo the app's two principal colors. |
| `plans` | Plan | Compact two-ring calendar with a generous check; filled blue page and green header distinguish scheduled activity. |
| `library` | Library | Training manual with a small dumbbell, connecting the library destination to exercises. Quiet page seam avoids competing with the dumbbell. This intentionally relies on the visible Library label for destination precision. |
| `reminders` | Alerts | Friendly bell with a separated clapper and a short shoulder highlight. Broad green dome remains legible at small sizes. |
| `stats` | Stats | Three ascending bars with real gaps between them; the tallest is green in the selected state. Broad enough to sit comfortably beside house and trophy. |
| `ranks` | Ranks | Open-handled trophy with a check-shaped achievement mark; green cup, blue handles and pedestal. Recognition comes from the trophy silhouette before the internal detail. |

## Exact deliverable locations

- **Runtime PNGs:** `src/assets/navigation/`
- **Editable SVG sources:** `design/navigation-icons/svg/`
- **Contact sheet:** `design/navigation-icons/contact-sheet.png` (1440 × 1040)
- **Machine-readable paths, density, dimensions, palette, and SHA-256:** `design/navigation-icons/manifest.json`
- **Actual rendering checks and alpha bounds per export:** `design/navigation-icons/verification.json`
- **Reproducible original geometry / renderer:** `design/navigation-icons/generate.py`

For each key `home`, `plans`, `library`, `reminders`, `stats`, `ranks`, filenames are exactly:

```text
src/assets/navigation/<key>.png              24 × 24
src/assets/navigation/<key>@2x.png           48 × 48
src/assets/navigation/<key>@3x.png           72 × 72
src/assets/navigation/<key>-active.png       24 × 24
src/assets/navigation/<key>-active@2x.png    48 × 48
src/assets/navigation/<key>-active@3x.png    72 × 72

design/navigation-icons/svg/<key>.svg
design/navigation-icons/svg/<key>-active.svg
```

Total: **36 transparent PNG assets and 12 original SVG sources**. The contact sheet is separate from the runtime assets.

## React Native handoff

Use static literal `require` entries for Metro. Example only (no application file changed):

```tsx
const homeIcon = selected
  ? require('./src/assets/navigation/home-active.png')
  : require('./src/assets/navigation/home.png');

<Image
  source={homeIcon}
  style={{width: 24, height: 24}}
  resizeMode="contain"
  accessible={false}
/>
```

Metro selects the density suffix automatically. Do not `require()` a dynamically constructed path. Do not set `tintColor`: that would discard the intentional two-color active artwork. Keep the text label, accessible button name, and selected accessibility state on the enclosing tab. No SVG runtime library is needed. Existing labels and tab layout need not change.

## Rendering and verification

The repository had no locally resolvable Sharp, resvg-js, or canvas renderer, and system Python had neither Pillow nor CairoSVG. Rendering instead used **resvg-py**, backed by Rust resvg, with Pillow for compositing and validation, through an isolated `uv run` environment. No runtime dependency or package/lockfile was added.

Rebuild from repository root:

```sh
uv run --with resvg-py --with pillow python design/navigation-icons/generate.py
```

The generator writes only the two owned directories. Each density renders directly from vector geometry, not from a smaller PNG. Actual assertions passed for all 36 images:

- Exact dimensions 24/48/72 pixels, as appropriate.
- RGBA canvas, alpha range 0–255, fully transparent corners.
- Nonempty painted bounds strictly inside each image (no edge clipping).
- Different actual PNG bytes for each active/inactive pair.

A separate measured alpha-coverage comparison at 24px confirmed increased painted mass independent of hue: Home **1.56×**, Plan **1.82×**, Library **1.84×**, Alerts **1.85×**, Stats **1.35×**, Ranks **1.42×** (active relative to inactive, rounded). These are coverage measurements, not an accessibility certification.

## Visual review and iteration

The initial contact sheet was inspected with image analysis. Its material concerns were Library's crowded spine/page detail, nearly touching Stats bars, and Home's fussy light doorway trim. The final geometry removes Library's decorative spine stripe, strengthens the dumbbell plates, quiets its page seam, opens the Stats gaps, and gives the Home doorway a single green edge.

The regenerated final contact sheet was visually inspected again: no apparent clipping or remaining material defects; all six small silhouettes remained recognizable and the outline/filled states remained distinct. The sheet uses the actual shipped 24px PNG files in its small navigation rows, not enlarged artwork substituted for them.

**Remaining integration QA:** actual iOS/Android tab rendering and density selection have not been exercised on a device or simulator in this asset-only task. No physical-device installation was performed. No app code, tests, native files, theme tokens, package files, or pre-existing dirty files were modified.
