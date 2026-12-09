<p align="center">
  <img src="assets/still-app-icon-1024.png" width="116" height="116" alt="Still App Icon" />
</p>

<h1 align="center">Still</h1>

<p align="center">
  <strong>Pause to clean. Zero shutdowns.</strong><br />
  A lightweight, open-source menu bar &amp; system tray utility for <strong>macOS</strong> and <strong>Windows</strong> that temporarily freezes your keyboard and trackpad so you can wipe keys and glass without shutting down.
</p>

<p align="center">
  <a href="https://still-pol-xy.vercel.app"><strong>🌐 Live Website &amp; Interactive Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/pol-xy/Still/releases/latest"><strong>⬇️ Download Latest Release</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/pol-xy/Still/issues"><strong>🐛 Report Issue</strong></a>
</p>

<p align="center">
  <a href="https://still-pol-xy.vercel.app">
    <img src="https://img.shields.io/badge/Website-still--pol--xy.vercel.app-0A0F16?style=flat-square&logo=vercel&logoColor=A5D8FF" alt="Live Website" />
  </a>
  <a href="https://github.com/pol-xy/Still/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/pol-xy/Still/ci.yml?branch=main&style=flat-square&label=CI" alt="CI Status" />
  </a>
  <a href="https://github.com/pol-xy/Still/releases/latest">
    <img src="https://img.shields.io/github/v/release/pol-xy/Still?style=flat-square&color=A5D8FF" alt="Latest Release" />
  </a>
  <img src="https://img.shields.io/badge/macOS-14.0%2B%20Universal-1E293B?style=flat-square&logo=apple&logoColor=white" alt="macOS 14+ Universal" />
  <img src="https://img.shields.io/badge/Windows-10%20%2F%2011%20x64-1E293B?style=flat-square&logo=windows&logoColor=A5D8FF" alt="Windows 10/11 x64" />
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-34D399?style=flat-square" alt="MIT License" />
  </a>
</p>

---

## Preview

<p align="center">
  <a href="https://still-pol-xy.vercel.app">
    <img src="assets/design/Still%20Menu%20Bar%20Popover%20UI.jpeg" width="320" alt="Still Menu Bar Popover UI" />
  </a>
</p>

