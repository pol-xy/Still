# Still — macOS Cleaning Utility (Specification & Implementation Plan)

**Still** is a lightweight, native macOS menu bar application that temporarily disables keyboard and/or trackpad input so you can safely clean your MacBook's keys, trackpad, and display without powering down your laptop.

---

## 1. App Idea & Scope

### The Problem
Cleaning a MacBook keyboard, trackpad, or display while powered on triggers accidental keystrokes, system shortcuts, media-key changes, clicks, and trackpad gestures. Shutting the laptop down interrupts your workspace, and relying on an unlit screen isn't always convenient mid-workflow.

### The Solution
**Still** lives quietly in the macOS menu bar and selectively freezes input for a bounded countdown—keeping your Mac awake and your open apps intact while enforcing strict anti-lockout failsafes.

### Target Audience & Distribution Strategy
* **Primary Focus (v1):** Personal daily driver on Apple Silicon / Intel MacBooks, built natively in Xcode with zero third-party dependencies.
* **Release-Ready Structure:** Configured cleanly from day one (reverse-DNS bundle identifier, Hardened Runtime enabled, macOS 14.0+ deployment target, Swift 6 concurrency compliance) so it can later be signed with a Developer ID certificate, notarized, and distributed via DMG or GitHub Releases. *(Note: Mac App Store distribution is intentionally out of scope because system-wide `CGEventTap` input blocking requires disabling App Sandbox.)*

### Core Capabilities (v1)
* **Selective Input Locking:** Lock **Keyboard Only**, **Trackpad Only**, or **Both**. Blocks **all** connected keyboards and pointing devices (including top-row media/brightness/volume keys and trackpad gestures).
* **Preset & Custom Timers:** Uniform presets (`30s`, `1m`, `2m`, `3m`) plus an expandable **Custom** duration (`sec` / `min`, clamped safely to **5 seconds – 15 minutes / 900s**).
* **Dim Screen for Cleaning:** Optional full-screen, deep near-black overlay (~93% opacity) across all connected displays to make dust and smudges stand out clearly, featuring a subtle centered countdown ring and hidden cursor.
* **Keep Mac Awake:** Automatically prevents idle display and system sleep while a cleaning session is active so longer wipes (3–15 minutes) aren't interrupted.
* **Built-In Failsafes:**
  * Finite countdown timer required for every session (no indefinite lock).
  * **Hold `Esc` for 3 seconds** emergency unlock works in **all** modes—including **Trackpad Only**—with live visual hold progress.
  * Instant clickable **Stop Cleaning / Unlock** controls whenever the trackpad is not locked.
  * Guaranteed automatic unlock on app termination, system sleep, or Accessibility permission revocation.

---

## 2. Brand Identity & UI/UX Specification

### Visual Direction
* **Name:** Still
* **Aesthetic:** **Frosted Glass + macOS Control Center Bento Tiles** (reference: `Still Menu Bar Popover UI.jpeg`).
* **Palette:** Dark slate-blue frosted vibrancy (`.ultraThinMaterial` over a subtle dark slate tint), crisp white primary typography, muted slate secondary captions, soft ice-blue active accents, green `• Ready` pill, and active ice-blue `• Cleaning` pill.

### Iconography & Asset Pipeline
* **App Icon (`AppIcon`):** Derived from `Still Logo Icon.jpeg` — frosted slate-blue macOS squircle featuring two rounded vertical white pause bars and a glowing four-point sparkle in the top-right corner.
  * *Asset Prep Requirement:* Export as a clean **transparent-background `1024×1024` PNG** with the white outer canvas and baked-in JPEG drop shadow removed so macOS applies its native mask and shadow cleanly.
* **Menu Bar Icon (`MenuBarIcon`):** Flat monochrome vector (PDF or SVG) of the two pause bars + top-right sparkle, configured in `Assets.xcassets` with **Render As: Template Image** so macOS automatically adapts it to Light Mode, Dark Mode, and wallpaper tinting.
* **Active Menu Bar State:** Displays `MenuBarIcon` alongside a monospaced remaining-time readout (e.g., `45s` or `1:45`) using `.monospacedDigit()`.

