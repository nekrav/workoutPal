#!/bin/bash
set -euo pipefail

archive_path="${1:-}"
[[ -n "${archive_path}" && -d "${archive_path}" ]] || { echo "usage: $0 /path/to/RepBreak.xcarchive" >&2; exit 2; }
app_path="${archive_path}/Products/Applications/RepBreak.app"
app_plist="${app_path}/Info.plist"
framework_binary="${app_path}/Frameworks/hermes.framework/hermes"
dsym_dwarf="${archive_path}/dSYMs/hermes.framework.dSYM/Contents/Resources/DWARF/hermes"

plist_value() { /usr/libexec/PlistBuddy -c "Print :$2" "$1" 2>/dev/null || true; }
binary_minimum() { /usr/bin/xcrun vtool -show-build "$1" 2>/dev/null | /usr/bin/awk '/^[[:space:]]*minos / { print $2; exit }'; }
valid_version() { [[ "$1" =~ ^[0-9]+(\.[0-9]+){1,2}$ ]]; }
version_lte() {
  /usr/bin/awk -v left="$1" -v right="$2" 'BEGIN {
    split(left, l, "."); split(right, r, ".");
    for (i = 1; i <= 3; i++) {
      lv = (i in l) ? l[i] + 0 : 0; rv = (i in r) ? r[i] + 0 : 0;
      if (lv < rv) exit 0; if (lv > rv) exit 1;
    }
    exit 0;
  }'
}

[[ -d "${app_path}" ]] || { echo "error: archived RepBreak.app is missing" >&2; exit 1; }
app_minimum=$(plist_value "${app_plist}" MinimumOSVersion)
valid_version "${app_minimum}" || { echo "error: app MinimumOSVersion is missing or invalid: ${app_minimum:-missing}" >&2; exit 1; }
expected_bundle_id="${EXPECTED_BUNDLE_ID:-com.sarken.repbreak}"
expected_team_id="${EXPECTED_TEAM_ID:-95S2XCFL7Z}"
app_bundle_id=$(plist_value "${app_plist}" CFBundleIdentifier)
app_version=$(plist_value "${app_plist}" CFBundleShortVersionString)
app_build=$(plist_value "${app_plist}" CFBundleVersion)
[[ "${app_bundle_id}" == "${expected_bundle_id}" ]] || { echo "error: bundle ID is ${app_bundle_id:-missing}, expected ${expected_bundle_id}" >&2; exit 1; }
[[ -n "${app_version}" && -n "${app_build}" ]] || { echo "error: app version/build metadata is missing" >&2; exit 1; }

shopt -s nullglob
frameworks=("${app_path}"/Frameworks/*.framework)
for framework in "${frameworks[@]}"; do
  plist="${framework}/Info.plist"
  executable_name=$(plist_value "${plist}" CFBundleExecutable)
  minimum=$(plist_value "${plist}" MinimumOSVersion)
  binary="${framework}/${executable_name}"
  [[ -f "${plist}" && -n "${executable_name}" && -f "${binary}" ]] || { echo "error: malformed embedded framework: ${framework}" >&2; exit 1; }
  valid_version "${minimum}" || { echo "error: $(basename "${framework}") MinimumOSVersion is missing or invalid: ${minimum:-missing}" >&2; exit 1; }
  macho_minimum=$(binary_minimum "${binary}")
  valid_version "${macho_minimum}" || { echo "error: $(basename "${framework}") has no valid iOS LC_BUILD_VERSION minimum" >&2; exit 1; }
  [[ "${minimum}" == "${macho_minimum}" ]] || { echo "error: $(basename "${framework}") plist minimum ${minimum} differs from binary minimum ${macho_minimum}" >&2; exit 1; }
  version_lte "${minimum}" "${app_minimum}" || { echo "error: $(basename "${framework}") requires iOS ${minimum}, above app minimum ${app_minimum}" >&2; exit 1; }
  /usr/bin/codesign --verify --strict --verbose=2 "${framework}"
  echo "Framework verified: $(basename "${framework}") MinimumOSVersion=${minimum}"
done

[[ -s "${framework_binary}" ]] || { echo "error: archived Hermes framework binary is missing" >&2; exit 1; }
[[ -s "${dsym_dwarf}" ]] || { echo "error: archived Hermes DWARF file is missing" >&2; exit 1; }
framework_uuid=$(/usr/bin/xcrun dwarfdump --uuid "${framework_binary}" | /usr/bin/awk '{print $2}')
dsym_uuid=$(/usr/bin/xcrun dwarfdump --uuid "${dsym_dwarf}" | /usr/bin/awk '{print $2}')
[[ -n "${framework_uuid}" && "${framework_uuid}" == "${dsym_uuid}" ]] || { echo "error: Hermes framework UUID (${framework_uuid:-missing}) does not match dSYM UUID (${dsym_uuid:-missing})" >&2; exit 1; }
/usr/bin/xcrun dwarfdump --debug-info "${dsym_dwarf}" 2>/dev/null | /usr/bin/grep 'DW_TAG_compile_unit' >/dev/null || { echo "error: archived Hermes dSYM has no DWARF compile units" >&2; exit 1; }
/usr/bin/codesign --verify --deep --strict --verbose=2 "${app_path}"
team_id=$(/usr/bin/codesign -dvv "${app_path}" 2>&1 | /usr/bin/awk -F= '/^TeamIdentifier=/ { print $2; exit }')
[[ "${team_id}" == "${expected_team_id}" ]] || { echo "error: signing team is ${team_id:-missing}, expected ${expected_team_id}" >&2; exit 1; }
echo "Archive verified: bundle=${app_bundle_id} team=${team_id} version=${app_version} build=${app_build} appMinimum=${app_minimum}"
echo "Hermes genuine DWARF verified: UUID=${framework_uuid}"
