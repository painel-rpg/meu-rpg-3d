#!/usr/bin/env bash
# CI only. Start a clean phone, wait for the launcher, then exercise the installed game.
set -euo pipefail
trap 'adb logcat -d -s chromium:V AndroidRuntime:E ActivityManager:W > android.log || true' EXIT
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell wm size 720x1520
adb shell wm density 300
adb install build/Eclipse-de-Celestria.apk
adb shell am start -W -n com.painelrpg.eclipse/.MainActivity
python tests/android_smoke.py
