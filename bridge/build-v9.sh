#!/bin/sh
set -eu
bridge_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
project_dir=$(dirname "$bridge_dir")
build_dir=$(mktemp -d /tmp/selah-bridge-v9.XXXXXX)
bundle="$build_dir/Selah Bridge.app"
mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Resources"
unzip -q "$project_dir/public/downloads/Selah-Bridge-v8.zip" 'Selah Bridge.app/Contents/Resources/SelahBridge.icns' -d "$build_dir"
cp "$bridge_dir/Info-v9.plist" "$bundle/Contents/Info.plist"
cp "$bridge_dir/INSTALL-v9.txt" "$build_dir/Установка.txt"
xcrun clang -fobjc-arc -framework Cocoa -framework ApplicationServices -mmacosx-version-min=13.0 -arch arm64 -arch x86_64 "$bridge_dir/SelahBridge.m" -o "$bundle/Contents/MacOS/SelahBridge"
codesign --force --sign - "$bundle"
codesign --verify --deep --strict "$bundle"
plutil -lint "$bundle/Contents/Info.plist"
ditto -c -k --norsrc --keepParent "$bundle" "$project_dir/public/downloads/Selah-Bridge-v9.zip"
(cd "$build_dir" && zip -q "$project_dir/public/downloads/Selah-Bridge-v9.zip" 'Установка.txt')
printf 'App packaged: %s\n' "$project_dir/public/downloads/Selah-Bridge-v9.zip"
printf 'Build folder: %s\n' "$build_dir"