### Popover Layout & Complete UI States (`312pt` wide)

1. **Header (Persistent across main states)**
   * Left: `Still` title stacked above a compact status pill (`• Ready` in green, `• Cleaning` in ice-blue, or `• Setup Needed` in amber).
   * Right: `(i)` circular info button (toggles the inline Info view).

2. **State A — Ready / Setup (Default)**
   * **2-Column Bento Grid:**
     * **Keyboard Card:** Keyboard SF Symbol, `Keyboard` title, `Keys & shortcuts` subtitle, and `Selected` pill (toggles active accent border + fill).
     * **Trackpad Card:** Trackpad/hand SF Symbol, `Trackpad` title, `Gestures & clicks` subtitle, and `Selected` pill.
   * **Lock Duration (`LOCK DURATION`):** Single-row 5-segment pill selector: `30s`, `1m`, `2m`, `3m`, `Custom`.
     * Selecting `Custom` smoothly expands a compact inline row below with a numeric field, `sec` / `min` toggle, and safe range hint (`5s – 15m`).
   * **Screen Toggle:** `Dim Screen for Cleaning` switch.
   * **Primary Action:** Full-width ice-blue **Start Cleaning** button with lock icon (disabled if neither device is selected, if Accessibility permission is missing, or if custom duration is invalid/out of range).
   * **Footer:** `Settings...` (gear icon), `Quit Still` (power icon), and centered caption: `Hold Esc for 3 seconds to emergency unlock`.

3. **State B — Permission Required Banner**
   * Shown prominently above or in place of the disabled Start button when `AXIsProcessTrusted()` is `false`.
   * Explains in one sentence why Accessibility permission is required to pause keyboard & trackpad input.
   * Primary button triggers `AXIsProcessTrustedWithOptions` (adding **Still** directly to the Accessibility list) and opens **System Settings > Privacy & Security > Accessibility**.
   * Automatically re-checks permission whenever the popover opens and via a lightweight 1-second polling timer only while the banner is visible.

4. **State C — Active Cleaning**
   * Opening the popover during an active session (e.g., Keyboard-Only mode with Dim Screen off) replaces the setup controls with a focused session view:
     * Centered circular countdown ring with large `.monospacedDigit()` remaining time.
     * Compact badges showing active locks (e.g., `Keyboard Locked`, `Trackpad Active`).
     * Full-width **Stop Cleaning** button for instant unlock when the trackpad is available.
     * Footer retains `Hold Esc for 3 seconds to emergency unlock`.

5. **State D — Inline Info View (`(i)` button)**
   * Smoothly transitions inside the popover (with a `< Back` header action—no separate About window):
     * **Quick Cleaning Tips:** Use a dry or lightly dampened microfiber cloth; power down completely for deep wet cleaning.
     * **Emergency Unlock:** Remind user that holding `Esc` for 3 seconds unlocks in every mode.
     * **Hardware Note:** Clearly state that macOS does not allow apps to block the **Touch ID / Power button**—avoid pressing it while wiping the top-right corner.
     * **Version & Build:** App version pulled from `Bundle.main`.

6. **Dim Screen Overlay (`OverlayWindowManager`)**
   * Covers **all connected displays** edge-to-edge (including the menu bar and Dock) at `.screenSaver` window level.
   * **Visuals:** Deep near-black backdrop (`Color.black.opacity(0.93)`) for maximum dust/smudge visibility, subtle centered countdown ring + remaining time, and `Hold Esc for 3s to unlock` caption.
   * **Live `Esc` Progress:** While `Esc` is held, an unlock ring/progress bar animates smoothly from `0%` to `100%` over 3.0 seconds.
   * **Trackpad-Unlocked Convenience:** When `lockTrackpad == false`, displays a subtle clickable **Stop Cleaning** pill beneath the ring; when `lockTrackpad == true`, the overlay is completely non-interactive (`ignoresMouseEvents = true`).
   * **Cursor Visibility:** Hides the system cursor cleanly while the Dim Screen overlay is visible, and unconditionally restores it on unlock/stop/quit.

