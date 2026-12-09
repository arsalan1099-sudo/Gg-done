#!/usr/bin/env bash
set -euo pipefail

evidence=device-evidence
remote_dump=/sdcard/go-saudi-window.xml
local_dump="$evidence/window.xml"

mkdir -p "$evidence"
capture_evidence() {
  local status=$?
  if (( status != 0 )); then
    adb exec-out screencap -p > "$evidence/failure.png" || true
    adb logcat -d -s AndroidRuntime ReactNativeJS > "$evidence/runtime.log" || true
    adb shell dumpsys activity activities > "$evidence/activities.log" || true
  fi
}
trap capture_evidence EXIT

adb install -r dist/go-saudi-prelaunch-test.apk
adb shell am start -W -n com.aasaa.gosaudi/.MainActivity
for (( attempt = 1; attempt <= 12; attempt++ )); do
  rm -f "$local_dump"
  if adb shell rm -f "$remote_dump" &&
     adb shell uiautomator dump "$remote_dump" >/dev/null &&
     adb pull "$remote_dump" "$local_dump" >/dev/null &&
     grep -Fq 'package="com.aasaa.gosaudi"' "$local_dump" &&
     grep -Fq 'GO SAUDI' "$local_dump" &&
     grep -Eq 'تسوق حسب الفئة|Explore categories' "$local_dump"; then
    adb exec-out screencap -p > "$evidence/home.png"
    test -s "$evidence/home.png"
    exit 0
  fi
  sleep 5
done

echo 'Marketplace UI not rendered on Android; inspect screenshot and logs.' >&2
exit 1
