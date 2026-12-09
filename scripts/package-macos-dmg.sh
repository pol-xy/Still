#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT_PATH="$ROOT_DIR/apps/macos/Still.xcodeproj"
DERIVED_DATA="$ROOT_DIR/build/macos-universal"
STAGE_DIR="$ROOT_DIR/build/dmg-stage"
DIST_DIR="$ROOT_DIR/dist"
DMG_PATH="$DIST_DIR/Still-macOS.dmg"

echo "==> Building Universal (arm64 + x86_64) Release Still.app..."
rm -rf "$DERIVED_DATA" "$STAGE_DIR"
mkdir -p "$DIST_DIR"

xcodebuild build \
  -project "$PROJECT_PATH" \
  -scheme Still \
  -configuration Release \
  -derivedDataPath "$DERIVED_DATA" \
  ARCHS="arm64 x86_64" \
  ONLY_ACTIVE_ARCH=NO \
  CODE_SIGN_IDENTITY="-" \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGNING_ALLOWED=YES

APP_PATH="$DERIVED_DATA/Build/Products/Release/Still.app"

if [[ ! -d "$APP_PATH" ]]; then
  echo "Error: Still.app not found at $APP_PATH" >&2
  exit 1
fi

echo "==> Re-signing Universal bundle ad-hoc for clean local distribution..."
codesign --force --deep --sign - "$APP_PATH"

echo "==> Verifying Universal architectures & agent plist..."
lipo -info "$APP_PATH/Contents/MacOS/Still"
LS_UI_ELEMENT="$(/usr/libexec/PlistBuddy -c "Print :LSUIElement" "$APP_PATH/Contents/Info.plist")"
if [[ "$LS_UI_ELEMENT" != "true" ]]; then
  echo "Error: LSUIElement must be true (got $LS_UI_ELEMENT)" >&2
  exit 1
fi

rm -f "$DMG_PATH"

mkdir -p "$STAGE_DIR"
cp -R "$APP_PATH" "$STAGE_DIR/Still.app"

cat > "$STAGE_DIR/Read Me First.txt" <<'EOF'
Still — First-Run Setup (Unsigned Open-Source Build)
====================================================

1. Drag Still.app into your Applications folder.
2. Double-click Still in Applications.
   If macOS says: "Still Not Opened — Apple could not verify Still..."
   -> Click "Done" (do NOT click "Move to Trash").
   -> Open System Settings -> Privacy & Security.
   -> Scroll down and click "Open Anyway", then confirm "Open".
3. Click the Still icon in your top-right menu bar, click "Grant Access...",
   and toggle Still ON under Privacy & Security -> Accessibility.
EOF

if command -v create-dmg >/dev/null 2>&1; then
  echo "==> Packaging styled Still-macOS.dmg with create-dmg..."
  create-dmg \
    --volname "Still" \
    --window-pos 200 120 \
    --window-size 600 420 \
    --icon-size 100 \
    --icon "Still.app" 175 180 \
    --hide-extension "Still.app" \
    --app-drop-link 425 180 \
    --icon "Read Me First.txt" 300 325 \
    "$DMG_PATH" \
    "$STAGE_DIR"
else
  echo "==> Packaging Still-macOS.dmg with built-in macOS hdiutil..."
  ln -s /Applications "$STAGE_DIR/Applications"
  hdiutil create \
    -volname "Still" \
    -srcfolder "$STAGE_DIR" \
    -ov \
    -format UDZO \
    "$DMG_PATH"
fi

echo "==> Done! Output: $DMG_PATH"
ls -lh "$DMG_PATH"
