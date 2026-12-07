# RepBreak — Daily Spark identity

The user selected concept 03, Daily Spark: a coral three-part movement symbol with a dark-plum RepBreak wordmark. The approved Higgsfield source is preserved in `source/`; `daily-spark.json` holds actual vector paths traced from that artwork, including the original wordmark outlines. The SVGs contain paths, not embedded raster images or font substitutions.

- Coral: `#FF704B`; wordmark: `#33263B`; launcher background: `#FFFBF8`.
- `repbreak-app-icon-production.png`: opaque 1024×1024 iOS/store master, no baked-in rounded corners.
- `repbreak-mark-{color,black,white}.{svg,png}`: transparent symbol exports.
- `repbreak-lockup-horizontal.{svg,png}`: transparent horizontal logo.
- `repbreak-logo-board.{svg,png}`: logo presentation exports.

## Rebuild and verify

```sh
uv run --with pillow --with resvg-py python design/logo/generate_app_icons.py
uv run --with pillow --with resvg-py python -m unittest discover -s design/logo -p 'test_*.py' -v
```

The generator updates all existing iOS icon sizes and Android launcher densities, true round launcher masks, Android adaptive/themed icons, a white-on-transparent Android notification vector, the native iOS launch-screen mark, and transparent React Native brand images at 1×/2×/3×. Adaptive artwork is inset within the platform's safe circle. Home uses the coral mark beside theme-aware accessible brand text; navigation/action artwork and the rest of the app's theme remain unchanged.

The previous identity was backed up outside the repository before replacement. No backend changes or store-listing publication are required for these bundled app assets. Installing the updated app does not alter its bundle ID or user database.
