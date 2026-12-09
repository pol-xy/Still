<p align="center">
  <img src="assets/still-app-icon-1024.png" width="112" height="112" alt="Still Logo" />
</p>

<h1 align="center">Still</h1>

<p align="center">
  <strong>Pause to clean. Zero shutdowns.</strong><br />
  An open-source, lightweight menu bar &amp; system tray utility for <strong>macOS</strong> and <strong>Windows</strong> that temporarily freezes your keyboard and trackpad so you can wipe your laptop without powering down.
</p>

---

## Highlights

- **Selective Input Lock:** Freeze **Keyboard Only**, **Trackpad Only**, or **Both**—blocking keys, shortcuts, top-row media keys, clicks, scrolling, and trackpad gestures.
- **Bounded Safety Timers:** Quick presets (`30s`, `1m`, `2m`, `3m`) plus an expandable **Custom** timer safely clamped between **5 seconds and 15 minutes**.
- **Dim Screen for Cleaning:** Optional `93%` deep near-black multi-monitor overlay that makes dust and fingerprints stand out while keeping your Mac or PC awake.
- **Bulletproof Failsafes:** Key-repeat-independent **Hold `Esc` for 3 seconds** emergency unlock (works in every mode, including Trackpad-Only), plus automatic unlock on sleep or app exit.
- **Zero-Trust Privacy:** 100% offline, zero telemetry, zero network requests, no keystrokes stored or logged.

---

## Repository Structure

```text
Still/
├── .github/workflows/   # Automated CI & tag-based macOS .dmg / Windows .exe releases
├── apps/
│   ├── macos/           # Native Swift 6 + SwiftUI + CGEventTap macOS menu bar app
│   └── windows/         # Native .NET 8 WPF + Win32 low-level hook Windows tray app
├── assets/              # Shared squircle app icon, SVG mark, ICOs, and design mockups
├── docs/                # Product specifications & master implementation plan
├── scripts/             # Packaging scripts (Universal macOS .dmg builder)
└── web/                 # Interactive 5-panel horizontal-scrolling landing page
```

---

## Feature Parity (macOS & Windows)

| Feature | macOS (`apps/macos`) | Windows (`apps/windows`) |
| :--- | :--- | :--- |
| **Tray / Menu Bar UI** | `MenuBarExtra` (`.window`) + Frosted Bento SwiftUI | System Tray `NotifyIcon` + DWM Acrylic/Dark Bento WPF |
| **Keyboard Interception** | `CGEventTap` (keys, modifiers, `NX_SYSDEFINED` media keys) | Win32 `WH_KEYBOARD_LL` (keys, Win keys, media/volume keys) |
| **Pointer / Gesture Lock** | `CGEventTap` (clicks, scroll, drags, 8 gesture/Force Click masks) | Win32 `WH_MOUSE_LL` (clicks, move, vertical/horizontal wheel) |
| **Dim Screen Overlay** | `.screenSaver` `NSWindow` across all Spaces & displays | Topmost borderless WPF `Window` across `Screen.AllScreens` |
| **Keep Awake** | `ProcessInfo.beginActivity` | Win32 `SetThreadExecutionState` |
| **Emergency Failsafe** | Hold `Esc` for 3s + auto-unlock on sleep/quit | Hold `Esc` for 3s + `Ctrl+Alt+Del` + auto-unlock on sleep/exit |

---

## First-Run Installation Notes (Unsigned Open-Source Builds)

### macOS (`Still-macOS.dmg` — Universal Apple Silicon & Intel)
1. Open `Still-macOS.dmg` and drag **Still.app** into **Applications**.
2. Launch **Still** once. If macOS Gatekeeper blocks the unsigned app, open **System Settings → Privacy & Security**, scroll down, and click **Open Anyway**.
3. Click the **Still** pause-sparkle icon in your top-right menu bar, click **Grant Access…**, and toggle **Still** ON under **System Settings → Privacy & Security → Accessibility**.

### Windows (`Still-Windows-x64.exe` — Windows 10 / 11 x64)
1. Run `Still-Windows-x64.exe` (self-contained single-file executable—no `.NET` runtime installation required).
2. If Windows SmartScreen appears, click **More info → Run anyway**.
3. Click the **Still** pause-sparkle icon in the system tray above the taskbar to start cleaning.

---

## Building from Source

### macOS App (`apps/macos`)
Requires macOS 14.0+ and Xcode 16+:
```bash
# Run unit tests
xcodebuild test -project apps/macos/Still.xcodeproj -scheme Still -destination 'platform=macOS'

# Package Universal (arm64 + x86_64) Still-macOS.dmg into ./dist/
./scripts/package-macos-dmg.sh
```

### Windows App (`apps/windows`)
Requires `.NET 8 SDK` on Windows 10/11:
```bash
dotnet test apps/windows/Still.Windows.sln -c Release

dotnet publish apps/windows/Still.Windows/Still.Windows.csproj \
  -c Release \
  -r win-x64 \
  --self-contained true \
  -p:PublishSingleFile=true \
  -p:IncludeNativeLibrariesForSelfExtract=true
```

### Website (`web`)
Requires Node.js 20+:
```bash
cd web
npm install
npm run dev
```

---

## License

Released under the [MIT License](LICENSE).
