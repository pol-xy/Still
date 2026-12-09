# Still — Master Implementation Plan (macOS, Windows & Web)

**Still** is an open-source, cross-platform laptop cleaning utility for **macOS** and **Windows** that temporarily freezes your keyboard and/or trackpad so you can safely clean your laptop without shutting it down.

This master plan covers 4 execution milestones:
1. **Milestone 1 — Public Monorepo Restructure & CI/Release Workflows** (local git isolation, root docs, shared brand assets, GitHub Actions CI & tag-based Release automation).
2. **Milestone 2 — Finalize macOS App & Package Universal `.dmg`** (`apps/macos/` + `scripts/package-macos-dmg.sh`).
3. **Milestone 3 — Full-Parity Windows App** (`apps/windows/` — `.NET 8` WPF + Win32 hooks + `Still.Windows.Core` + xUnit tests).
4. **Milestone 4 — Interactive Horizontal-Scrolling Landing Page** (`web/` — React + TypeScript + Vite + Tailwind CSS v4 + GSAP ScrollTrigger + Lenis).

---

## 1. Monorepo Structure (`github.com/<your-username>/Still`)

Keep the repository root clean and portfolio-ready for GitHub:

```text
Still/
├── .github/
│   └── workflows/
│       ├── ci.yml                     # Builds & tests macOS (macos-latest), Windows (windows-latest), and Web (ubuntu-latest) on push/PR
│       └── release.yml                # On v* tag: builds Universal Still-macOS.dmg & Still-Windows-x64.exe and publishes GitHub Release
├── apps/
│   ├── macos/                         # Native Swift 6 / SwiftUI Xcode project (Still.xcodeproj, Still/, StillTests/)
│   └── windows/                       # .NET 8 WPF solution (Still.Windows.sln, Still.Windows.Core/, Still.Windows/, Still.Windows.Tests/)
├── assets/
│   ├── design/                        # Original design references (Still Logo Icon.jpeg, Still Menu Bar Popover UI.jpeg)
│   ├── still-app-icon-1024.png        # Transparent squircle app icon (1024×1024)
│   ├── still-menubar-icon.svg         # Monochrome pause-bars + sparkle vector mark
│   ├── still-app-icon.ico             # Multi-resolution Windows app icon
│   └── still-tray-icon.ico            # Crisp monochrome Windows system tray icon
├── docs/
│   ├── still_app_specification_implementation_plan.md
│   └── still_master_implementation_plan_macos_windows_web.md
├── scripts/
│   └── package-macos-dmg.sh           # Universal arm64+x86_64 archive & .dmg builder (create-dmg with hdiutil fallback)
├── web/                               # Landing page (React + TypeScript + Vite + Tailwind CSS v4 + GSAP + Lenis)
├── .gitignore                         # Ignores Xcode, .NET/C#, Node/Vite, and local build artifacts
├── LICENSE                            # MIT License
└── README.md                          # Project overview, feature parity matrix, install notes, and download links
```

---

## 2. Milestone 1 — Monorepo Restructure, Assets & GitHub Automation

### Local Git & Folder Hygiene
1. **Initialize Dedicated Git Repo:** Run `git init -b main` *inside* `Still/` so it is cleanly isolated from any parent directory `.git` state.
2. **Move Existing Files Cleanly:**
   * `Still.xcodeproj`, `Still/`, `StillTests/` → `apps/macos/`
   * `Still Logo Icon.jpeg`, `Still Menu Bar Popover UI.jpeg` → `assets/design/`
   * Both specification/implementation markdown docs → `docs/`
3. **Generate Shared Cross-Platform Brand Assets (`assets/`):**
   * Export transparent `still-app-icon-1024.png` (from the prepared macOS `AppIcon`) and crisp `still-menubar-icon.svg`.
   * Generate multi-resolution Windows icons (`still-app-icon.ico` for app/installer branding, `still-tray-icon.ico` for the taskbar tray).
4. **Root Files:**
   * `.gitignore` covering macOS/Xcode (`.DS_Store`, `DerivedData/`, `*.xcuserstate`, `build/`, `dist/`, `*.dmg`), Windows/.NET (`bin/`, `obj/`, `.vs/`, `*.user`), and Web (`node_modules/`, `web/dist/`, `.env*`).
   * `LICENSE` (MIT) and public `README.md` (overview, feature comparison, accurate unsigned macOS/Windows installation steps, local build commands).
