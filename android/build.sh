#!/usr/bin/env bash
# Build the Java host and the complete local WebGL game using only Android SDK tools.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK}"
tools="${ANDROID_HOME}/build-tools/35.0.0"
jar="${ANDROID_HOME}/platforms/android-35/android.jar"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{classes,dex,res/drawable-nodpi,assets} build
cp -R index.html styles src "$tmp/assets/"
inkscape android/seal.svg --export-width=512 --export-filename="$tmp/res/drawable-nodpi/seal.png"
"$tools/aapt2" compile --dir "$tmp/res" -o "$tmp/res.zip"
"$tools/aapt2" link -I "$jar" --manifest android/AndroidManifest.xml -A "$tmp/assets" -o "$tmp/base.apk" "$tmp/res.zip"
javac -encoding UTF-8 --release 11 -classpath "$jar" -d "$tmp/classes" android/MainActivity.java
"$tools/d8" --lib "$jar" --min-api 24 --release --output "$tmp/dex" "$tmp"/classes/com/painelrpg/eclipse/*.class
(cd "$tmp/dex"; zip -q -0 "$tmp/base.apk" classes.dex)
"$tools/zipalign" -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
# For local development point CELESTRIA_KEYSTORE to a private persistent keystore.
if [[ -z "${CELESTRIA_KEYSTORE:-}" ]]; then
  export CELESTRIA_KEYSTORE="$tmp/test.p12"
  export CELESTRIA_PASS="$(openssl rand -hex 18)"
  keytool -genkeypair -keystore "$CELESTRIA_KEYSTORE" -storepass:env CELESTRIA_PASS -alias celestria \
    -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Eclipse de Celestria - Teste"
fi
apk=build/Eclipse-de-Celestria.apk
"$tools/apksigner" sign --ks "$CELESTRIA_KEYSTORE" --ks-pass env:CELESTRIA_PASS --ks-key-alias celestria --out "$apk" "$tmp/aligned.apk"
"$tools/apksigner" verify --verbose "$apk"
"$tools/zipalign" -c 4 "$apk"
"$tools/aapt" dump badging "$apk"
sha256sum "$apk"
