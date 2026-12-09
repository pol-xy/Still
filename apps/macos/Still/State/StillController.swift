import AppKit
import Foundation
import Observation

@MainActor
@Observable
final class StillController {
    var config: LockConfig {
        didSet {
            if config != oldValue {
                settingsStore.saveConfig(config)
            }
        }
    }

    var startupDurationPreference: StartupDurationPreference {
        didSet {
            settingsStore.startupDurationPreference = startupDurationPreference
        }
    }

    private(set) var isCleaning: Bool = false
    private(set) var totalSessionSeconds: Int = 60
    private(set) var remainingSeconds: Int = 0
    private(set) var escHoldProgress: Double = 0.0
    private(set) var isHoldingEsc: Bool = false

    var showingInlineInfo: Bool = false
    var lastErrorMessage: String?

    let permissionManager: PermissionManager
    private let settingsStore: SettingsStore
    private let inputBlocker: InputBlocker
    private let awakeManager: AwakeManager
    private let overlayManager: OverlayWindowManager
    private let escapeHUDManager: EscapeHUDManager

    private var countdownTimer: Timer?
    private var sessionEndUptime: TimeInterval = 0
    private var lastTrustCheckSecond: Int = -1
    private var lifecycleObservers: [NSObjectProtocol] = []

    init(
        settingsStore: SettingsStore? = nil,
        permissionManager: PermissionManager? = nil,
        registerLifecycleHooks: Bool? = nil
    ) {
        let isRunningTests = ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil
        let store = settingsStore ?? SettingsStore()
        let perms = permissionManager ?? PermissionManager(checkImmediately: !isRunningTests)

        self.settingsStore = store
        self.permissionManager = perms
        self.startupDurationPreference = store.startupDurationPreference
        self.config = store.loadConfig()
        self.inputBlocker = InputBlocker()
        self.awakeManager = AwakeManager()
        self.overlayManager = OverlayWindowManager()
        self.escapeHUDManager = EscapeHUDManager()

        wireCallbacks()

        let shouldRegisterHooks = registerLifecycleHooks ?? !isRunningTests
        if shouldRegisterHooks {
            setupLifecycleObservers()
        }
    }

    var canStartCleaning: Bool {
        permissionManager.isTrusted && config.isConfigurationValid && !isCleaning
    }

    /// Fraction of time remaining (`1.0` at start → `0.0` at completion).
    var countdownFractionRemaining: Double {
        guard totalSessionSeconds > 0 else { return 0.0 }
        return min(1.0, max(0.0, Double(remainingSeconds) / Double(totalSessionSeconds)))
    }

    var menuBarCountdownLabel: String {
        LockConfig.formatMenuBarCountdown(remainingSeconds)
    }

    var ringCountdownLabel: String {
        LockConfig.formatClockCountdown(remainingSeconds)
    }

    func toggleKeyboard() {
        guard !isCleaning else { return }
        config.lockKeyboard.toggle()
    }

    func toggleTrackpad() {
        guard !isCleaning else { return }
        config.lockTrackpad.toggle()
    }

    func selectPreset(_ preset: DurationPreset) {
        guard !isCleaning else { return }
        config.selectedPreset = preset
        if preset == .custom && !config.isCustomDurationValid {
            config.clampCustomInput()
        }
    }

    func handlePopoverAppear() {
        let trusted = permissionManager.refreshTrustStatus()
        if !trusted {
            permissionManager.startPolling()
        }
    }

    func handlePopoverDisappear() {
        permissionManager.stopPolling()
        if showingInlineInfo && !isCleaning {
            showingInlineInfo = false
        }
    }

    func startCleaning() {
        lastErrorMessage = nil

        guard permissionManager.refreshTrustStatus() else {
            lastErrorMessage = "Enable Accessibility permission for Still first."
            permissionManager.startPolling()
            return
        }

        guard config.isConfigurationValid else {
            return
        }

        let duration = LockConfig.clampDuration(config.effectiveDurationSeconds)

        do {
            try inputBlocker.start(
                lockKeyboard: config.lockKeyboard,
                lockTrackpad: config.lockTrackpad
            )
        } catch {
            lastErrorMessage = error.localizedDescription
            _ = permissionManager.refreshTrustStatus()
            return
        }

        showingInlineInfo = false
        totalSessionSeconds = duration
        remainingSeconds = duration
        escHoldProgress = 0.0
        isHoldingEsc = false
        isCleaning = true
        lastTrustCheckSecond = duration

        let now = ProcessInfo.processInfo.systemUptime
        sessionEndUptime = now + TimeInterval(duration)

        awakeManager.beginKeepingAwake()

        if config.dimScreen {
            overlayManager.show(controller: self)
        }

        startCountdownTimer()
    }

    func stopCleaning() {
        countdownTimer?.invalidate()
        countdownTimer = nil

        inputBlocker.stop()
        escapeHUDManager.hide()
        overlayManager.hide()
        awakeManager.endKeepingAwake()

        isCleaning = false
        remainingSeconds = 0
        escHoldProgress = 0.0
        isHoldingEsc = false
    }

    func quitApp() {
        stopCleaning()
        NSApplication.shared.terminate(nil)
    }

    private func startCountdownTimer() {
        countdownTimer?.invalidate()
        let timer = Timer(timeInterval: 0.2, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated {
                self?.tickSession()
            }
        }
        RunLoop.main.add(timer, forMode: .common)
        countdownTimer = timer
    }

    private func tickSession() {
        guard isCleaning else { return }

        let remainingExact = sessionEndUptime - ProcessInfo.processInfo.systemUptime
        if remainingExact <= 0 {
            stopCleaning()
            return
        }

        let nextSeconds = max(1, Int(ceil(remainingExact)))
        if nextSeconds != remainingSeconds {
            remainingSeconds = nextSeconds
        }

        if nextSeconds != lastTrustCheckSecond {
            lastTrustCheckSecond = nextSeconds
            if !permissionManager.refreshTrustStatus() {
                lastErrorMessage = "Accessibility permission was revoked. Input unlocked."
                stopCleaning()
            }
        }
    }

    private func wireCallbacks() {
        permissionManager.onPermissionRevoked = { [weak self] in
            guard let self, self.isCleaning else { return }
            self.lastErrorMessage = "Accessibility permission was revoked. Input unlocked."
            self.stopCleaning()
        }

        inputBlocker.onEmergencyUnlock = { [weak self] in
            self?.stopCleaning()
        }

        inputBlocker.onPermissionLost = { [weak self] in
            self?.lastErrorMessage = "Accessibility permission was lost. Input unlocked."
            self?.stopCleaning()
        }

        inputBlocker.onHoldProgressChanged = { [weak self] progress, holding in
            guard let self else { return }
            self.escHoldProgress = progress
            self.isHoldingEsc = holding

            if !self.config.dimScreen {
                if holding && self.isCleaning {
                    self.escapeHUDManager.showOrUpdate(controller: self)
                } else {
                    self.escapeHUDManager.hide()
                }
            }
        }
    }

    private func setupLifecycleObservers() {
        let terminateObs = NotificationCenter.default.addObserver(
            forName: NSApplication.willTerminateNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated {
                self?.stopCleaning()
            }
        }

        let sleepObs = NSWorkspace.shared.notificationCenter.addObserver(
            forName: NSWorkspace.willSleepNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated {
                self?.stopCleaning()
            }
        }

        lifecycleObservers = [terminateObs, sleepObs]
    }
}