5. **Remote Publishing:** Left under your control once you create the public `Still` repository on GitHub and push `main` (and tag `v1.0.0`).

### GitHub Actions Workflows (`.github/workflows/`)
* **`ci.yml`** (triggers on `push` to `main` and `pull_request`):
  * **`macos-build-test`** (`macos-latest`): runs `xcodebuild test` for `apps/macos/Still.xcodeproj`.
  * **`windows-build-test`** (`windows-latest`): runs `dotnet test` and Release build for `apps/windows/Still.Windows.sln`.
  * **`web-build`** (`ubuntu-latest`): runs `npm ci`, TypeScript check (`tsc --noEmit`), and `npm run build` in `web/`.
* **`release.yml`** (triggers on `push` tag `v*` or manual `workflow_dispatch`):
  * **`build-macos`** (`macos-latest`): builds Universal (`arm64` + `x86_64`) Release `Still.app`, installs `create-dmg` via Homebrew, runs `scripts/package-macos-dmg.sh`, and uploads `Still-macOS.dmg`.
  * **`build-windows`** (`windows-latest`): runs `dotnet test`, publishes standalone single-file `Still-Windows-x64.exe` (`-r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true`), and uploads artifact.
  * **`publish-release`**: attaches both `Still-macOS.dmg` and `Still-Windows-x64.exe` to the GitHub Release using `${{ github.repository }}` with accurate macOS Gatekeeper & Windows SmartScreen instructions.

---

## 3. Feature Parity Matrix (macOS & Windows)

| Feature | macOS (`apps/macos`) | Windows (`apps/windows`) |
| :--- | :--- | :--- |
| **Tray Icon & Popover** | `MenuBarExtra` (`.window`) + Template PDF icon + live countdown | System Tray `NotifyIcon` (`UseWindowsForms`) + borderless DWM Acrylic/Mica WPF `Window` |
| **Keyboard Blocking** | `CGEventTap` (`.keyDown`, `.keyUp`, `.flagsChanged`, `NX_SYSDEFINED` media/brightness/volume keys) | Win32 `SetWindowsHookEx` (`WH_KEYBOARD_LL` — standard keys, `VK_LWIN`/`VK_RWIN`, `Alt+Tab`, media/volume keys) |
| **Trackpad / Mouse Blocking** | `CGEventTap` (pointer, clicks, drags, scroll, + 8 multitouch/Force Touch gesture types) | Win32 `SetWindowsHookEx` (`WH_MOUSE_LL` — clicks, move, wheel, horizontal wheel, X-buttons) |
| **Timers** | `30s`, `1m`, `2m`, `3m`, `Custom` (`sec`/`min`, clamped `5s–900s`) | `30s`, `1m`, `2m`, `3m`, `Custom` (`sec`/`min`, clamped `5s–900s`) |
| **Dim Screen Mode** | Multi-display borderless `NSWindow` (`.screenSaver`, `93%` dark, hidden cursor when trackpad locked, clickable `Stop Cleaning` when trackpad unlocked) | Multi-monitor borderless topmost WPF `Window` (`93%` dark, hidden cursor when trackpad locked, clickable `Stop Cleaning` when trackpad unlocked) |
| **Emergency Failsafe** | Key-repeat-independent Hold `Esc` (3s) in **every** mode (even Trackpad-Only) + floating `EscapeHUD` + auto-unlock on sleep/quit/permission loss | Key-repeat-independent Hold `Esc` (3s) in **every** mode (even Trackpad-Only) + floating `EscapeHUDWindow` + `Ctrl+Alt+Del` + auto-unlock on sleep/exit |
| **Keep Awake** | `ProcessInfo.beginActivity` (`.idleDisplaySleepDisabled`, `.idleSystemSleepDisabled`) | Win32 `SetThreadExecutionState` (`ES_CONTINUOUS \| ES_DISPLAY_REQUIRED \| ES_SYSTEM_REQUIRED`) |
| **UI States & Settings** | Ready Bento, Active Cleaning ring, Inline `(i)` Info (Touch ID note), Permission Banner, Settings (`SMAppService` Launch at Login) | Ready Bento, Active Cleaning ring, Inline `(i)` Info (UIPI Admin & Precision Touchpad note), Settings (HKCU Startup Registry toggle) |
| **Single Instance** | Managed natively by macOS app launch | Named `Mutex` + bring existing popover to focus on duplicate launch |
| **Unit Tests** | `StillTests` (XCTest — 12 tests) | `Still.Windows.Tests` (xUnit — parity coverage for `LockConfig`, `EscHoldTracker`, `InputFilterPolicy`) |

