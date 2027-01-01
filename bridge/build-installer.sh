#!/bin/sh
# Package the existing v9 app without rebuilding or changing its signature.
set -eu
bridge_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
project_dir=$(dirname "$bridge_dir")
build_dir=$(mktemp -d /private/tmp/selah-bridge-installer.XXXXXX)
bundle="$build_dir/Selah Bridge.app"
output="$project_dir/public/downloads/Selah-Bridge-Installer.pkg"

unzip -q "$project_dir/public/downloads/Selah-Bridge-v9.zip" 'Selah Bridge.app/*' -d "$build_dir"
codesign --verify --deep --strict "$bundle"
plutil -lint "$bundle/Contents/Info.plist"
test "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$bundle/Contents/Info.plist")" = 'ru.selahworship.bridge'
test "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$bundle/Contents/Info.plist")" = '9.1'
architectures=$(lipo -archs "$bundle/Contents/MacOS/SelahBridge")
case " $architectures " in *' arm64 '*) ;; *) exit 1 ;; esac
case " $architectures " in *' x86_64 '*) ;; *) exit 1 ;; esac

mkdir -p "$build_dir/root/Applications"
ditto --norsrc --noextattr --noacl "$bundle" "$build_dir/root/Applications/Selah Bridge.app"
pkgbuild --analyze --root "$build_dir/root" "$build_dir/components.plist"
# Always install in /Applications, not another copy found in Downloads.
/usr/libexec/PlistBuddy -c 'Add :0:BundleIsRelocatable bool false' "$build_dir/components.plist" 2>/dev/null || \
  /usr/libexec/PlistBuddy -c 'Set :0:BundleIsRelocatable false' "$build_dir/components.plist"
/usr/libexec/PlistBuddy -c 'Set :0:BundleOverwriteAction upgrade' "$build_dir/components.plist"
pkgbuild --root "$build_dir/root" --component-plist "$build_dir/components.plist" \
  --identifier ru.selahworship.bridge.installer --version 9.1 \
  --install-location / --ownership recommended "$build_dir/SelahBridge-component.pkg"
productbuild --distribution "$bridge_dir/installer/distribution.xml" \
  --resources "$bridge_dir/installer" --package-path "$build_dir" \
  "$build_dir/Selah-Bridge-Installer.pkg"
# Validate the package's extracted app without installing or launching it.
pkgutil --expand-full "$build_dir/Selah-Bridge-Installer.pkg" "$build_dir/expanded"
installed="$build_dir/expanded/SelahBridge-component.pkg/Payload/Applications/Selah Bridge.app"
codesign --verify --deep --strict "$installed"
cmp "$bundle/Contents/MacOS/SelahBridge" "$installed/Contents/MacOS/SelahBridge"
cp "$build_dir/Selah-Bridge-Installer.pkg" "$output"
shasum -a 256 "$output"
printf 'Installer: %s\nBuild folder: %s\n' "$output" "$build_dir"