7. **Floating Emergency-Unlock HUD (`EscapeHUDManager`)**
   * Used only when **Dim Screen is OFF** and the user begins holding `Esc` during an active session.
   * Displays a minimal, non-activating, click-through frosted dark HUD pill near the bottom-center of the main screen showing `Unlocking…` and a live 3-second progress ring/bar. Dismisses immediately if `Esc` is released early or once unlock completes.

8. **Settings Window (`SettingsView`)**
   * Standard macOS `Settings` scene (`360–400pt` wide), activated cleanly to the front via `NSApp.activate(ignoringOtherApps: true)` when opened from the `LSUIElement` popover:
     * **Launch at Login:** Toggle backed by `SMAppService.mainApp`.
     * **Default Duration:** Default startup preset or "Remember last used".
     * **Accessibility Permission:** Live status badge (`Granted` / `Not Granted`), `Open System Settings` button, and a `Re-check` button.

---

## 3. Technical Architecture

* **Language & Toolchain:** Swift 6 (strict concurrency enabled), SwiftUI, CoreGraphics (`CGEventTap`, `CGDisplayHideCursor`), AppKit (`NSWindow`, `NSPanel`, `NSScreen`, `NSWorkspace`), ApplicationServices (`AXIsProcessTrustedWithOptions`), ServiceManagement (`SMAppService`).
* **Minimum Deployment Target:** macOS 14.0+ (Sonoma) for `@Observable` and modern `MenuBarExtra(.window)`.
* **Dependencies:** Zero third-party packages (pure Apple frameworks).
* **App Agent Mode:** `LSUIElement = YES` (menu bar only, no Dock icon).
* **Signing & Entitlements:**
  * **App Sandbox:** Disabled (`com.apple.security.app-sandbox = false` / removed from capabilities).
  * **Hardened Runtime:** Enabled (prepares for future notarization without breaking `CGEventTap`).
  * **Local Dev Signing:** Sign with a free personal **Apple Development** certificate instead of ad-hoc signing so macOS preserves Accessibility permission across Xcode rebuilds.

### Concurrency & State Persistence Rules (Swift 6)
* **`@Observable` + `UserDefaults` (No `@AppStorage` Inside `@Observable`):** Because SwiftUI's `@AppStorage` macro conflicts with `@Observable` stored properties, `StillController` will be `@MainActor @Observable` and persist configuration cleanly through a lightweight `SettingsStore` wrapper backed by `UserDefaults.standard`.
* **`CGEventTap` Isolation & Run Loop:** Attach the `CFRunLoopSource` to `CFRunLoopGetMain()` so all tap callback logic and state mutations stay serialized on the main actor without locks or cross-thread data races. Keep the callback strictly O(1) and non-blocking so macOS never triggers `.tapDisabledByTimeout`.

### Proposed Project Structure