> Try the live interactive popover, countdown timer, and 3-second `Esc` failsafe right in your browser at **[still-pol-xy.vercel.app](https://still-pol-xy.vercel.app)**.

---

## Why Still?

Cleaning a powered-on laptop triggers stray keystrokes, shortcuts, brightness/volume changes, clicks, and gestures. Powering down interrupts your workflow. **Still** freezes input cleanly for a bounded timer while keeping your Mac or PC awake—with zero telemetry and strict anti-lockout failsafes.

### Key Features

- **Selective Input Lock:** Freeze **Keyboard Only**, **Trackpad Only**, or **Both**—swallowing typing, modifiers, MacBook top-row brightness/volume/media keys (`NX_SYSDEFINED`), Windows Start keys, clicks, scrolling, and multi-finger trackpad gestures.
- **Preset & Custom Timers:** One-click `30s`, `1m`, `2m`, and `3m` presets, plus an expandable **Custom** timer (`sec` / `min`) with press-and-hold `+/-` acceleration, safely clamped between **5 seconds and 15 minutes**.
- **Dim Screen for Cleaning:** Optional `93%` deep near-black multi-display overlay (with hidden cursor when trackpad is locked) so dust and fingerprints stand out immediately. When Dim Screen is off, the same centered countdown timer displays cleanly in a frosted card without dimming your screen.
- **Keep Awake:** Automatically prevents idle display and system sleep during active cleaning sessions.
- **Bulletproof Failsafes:**
  - Key-repeat-independent **Hold `Esc` for 3 seconds** emergency unlock works in **every** mode—even **Trackpad-Only** or when OS key repeat is disabled.
  - Instant **Stop Cleaning** button whenever the trackpad is unlocked.
  - Automatic unlock on timer completion, laptop sleep/lid close, app quit, or Accessibility revocation.
- **Zero-Trust Privacy:** 100% offline, zero analytics, zero network requests, no keystrokes logged or stored.

---

## Downloads

| Platform | Package | Requirements | Direct Download |
| :--- | :--- | :--- | :--- |
| **macOS** | `Still-macOS.dmg` | macOS 14.0+ (Universal Apple Silicon & Intel) | [Download for macOS](https://github.com/pol-xy/Still/releases/latest/download/Still-macOS.dmg) |
| **Windows** | `Still-Windows-x64.exe` | Windows 10 / 11 x64 (Standalone, no .NET install needed) | [Download for Windows](https://github.com/pol-xy/Still/releases/latest/download/Still-Windows-x64.exe) |

Browse all releases and SHA-256 checksums on [GitHub Releases](https://github.com/pol-xy/Still/releases/latest).

### First-Run Setup (Unsigned Open-Source Builds)

<details>
<summary><strong>macOS — Gatekeeper &amp; Accessibility Setup</strong></summary>

1. Open `Still-macOS.dmg` and drag **Still.app** into **Applications**.
2. Double-click **Still** in Applications.
   - If macOS shows **“Still” Not Opened**, click **Done** *(do not click Move to Trash)*.
   - Open **System Settings → Privacy & Security**, scroll down, click **Open Anyway**, and confirm **Open**.
3. Click the **Still** pause-sparkle icon in your top-right menu bar, click **Grant Access…**, and toggle **Still** **ON** under **Privacy & Security → Accessibility** *(Device Control and Data Access)*.
   - *Updating from an older build?* Highlight `Still` in the list, remove it with **`-`**, then re-add `/Applications/Still.app` with **`+`**.

</details>

<details>
<summary><strong>Windows — SmartScreen Setup</strong></summary>

1. Launch `Still-Windows-x64.exe` (no `.NET` installation required).
2. If Windows Defender SmartScreen appears, click **More info → Run anyway**.
3. Click the **Still** pause-sparkle icon in your bottom-right taskbar system tray (or the `^` hidden icons arrow) to open the popover.

</details>

---

## Cross-Platform Architecture

| Component | macOS (`apps/macos`) | Windows (`apps/windows`) |
| :--- | :--- | :--- |
| **UI & Tray** | Swift 6 + SwiftUI `MenuBarExtra(.window)` | `.NET 8` WPF + System Tray `NotifyIcon` (zero external NuGet deps) |
| **Keyboard Hook** | `CGEventTap` (`.keyDown`, `.keyUp`, `.flagsChanged`, `NX_SYSDEFINED`) | Win32 `SetWindowsHookEx` (`WH_KEYBOARD_LL`) |
| **Trackpad / Mouse Hook** | `CGEventTap` (clicks, move, drags, scroll, + 8 gesture/Force Click masks) | Win32 `SetWindowsHookEx` (`WH_MOUSE_LL`) |
| **Overlay** | `.screenSaver` multi-display `NSWindow` across all Spaces | Topmost multi-monitor WPF `Window` (`Screen.AllScreens`) |
| **Keep Awake** | `ProcessInfo.beginActivity` | Win32 `SetThreadExecutionState` |
| **Launch at Login** | `SMAppService.mainApp` | `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` |
| **Unit Tests** | `StillTests` (XCTest — 12 tests) | `Still.Windows.Tests` (xUnit) |

---

## Monorepo Structure

```text
Still/
├── .github/workflows/   # CI (macOS, Windows, Web) & automated tag-based Releases
├── apps/
│   ├── macos/           # Native Swift 6 + SwiftUI Xcode project (Still + StillTests)
│   └── windows/         # Native .NET 8 WPF solution (Core + WPF App + xUnit Tests)
├── assets/              # Shared transparent squircle PNG, vector SVG, Windows ICOs & mockups
├── docs/                # Specifications & cross-platform master implementation plan
├── scripts/             # Universal macOS .dmg packaging script (create-dmg / hdiutil)
└── web/                 # Interactive 5-panel horizontal landing page (Vercel)
```

---

## Building from Source

### macOS (`apps/macos`)
Requires macOS 14.0+ and Xcode 16+:
```bash
# Run unit tests
xcodebuild test -project apps/macos/Still.xcodeproj -scheme Still -destination 'platform=macOS'

# Build Universal (arm64 + x86_64) Still-macOS.dmg into ./dist/
./scripts/package-macos-dmg.sh
```

### Windows (`apps/windows`)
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
