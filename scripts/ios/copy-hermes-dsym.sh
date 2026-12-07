#!/bin/bash

set -euo pipefail

# RN 0.71 source-built Hermes is not a vendored pod framework, so CocoaPods
# does not embed it. Copy and sign it for Debug as well as Release builds.
source_framework="${PODS_ROOT}/hermes-engine/destroot/Library/Frameworks/${PLATFORM_NAME}/hermes.framework"
embedded_framework="${TARGET_BUILD_DIR}/${FRAMEWORKS_FOLDER_PATH}/hermes.framework"
if [[ ! -s "${source_framework}/hermes" ]]; then
  echo "error: Source-built Hermes framework is missing: ${source_framework}" >&2
  exit 1
fi
mkdir -p "${TARGET_BUILD_DIR}/${FRAMEWORKS_FOLDER_PATH}"
/usr/bin/ditto "${source_framework}" "${embedded_framework}"
if [[ "${CODE_SIGNING_ALLOWED:-NO}" == "YES" ]]; then
  /usr/bin/codesign --force --sign "${EXPANDED_CODE_SIGN_IDENTITY:?Missing signing identity}" --timestamp=none "${embedded_framework}"
fi

if [[ "${CONFIGURATION:-}" != "Release" || "${PLATFORM_NAME:-}" != "iphoneos" ]]; then
  exit 0
fi

source_dsym="${PODS_ROOT}/hermes-engine/destroot/Library/Frameworks/${PLATFORM_NAME}/hermes.framework.dSYM"
source_dwarf="${source_dsym}/Contents/Resources/DWARF/hermes"
destination_dsym="${DWARF_DSYM_FOLDER_PATH}/hermes.framework.dSYM"

if [[ ! -s "${source_dwarf}" ]]; then
  echo "error: Genuine source-built Hermes dSYM not found at ${source_dwarf}" >&2
  exit 1
fi

if ! /usr/bin/xcrun dwarfdump --debug-info "${source_dwarf}" 2>/dev/null | /usr/bin/grep 'DW_TAG_compile_unit' >/dev/null; then
  echo "error: Hermes dSYM has no DWARF compile units: ${source_dwarf}" >&2
  exit 1
fi

/bin/rm -rf "${destination_dsym}"
/usr/bin/ditto "${source_dsym}" "${destination_dsym}"

framework_binary="${TARGET_BUILD_DIR}/${FRAMEWORKS_FOLDER_PATH}/hermes.framework/hermes"
framework_bundle="${TARGET_BUILD_DIR}/${FRAMEWORKS_FOLDER_PATH}/hermes.framework"
framework_plist="${framework_bundle}/Info.plist"
framework_uuid=$(/usr/bin/xcrun dwarfdump --uuid "${framework_binary}" | /usr/bin/awk '{print $2}')
dsym_uuid=$(/usr/bin/xcrun dwarfdump --uuid "${destination_dsym}" | /usr/bin/awk '{print $2}')

if [[ -z "${framework_uuid}" || "${framework_uuid}" != "${dsym_uuid}" ]]; then
  echo "error: Hermes framework UUID (${framework_uuid:-missing}) does not match dSYM UUID (${dsym_uuid:-missing})" >&2
  exit 1
fi

# CMake can omit the framework deployment key even though Hermes' build recipe
# requests it. Read the authoritative value from the compiled Mach-O, require
# it to match the app build setting, and repair metadata before signing.
binary_minimum=$(/usr/bin/xcrun vtool -show-build "${framework_binary}" | /usr/bin/awk '/^[[:space:]]*minos / { print $2; exit }')
if [[ ! "${binary_minimum}" =~ ^[0-9]+(\.[0-9]+){1,2}$ ]]; then
  echo "error: Hermes LC_BUILD_VERSION has no valid iOS minimum" >&2
  exit 1
fi
if [[ -z "${IPHONEOS_DEPLOYMENT_TARGET:-}" || "${binary_minimum}" != "${IPHONEOS_DEPLOYMENT_TARGET}" ]]; then
  echo "error: Hermes binary minimum (${binary_minimum}) does not match app build minimum (${IPHONEOS_DEPLOYMENT_TARGET:-missing})" >&2
  exit 1
fi
if [[ ! -f "${framework_plist}" ]]; then
  echo "error: Hermes framework Info.plist is missing" >&2
  exit 1
fi
/usr/libexec/PlistBuddy -c "Set :MinimumOSVersion ${binary_minimum}" "${framework_plist}" 2>/dev/null || \
  /usr/libexec/PlistBuddy -c "Add :MinimumOSVersion string ${binary_minimum}" "${framework_plist}"
plist_minimum=$(/usr/libexec/PlistBuddy -c 'Print :MinimumOSVersion' "${framework_plist}")
if [[ "${plist_minimum}" != "${binary_minimum}" ]]; then
  echo "error: Hermes plist minimum (${plist_minimum:-missing}) does not match binary minimum (${binary_minimum})" >&2
  exit 1
fi

if [[ "${CODE_SIGNING_ALLOWED:-NO}" == "YES" ]]; then
  if [[ -z "${EXPANDED_CODE_SIGN_IDENTITY:-}" ]]; then
    echo "error: Xcode did not provide a signing identity for Hermes" >&2
    exit 1
  fi
  /usr/bin/codesign --force --sign "${EXPANDED_CODE_SIGN_IDENTITY}" --timestamp=none "${framework_bundle}"
fi

echo "Hermes dSYM staged with UUID ${dsym_uuid}; MinimumOSVersion=${binary_minimum}"