---

## 4. Milestone 2 — Finalize macOS App & Package Universal `.dmg`

1. **Verify Post-Migration Build & Tests:** Run `xcodebuild test` from `apps/macos/Still.xcodeproj` to confirm all 12 `StillTests` pass cleanly in the new directory.
2. **Packaging Script (`scripts/package-macos-dmg.sh`):**
   * Builds **Universal Binary (`arm64` + `x86_64`)** Release `Still.app` (`ARCHS="arm64 x86_64" ONLY_ACTIVE_ARCH=NO`).
   * Verifies `LSUIElement = true`, `AppIcon.icns`, and absence of App Sandbox entitlement.
   * Packages `Still-macOS.dmg` using `create-dmg` (with custom Finder window layout & `/Applications` drop link) when installed, or automatically falls back to macOS built-in `hdiutil` staging a folder with `Still.app` + `/Applications` symlink.
3. **Accurate Modern macOS Gatekeeper Notes (Sequoia / macOS 26+):**
   * Unsigned downloaded builds require opening **Still** once, then going to **System Settings → Privacy & Security → Open Anyway** (since modern macOS removed the simple Right-Click → Open bypass for quarantined apps), followed by enabling **Still** in **System Settings → Privacy & Security → Accessibility**.

---

## 5. Milestone 3 — Full-Parity Windows App (`apps/windows/`)

### Architecture & Build Verification
* **Solution Layout (`apps/windows/Still.Windows.sln`):**
  * `Still.Windows.Core/` (`net8.0` class library): Pure, platform-agnostic business logic (`LockConfig`, `DurationPreset`, `CustomUnit`, `StartupDurationPreference`, `InputFilterPolicy`, `EscHoldTracker`, `SettingsStore`).
  * `Still.Windows/` (`net8.0-windows`, `<UseWPF>true</UseWPF>`, `<UseWindowsForms>true</UseWindowsForms>`, `<EnableWindowsTargeting>true</EnableWindowsTargeting>`, **zero external NuGet dependencies**):
    * `Services/Win32Native.cs` — `SetWindowsHookEx`, `UnhookWindowsHookEx`, `CallNextHookEx`, `SetThreadExecutionState`, DWM dark mode / Acrylic backdrop (`DwmSetWindowAttribute`), cursor visibility helpers.
    * `Services/InputBlocker.cs` — `WH_KEYBOARD_LL` (13) and `WH_MOUSE_LL` (14) hooks, monitoring `VK_ESCAPE` (`0x1B`) on a key-repeat-independent `DispatcherTimer` even in Trackpad-Only mode, blocking `VK_LWIN`/`VK_RWIN`, media keys, and mouse/scroll events, cleanly unhooked on stop/sleep/exit.
    * `Services/AwakeManager.cs` — `SetThreadExecutionState` wrapper preventing display & system sleep while cleaning.
    * `Services/StartupManager.cs` — Launch at Startup toggle backed by `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`.
    * `Services/TrayIconService.cs`, `Services/OverlayWindowManager.cs`, `Services/EscapeHUDManager.cs`, `State/StillController.cs`.
    * `Views/MainWindow.xaml` (dark frosted Bento popover matching macOS, Ready / Active Cleaning / Inline `(i)` Info views), `Views/OverlayWindow.xaml` (multi-monitor `93%` dark overlay across `Screen.AllScreens`), `Views/EscapeHUDWindow.xaml` (floating Esc progress pill), `Views/SettingsWindow.xaml`.
  * `Still.Windows.Tests/` (`net8.0`, xUnit): Unit tests validating `LockConfig` clamping (`5s–900s`), `InputFilterPolicy` across all modes (including Trackpad-Only `Esc` pass-through), `EscHoldTracker` (3s completion without key-repeat & early release cancellation), and JSON settings persistence.
* **Verification Strategy:** No local `.NET` install required on macOS — GitHub Actions `windows-latest` compiles, runs `dotnet test`, and publishes standalone single-file `Still-Windows-x64.exe` automatically.
* **Honest Hardware Notes in Windows `(i)` Info:** Clearly states that Windows UIPI prevents non-elevated hooks from blocking Administrator windows (like UAC / Task Manager), `Ctrl+Alt+Del` always remains active as an OS failsafe, and some 3-/4-finger Windows Precision Touchpad shell gestures are handled by the OS directly.

