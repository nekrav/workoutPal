# RepBreak native marketing captures

These images are genuine iOS Simulator captures of the Release build, populated
with local-only demo data. The simulator database is separate from every server
and production datastore.

## Reproduce

1. Build and install the Release simulator app.
2. Launch it once so `repbreak.db` and the bundled exercise library are created.
3. Terminate the app and seed its isolated data container:

   ```sh
   scripts/marketing/seed-simulator-demo.sh <booted-simulator-udid>
   ```

4. Relaunch the app. Use `idb ui describe-all` and `idb ui tap` to navigate,
   then capture with `xcrun simctl io <udid> screenshot <file>.png`.

The seed script validates that its target is a booted simulator, resolves only
`com.milleniumgroup.repbreak`, and writes only that app's local SQLite database.
It creates a sibling `.pre-marketing-demo` backup before changing any rows.
Because RepBreak refreshes bundled exercise rows on launch, the seed also adds a
simulator-local SQLite trigger that restores the three demo plan links after
that refresh. The trigger never leaves the isolated app container.

## Files

`originals/` holds untouched, full-resolution simulator PNGs. Optimized landing
copies live in `server/src/public/landing/` as `app-*.png`; they are resized from
the originals and never generated or mocked.