```text
Still/
├── Still.xcodeproj                 # Native Xcode project (Still app + StillTests targets)
├── Still/
│   ├── StillApp.swift              # @main entry point, MenuBarExtra (.window), Settings scene
│   ├── Info.plist                  # LSUIElement = YES, bundle metadata
│   ├── Still.entitlements          # Hardened Runtime, no App Sandbox
│   ├── Assets.xcassets/
│   │   ├── AppIcon.appiconset/     # Clean transparent 1024×1024 PNG
│   │   └── MenuBarIcon.imageset/   # Monochrome vector PDF/SVG (Template Image)
│   ├── Models/
│   │   ├── LockConfig.swift        # Device selection, DurationPreset, CustomUnit, clamping (5–900s)
│   │   └── EventMaskBuilder.swift  # Pure CGEventMask builder (keyboard, media keys, trackpad, Esc pass-through)
│   ├── Services/
│   │   ├── EscHoldTracker.swift    # Pure timer-driven 3s Esc hold state machine (key-repeat independent)
│   │   ├── InputBlocker.swift      # CGEventTap lifecycle, event filtering, tap health auto-recovery
│   │   ├── PermissionManager.swift # AXIsProcessTrustedWithOptions, System Settings deep link, polling
│   │   ├── AwakeManager.swift      # ProcessInfo.beginActivity idle display/system sleep assertion
│   │   ├── OverlayWindowManager.swift # Multi-screen .screenSaver dark overlays + cursor hide/restore
│   │   └── EscapeHUDManager.swift  # Minimal floating frosted Esc-hold progress pill (when Dim Screen is off)
│   ├── State/
│   │   ├── SettingsStore.swift     # Typed UserDefaults persistence (testable via custom suiteName)
│   │   └── StillController.swift   # @MainActor @Observable coordinator (session timer, sleep/quit hooks)
│   └── Views/
│       ├── MenuBarPopoverView.swift   # Root popover container switching Ready / Cleaning / Info
│       ├── BentoDeviceCard.swift      # Reusable frosted Keyboard/Trackpad toggle tile
│       ├── DurationPickerView.swift   # 5-segment pill bar (30s, 1m, 2m, 3m, Custom) + expandable input
│       ├── ActiveCleaningView.swift   # Live countdown ring, locked badges, Stop Cleaning button
│       ├── InlineInfoView.swift       # Tips, Esc unlock guide, Touch ID disclaimer, app version
│       ├── PermissionBannerView.swift # Accessibility setup callout & System Settings deep link
│       ├── CleaningOverlayView.swift  # SwiftUI content hosted inside OverlayWindowManager windows
│       ├── EscapeHUDView.swift        # Minimal frosted progress pill hosted inside EscapeHUDManager
│       └── SettingsView.swift         # Launch at Login, default timer, Accessibility status
└── StillTests/
    ├── LockConfigTests.swift       # Clamping (5s–900s), unit conversion, validation, persistence
    ├── EventMaskBuilderTests.swift # Masks per mode, NX_SYSDEFINED media keys, Trackpad-Only Esc observation
    └── EscHoldTrackerTests.swift   # 3s completion without key-repeat, early release cancel, progress ticks
```

---

## 4. Detailed Event Interception & Failsafe Design

### Dynamic `CGEventMask` Construction (`EventMaskBuilder`)
* **Always Included (for `Hold Esc 3s` Failsafe):**
  * `.keyDown`, `.keyUp` — **always** monitored even in Trackpad-Only mode. When `lockKeyboard == false`, non-`Esc` key events (and `Esc` itself, or swallowed only during active hold) are passed through unchanged so typing works normally while holding `Esc` for 3s still unlocks the trackpad.
* **When `lockKeyboard == true`:**
  * `.keyDown`, `.keyUp`, `.flagsChanged`
  * System-defined media/function keys: `CGEventType(rawValue: 14)` (`NX_SYSDEFINED` — brightness, volume, Mission Control, Launchpad, media transport keys).
* **When `lockTrackpad == true`:**
  * Pointer & click events: `.leftMouseDown`, `.leftMouseUp`, `.rightMouseDown`, `.rightMouseUp`, `.mouseMoved`, `.leftMouseDragged`, `.rightMouseDragged`, `.scrollWheel`, `.otherMouseDown`, `.otherMouseUp`, `.otherMouseDragged`.
  * Trackpad multitouch & Force Touch events (raw `CGEventType` values):
    * Rotate (`18`), Begin Gesture (`19`), End Gesture (`20`), Gesture (`29`), Magnify (`30`), Swipe (`31`), Smart Magnify (`32`), Pressure / Force Click (`34`).
  * *(Note: During Phase 5 hardware QA, verify whether any WindowServer-level 3-/4-finger Spaces/Mission Control gestures bypass `.cgSessionEventTap` and document or test `.cghidEventTap` fallback if needed.)*