---

## 6. Milestone 4 — Interactive Horizontal-Scrolling Website (`web/`)

### Tech Stack & Design Architecture
* **Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + GSAP (`ScrollTrigger`) + Lenis (`npm` package manager, Vercel-ready with Root Directory = `web`).
* **Palette & Aesthetic:** Matches Still's Control Center Bento visual language (`#0A0F16` deep slate canvas, `#131C28` frosted glass cards with hairline borders, `#A5D8FF` soft ice-blue accent, `#34D399` ready green, crisp Plus Jakarta Sans / Inter / JetBrains Mono typography).
* **Navigation & Scroll Physics:**
  * Minimal fixed frosted top navigation bar featuring the Still squircle mark, **5 clickable panel jump links** (`Overview`, `Demo`, `Features`, `Privacy`, `Download`), live scroll progress bar, and GitHub link.
  * Smooth desktop (`>= 768px`) pinned horizontal scrolling via GSAP `ScrollTrigger` + Lenis with clean `gsap.matchMedia()` automatic vertical stacking on mobile (`< 768px`) and respectful `prefers-reduced-motion` fallback.
* **Centralized Release Links (`web/src/config/site.ts`):**
  * Reads `import.meta.env.VITE_GITHUB_REPO` (defaulting to a clear single-place placeholder) with **zero client-side API calls**, constructing direct 1-click GitHub Release download URLs:
    * `https://github.com/<repo>/releases/latest/download/Still-macOS.dmg`
    * `https://github.com/<repo>/releases/latest/download/Still-Windows-x64.exe`
    * Plus a `View Release Notes` link to `/releases/latest`.

### 5 Horizontal Panels
1. **Panel 1 — Hero:** *"Pause to clean. Zero shutdowns."* headline, OS-aware primary Download CTA (auto-detects macOS vs Windows with secondary link for the other OS), authentic macOS menu bar preview strip, and interactive 3D-tilt Still squircle icon.
2. **Panel 2 — Interactive Popover Demo:** Live, clickable replica of the Still menu bar popover (Keyboard/Trackpad Bento cards, `30s / 1m / 2m / 3m / Custom` selector, Dim Screen toggle, `(i)` Info view, Active Cleaning countdown ring, AND a real full-viewport simulated `93%` dark Dim Screen overlay with a working **Hold `Esc` for 3 seconds** progress bar & unlock!).
3. **Panel 3 — Feature Bento Grid:** Selective Input Lock (keys, media keys & trackpad gestures), Deep Dark Dim Screen Mode, Bounded Preset & Custom Timers (`5s–15m`), and Bulletproof 3-Second `Esc` Failsafe.
4. **Panel 4 — How It Works & Zero-Trust Privacy:** 3-step visual workflow (`Pick Devices → Set Timer → Wipe Safely`) paired with an architectural trust card (*100% Offline • Zero Telemetry • No Keystrokes Logged • MIT Open Source*).
5. **Panel 5 — Download Hub:** Side-by-side **macOS Universal (`.dmg`)** and **Windows x64 (`.exe`)** cards with direct release links, clear modern macOS Gatekeeper (`System Settings → Privacy & Security → Open Anyway`) & Windows SmartScreen (`More info → Run anyway`) first-run accordions, and GitHub repository link.

---

## 7. Final Launch Checklist

- [ ] Dedicated local git repo initialized inside `Still/` with `apps/macos`, `apps/windows`, `web`, `assets`, `docs`, `scripts`, `.gitignore`, `LICENSE`, and `README.md`.
- [ ] `apps/macos/Still.xcodeproj` tests pass (`xcodebuild test`) and Universal `Still-macOS.dmg` builds cleanly via `scripts/package-macos-dmg.sh`.
- [ ] `apps/windows/Still.Windows.sln` implemented with full feature parity + `Still.Windows.Tests`.
- [ ] `web/` passes TypeScript check (`tsc --noEmit`), production Vite build (`npm run build`), and visual verification on desktop (horizontal scroll) and mobile (vertical scroll).
- [ ] Public GitHub repo `Still` created, `main` pushed, GitHub Actions CI green across macOS/Windows/Web, and tag `v1.0.0` triggers automated Release with `Still-macOS.dmg` & `Still-Windows-x64.exe`.
- [ ] `VITE_GITHUB_REPO` configured and `web/` deployed live on Vercel.
