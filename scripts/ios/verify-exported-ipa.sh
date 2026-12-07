#!/bin/bash
set -euo pipefail

ipa_path="${1:-}"
[[ -n "${ipa_path}" && -f "${ipa_path}" ]] || { echo "usage: $0 /path/to/RepBreak.ipa" >&2; exit 2; }
scratch=$(/usr/bin/mktemp -d "${TMPDIR:-/tmp}/repbreak-ipa.XXXXXX")
trap '/bin/rm -rf "${scratch}"' EXIT
/usr/bin/ditto -x -k "${ipa_path}" "${scratch}"
app_paths=("${scratch}"/Payload/*.app)
[[ ${#app_paths[@]} -eq 1 ]] || { echo "error: IPA must contain exactly one app" >&2; exit 1; }
app_path="${app_paths[0]}"
app_minimum=$(/usr/libexec/PlistBuddy -c 'Print :MinimumOSVersion' "${app_path}/Info.plist" 2>/dev/null || true)
[[ "${app_minimum}" =~ ^[0-9]+(\.[0-9]+){1,2}$ ]] || { echo "error: exported app MinimumOSVersion is invalid" >&2; exit 1; }
app_bundle_id=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "${app_path}/Info.plist" 2>/dev/null || true)
app_version=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "${app_path}/Info.plist" 2>/dev/null || true)
app_build=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' "${app_path}/Info.plist" 2>/dev/null || true)
[[ "${app_bundle_id}" == "${EXPECTED_BUNDLE_ID:-com.sarken.repbreak}" ]] || { echo "error: exported bundle ID is ${app_bundle_id:-missing}" >&2; exit 1; }
[[ -n "${app_version}" && -n "${app_build}" ]] || { echo "error: exported app version/build metadata is missing" >&2; exit 1; }

shopt -s nullglob
for framework in "${app_path}"/Frameworks/*.framework; do
  plist="${framework}/Info.plist"
  executable=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "${plist}" 2>/dev/null || true)
  plist_minimum=$(/usr/libexec/PlistBuddy -c 'Print :MinimumOSVersion' "${plist}" 2>/dev/null || true)
  binary_minimum=$(/usr/bin/xcrun vtool -show-build "${framework}/${executable}" 2>/dev/null | /usr/bin/awk '/^[[:space:]]*minos / { print $2; exit }')
  [[ -n "${plist_minimum}" && "${plist_minimum}" == "${binary_minimum}" ]] || { echo "error: exported $(basename "${framework}") plist/binary minimum mismatch (${plist_minimum:-missing}/${binary_minimum:-missing})" >&2; exit 1; }
  /usr/bin/awk -v framework="${plist_minimum}" -v app="${app_minimum}" 'BEGIN {
    split(framework, f, "."); split(app, a, ".");
    for (i = 1; i <= 3; i++) { fv = (i in f) ? f[i] + 0 : 0; av = (i in a) ? a[i] + 0 : 0; if (fv < av) exit 0; if (fv > av) exit 1; }
    exit 0;
  }' || { echo "error: exported $(basename "${framework}") requires iOS ${plist_minimum}, above app minimum ${app_minimum}" >&2; exit 1; }
  /usr/bin/codesign --verify --strict --verbose=2 "${framework}"
  echo "Exported framework verified: $(basename "${framework}") MinimumOSVersion=${plist_minimum}"
done
/usr/bin/codesign --verify --deep --strict --verbose=2 "${app_path}"
team_id=$(/usr/bin/codesign -dvv "${app_path}" 2>&1 | /usr/bin/awk -F= '/^TeamIdentifier=/ { print $2; exit }')
[[ "${team_id}" == "${EXPECTED_TEAM_ID:-95S2XCFL7Z}" ]] || { echo "error: exported signing team is ${team_id:-missing}" >&2; exit 1; }
echo "Exported IPA verified: $(basename "${ipa_path}") bundle=${app_bundle_id} team=${team_id} version=${app_version} build=${app_build} appMinimum=${app_minimum}"