### Key-Repeat-Independent 3-Second `Esc` Failsafe (`EscHoldTracker`)
1. Inside the `CGEventTap` callback, check `keyCode == 53` (`kVK_Escape`) **before** deciding whether to swallow the event.
2. Ignore autorepeat `.keyDown` events (`event.getIntegerValueField(.keyboardEventAutorepeat) != 0`).
3. On initial `Esc` `.keyDown`:
   * Start a monotonic `ContinuousClock` / `DispatchSourceTimer` ticking every ~50ms toward `3.0` seconds.
   * Update `escHoldProgress` (`0.0 → 1.0`) for the Dim Screen overlay or floating `EscapeHUDManager`.
   * If `3.0` seconds elapse before `Esc` `.keyUp`, invoke `onEmergencyUnlock()` immediately and reset tracker state.
4. On `Esc` `.keyUp`:
   * Cancel the active timer immediately, reset `escHoldProgress = 0`, and dismiss the floating HUD.
5. This guarantees `Hold Esc 3s` works reliably even when **Key Repeat is disabled** in macOS System Settings.

### Tap Health & Lifecycle Cleanup
* Listen inside the callback for `.tapDisabledByTimeout` and `.tapDisabledByUserInput`; if cleaning is still active, immediately call `CGEvent.tapEnable(tap: tap, enable: true)`.
* On `stopCleaning()`, `NSWorkspace.willSleepNotification`, `NSApplication.willTerminateNotification`, or Accessibility revocation:
  1. Disable and invalidate `CFMachPort`, remove `CFRunLoopSource` from the main run loop, and nil both references (never leak or double-register sources).
  2. Cancel `EscHoldTracker` and hide `EscapeHUDManager`.
  3. Close all overlay windows and unconditionally balance `CGDisplayShowCursor` if the cursor was hidden.
  4. End the `AwakeManager` `ProcessInfo` activity token.
  5. Stop the session countdown timer and reset `isCleaning = false`.

---

## 5. Phased Implementation Plan

### Phase 1: Assets & Native Xcode Project Setup
1. **Prepare Clean Icons:**
   * Generate/export a clean, transparent-background `1024×1024` PNG from `Still Logo Icon.jpeg` (removing the white outer border and baked drop shadow) and add it to `Assets.xcassets/AppIcon.appiconset`.
   * Create a crisp monochrome vector PDF/SVG of the pause bars + top-right sparkle silhouette, add to `Assets.xcassets/MenuBarIcon.imageset`, and set **Render As: Template Image**.
2. **Create Xcode Project (`Still.xcodeproj`):**
   * Native macOS SwiftUI App targeting **macOS 14.0+**, Swift 6 language mode, plus a `StillTests` unit test target.
   * In **Signing & Capabilities**: remove **App Sandbox**, enable **Hardened Runtime**, and select your Apple Development team for stable local signing.
   * In **Info.plist**: set `LSUIElement` (`Application is agent (UIElement)`) = `YES`.

### Phase 2: Pure Core Models, Persistence & Unit Tests
1. Implement `LockConfig.swift` (device flags, `DurationPreset` [`30s`, `1m`, `2m`, `3m`, `Custom`], `CustomUnit` [`sec`, `min`], and clamping to `5...900` seconds).
2. Implement `SettingsStore.swift` (injectable `UserDefaults` wrapper for persisting last-used devices, duration preset/custom value, dim screen preference, and default behavior).
3. Implement `EventMaskBuilder.swift` (pure mask builder handling all 3 lock modes, `NX_SYSDEFINED`, trackpad gestures, and Trackpad-Only `Esc` pass-through).
4. Implement `EscHoldTracker.swift` (testable clock/timer state machine for 3-second hold progress and early cancellation).
5. Write and run `StillTests` verifying all clamping boundaries, mask combinations, persistence, and `Esc` hold state transitions.

### Phase 3: Permissions, `InputBlocker`, Awake & Overlay Services
1. Implement `PermissionManager.swift`:
   * `AXIsProcessTrusted()` status check + `requestAccess()` using `AXIsProcessTrustedWithOptions` (`kAXTrustedCheckOptionPrompt: true`).
   * Deep link to `x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility`.
   * Lightweight 1-second polling loop active only while the permission banner is visible (automatically stops once granted or popover closes).
