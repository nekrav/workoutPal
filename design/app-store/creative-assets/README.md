# RepBreak App Store creative assets

Two coordinated, full-resolution creative assets built from RepBreak's actual brand mark and untouched simulator screenshots. The compositions use the established cream (`#FFFBF8`), coral (`#FF704B`), plum (`#33263B`), peach, and sage palette.

## Deliverables

- `repbreak-product-page-header-3840x1646.png` — 21:9 product page header
- `repbreak-search-results-3840x2560.png` — 3:2 search results creative
- `repbreak-creative-assets-preview.png` — smaller review contact sheet
- `render_assets.py` — editable Pillow composition/render source

## Source assets

- `design/logo/repbreak-app-icon-production.png`
- `design/marketing/originals/app-home.png`
- `design/marketing/originals/app-session.png`
- `design/marketing/originals/app-stats.png`
- `server/src/public/landing/mark.svg`

The app screenshots are composited as supplied; their UI is not redrawn or invented.

## Render

From the repository root:

```sh
python3 design/app-store/creative-assets/render_assets.py
```

Requires Pillow. The script uses the system San Francisco font and always flattens final artwork to opaque RGB PNG.

## Apple references

- [App Store asset best practices](https://developer.apple.com/app-store/asset-best-practices/)
- [Creative asset specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications)

Apple currently specifies 3840×1646 for the 21:9 header and up to 3840×2560 for the 3:2 search asset, with PNG/JPEG supported and no alpha/transparency. The layouts use conservative central padding, but final cropping and acceptance must still be checked in App Store Connect Preview; this package does not claim official template certification or Apple approval.
