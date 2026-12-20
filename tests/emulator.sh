#!/usr/bin/env bash
# CI only. Start a clean phone, wait for the launcher, then exercise the installed game.
set -euo pipefail
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
avd='system-images;android-34;google_apis;x86_64'
sdkmanager "emulator" "$avd" >sdk-install.log 2>&1
echo no | avdmanager create avd -n eclipse -k "$avd" --device pixel_5 --force
sudo setfacl -m "u:$(whoami):rw" /dev/kvm
adb start-server
emulator -avd eclipse -no-window -gpu swiftshader -noaudio -no-boot-anim -no-snapshot -accel on -cores 2 -memory 3072 >emulator.log 2>&1 &
pid=$!
cleanup(){
  timeout 8 adb logcat -d -s chromium:V AndroidRuntime:E ActivityManager:W > android.log || true
  kill "$pid" || true
}
trap cleanup EXIT
for i in {1..100}; do
  if ! kill -0 "$pid"; then tail -60 emulator.log; exit 1; fi
  if [[ "$(timeout 3 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)" == 1 ]]; then break; fi
  sleep 2
done
timeout 15 adb shell input keyevent 82
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell wm size 720x1520
adb shell wm density 300
adb install build/Eclipse-de-Celestria.apk
adb shell am start -W -n com.painelrpg.eclipse/.MainActivity
python tests/android_smoke.py