2. Implement `InputBlocker.swift`:
   * `CGEvent.tapCreate` on `.cgSessionEventTap` / `.headInsertEventTap` / `.defaultTap` attached to `CFRunLoopGetMain()`.
   * Wire `EventMaskBuilder` and `EscHoldTracker`, plus `.tapDisabledByTimeout` / `.tapDisabledByUserInput` recovery and strict teardown.
3. Implement `AwakeManager.swift`:
   * Wrapper around `ProcessInfo.processInfo.beginActivity(options: [.idleDisplaySleepDisabled, .idleSystemSleepDisabled], reason: "Still cleaning session active")` with safe single-token release.
4. Implement `OverlayWindowManager.swift` & `CleaningOverlayView.swift`:
   * One borderless `NSWindow` per `NSScreen` at `.screenSaver` level with `[.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]`.
   * Subscribe to `NSApplication.didChangeScreenParametersNotification` to rebuild overlays if displays change mid-session.
   * Deep near-black backdrop (~93% opacity), centered countdown ring, live `Esc` progress indicator, clickable `Stop Cleaning` pill when `lockTrackpad == false`, and balanced `CGDisplayHideCursor` / `CGDisplayShowCursor` tracking.
5. Implement `EscapeHUDManager.swift` & `EscapeHUDView.swift`:
   * Non-activating, click-through `NSPanel` at `.floating` / `.statusBar` level shown only when Dim Screen is OFF and `Esc` is actively being held.

### Phase 4: State Coordinator, Frosted Bento UI & Settings
1. Implement `StillController.swift` (`@MainActor @Observable`):
   * Orchestrates `LockConfig`, `SettingsStore`, `PermissionManager`, `InputBlocker`, `AwakeManager`, `OverlayWindowManager`, and `EscapeHUDManager`.
   * Drives a monotonic 1-second session countdown timer and updates `remainingSeconds`.
   * Subscribes to `NSApplication.willTerminateNotification` and `NSWorkspace.willSleepNotification` to guarantee `stopCleaning()` runs cleanly.
2. Implement `StillApp.swift`:
   * `MenuBarExtra` with `.menuBarExtraStyle(.window)` showing `MenuBarIcon` plus live monospaced countdown while `isCleaning == true`.
   * `Settings` scene opened via `openSettings()` paired with `NSApp.activate(ignoringOtherApps: true)`.
3. Build the frosted glass Bento views matching `Still Menu Bar Popover UI.jpeg`:
   * `MenuBarPopoverView.swift` (`312pt` wide, `.ultraThinMaterial`, switching smoothly between Ready, Active Cleaning, and Inline Info states).
   * `BentoDeviceCard.swift` (`Keyboard` / `Keys & shortcuts`, `Trackpad` / `Gestures & clicks`).
   * `DurationPickerView.swift` (`30s`, `1m`, `2m`, `3m`, `Custom` with smooth spring-expanded custom input).
   * `ActiveCleaningView.swift`, `InlineInfoView.swift`, `PermissionBannerView.swift`, and `SettingsView.swift` (`SMAppService.mainApp` Launch at Login, default timer, Accessibility status).

### Phase 5: Automated & Hardware Verification
1. **Run Automated Unit Tests (`StillTests`):**
   * Verify duration clamping (`< 5s`, `5s`, `900s`, `> 900s`, unit conversions), `SettingsStore` round-trips, `EventMaskBuilder` bitmasks for all modes, and `EscHoldTracker` (3s completion with zero autorepeat events, cancel at 2.5s, re-hold).
2. **Safe Manual Hardware QA Matrix (start with a 5-second Custom timer first!):**
   * **Keyboard Only (5s):** Confirm regular typing, modifiers, and top-row brightness/volume/media keys are blocked; confirm trackpad stays usable and popover `Stop Cleaning` works.
   * **Trackpad Only (5s):** Confirm cursor move, left/right clicks, scroll, Force Click, and 2-/3-/4-finger gestures are blocked; confirm regular typing works AND **Hold `Esc` for 3s** unlocks with the floating HUD pill.
   * **Both Devices (10s):** Confirm full lock, floating `Esc` HUD (Dim Screen OFF), and overlay `Esc` progress ring (Dim Screen ON).
   * **Key Repeat Disabled Test:** Temporarily disable Key Repeat in System Settings > Keyboard and confirm holding `Esc` for 3s still unlocks reliably.
   * **Dim Screen Overlay Tests:**
     * Full-screen app in another Space (confirm overlay covers it cleanly).
     * Multi-monitor setup + hot-plug/unplug display mid-clean.
     * Keyboard-Only + Dim Screen ON (confirm clickable `Stop Cleaning` pill works and cursor restores cleanly on unlock).
   * **Lifecycle & Safety Tests:**
     * Close lid / Sleep Mac mid-countdown → wake Mac → verify input is immediately unlocked and cursor is visible.
     * Revoke Accessibility permission in System Settings mid-session → verify graceful unlock and Permission Banner display.
     * Quit Still from menu bar → confirm clean shutdown with zero dangling taps.
3. **Local Install:** Archive in Xcode (**Product > Archive > Distribute App > Copy App**) and move `Still.app` to `/Applications`.

### Phase 6: Future Public Release & Optional Enhancements (Post-v1)
* **Direct Distribution Pipeline (when ready to share):**
  1. Sign archive with **Developer ID Application** certificate + Hardened Runtime.
  2. Notarize via `xcrun notarytool submit` and staple ticket with `xcrun stapler staple Still.app`.
  3. Package into a clean styled `.dmg` (e.g., `create-dmg`) and publish to GitHub Releases.
* **Optional v1.1 Ideas (explicitly deferred from v1 to keep scope tight):**
  * Optional subtle lock/unlock sound chime toggle in Settings.
  * Configurable global keyboard shortcut to start cleaning.
  * Optional exemption for external USB/Bluetooth mouse or keyboard.

---

## 6. Engineering Do's & Don'ts

| Area | Do | Don't |
| :--- | :--- | :--- |
| **Lockout Prevention** | Enforce finite timers (`5s–15m`), keep `Esc` monitored in every mode (including Trackpad-Only), and run the 3s hold on an independent timer. | Never allow indefinite locking, and never rely on keyboard autorepeat events to count to 3 seconds. |
| **Swift 6 & `@Observable`** | Back `@Observable` state with a `UserDefaults` store and isolate tap callbacks cleanly on the main run loop. | Do not attach `@AppStorage` directly to `@Observable` properties or do blocking work inside `CGEventTapCallBack`. |
| **Sandboxing & Signing** | Disable App Sandbox, keep Hardened Runtime enabled, and sign locally with a personal Apple Development cert so Accessibility trust survives rebuilds. | Do not leave App Sandbox enabled (`CGEvent.tapCreate` silently returns `nil`) or rely on ad-hoc signatures during iterative testing. |
| **System & Media Keys** | Intercept `NX_SYSDEFINED` (`1 << 14`) and trackpad gesture event types, and note the Touch ID / Power button hardware limitation in `(i)` Info. | Do not assume `.keyDown` catches brightness/volume keys or that user-space apps can block Touch ID. |
| **Overlays & Cursor** | Use `[.canJoinAllSpaces, .fullScreenAuxiliary]`, handle display changes, and strictly balance every `CGDisplayHideCursor` with `CGDisplayShowCursor`. | Do not leave the cursor hidden or overlays stuck after sleep, crash recovery, or permission revocation. |
| **Settings Window Focus** | Call `NSApp.activate(ignoringOtherApps: true)` when opening Settings from an `LSUIElement` popover. | Do not assume SwiftUI's `openSettings()` will surface the window in front of active apps automatically. |
| **Hardware Care** | Use a dry or lightly dampened microfiber cloth for quick wipes while using Still. | Do not spray liquid directly onto the MacBook; shut down completely for deep wet cleaning. |
