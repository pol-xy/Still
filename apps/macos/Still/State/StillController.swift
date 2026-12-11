import AppKit
import Foundation
import Observation
import SwiftUI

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

    var soundEnabled: Bool {
        didSet {
            settingsStore.soundEnabled = soundEnabled
        }
    }

    var globalShortcutEnabled: Bool {
        didSet {
            settingsStore.globalShortcutEnabled = globalShortcutEnabled
            if registerLifecycleHooksFlag {
                globalShortcutManager.setEnabled(globalShortcutEnabled)
            }
        }
    }

    private(set) var isCleaning: Bool = false
    private(set) var totalSessionSeconds: Int = 60
    private(set) var remainingSeconds: Int = 0
    private(set) var exactFractionRemaining: Double = 0.0
    private(set) var escHoldProgress: Double = 0.0
    private(set) var isHoldingEsc: Bool = false
    private(set) var blockedInputCount: Int = 0
    private(set) var shieldPulseToken: Int = 0
    private(set) var showingCompletionCelebration: Bool = false
    private(set) var lastCompletedBlockedCount: Int = 0

    var showingInlineInfo: Bool = false
    var lastErrorMessage: String?

    let permissionManager: PermissionManager
    let feedback: FeedbackService
    private let settingsStore: SettingsStore
    private let inputBlocker: InputBlocker
    private let awakeManager: AwakeManager
    private let overlayManager: OverlayWindowManager
    private let escapeHUDManager: EscapeHUDManager
    private let globalShortcutManager: GlobalShortcutManager
    private let registerLifecycleHooksFlag: Bool

    private var countdownTimer: Timer?
    private var celebrationTimer: Timer?
    private var sessionEndUptime: TimeInterval = 0
    private var lastTrustCheckSecond: Int = -1
    private var lastEscMilestone: Int = 0
    private var lifecycleObservers: [NSObjectProtocol] = []

    init(
        settingsStore: SettingsStore? = nil,
        permissionManager: PermissionManager? = nil,
        registerLifecycleHooks: Bool? = nil
    ) {
        let isRunningTests = ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil
        let store = settingsStore ?? SettingsStore()
        let perms = permissionManager ?? PermissionManager(checkImmediately: !isRunningTests)
        let shouldRegisterHooks = registerLifecycleHooks ?? !isRunningTests

        self.settingsStore = store
        self.permissionManager = perms
        self.feedback = FeedbackService(isRunningTests: isRunningTests)
        self.startupDurationPreference = store.startupDurationPreference
        self.soundEnabled = store.soundEnabled
        self.globalShortcutEnabled = store.globalShortcutEnabled
        self.config = store.loadConfig()
        self.inputBlocker = InputBlocker()
        self.awakeManager = AwakeManager()
        self.overlayManager = OverlayWindowManager()
        self.escapeHUDManager = EscapeHUDManager()
        self.globalShortcutManager = GlobalShortcutManager()
        self.registerLifecycleHooksFlag = shouldRegisterHooks

        wireCallbacks()

        if shouldRegisterHooks {
            setupLifecycleObservers()
            globalShortcutManager.setEnabled(store.globalShortcutEnabled)
        }
    }

    var canStartCleaning: Bool {
        permissionManager.isTrusted && config.isConfigurationValid && !isCleaning
    }

    /// Continuous fraction of time remaining (`1.0` at start → `0.0` at completion).
    var countdownFractionRemaining: Double {
        if isCleaning {
            return exactFractionRemaining
        }
        return 0.0
    }

    var menuBarCountdownLabel: String {
        LockConfig.formatMenuBarCountdown(remainingSeconds)
    }

    var ringCountdownLabel: String {
        LockConfig.formatClockCountdown(remainingSeconds)
    }

    func toggleSound() {
        soundEnabled.toggle()
        feedback.playUITick(soundEnabled: soundEnabled)
    }

    func playUITick() {
        feedback.playUITick(soundEnabled: soundEnabled)
    }

    func toggleKeyboard() {
        guard !isCleaning else { return }
        config.lockKeyboard.toggle()
        feedback.playUITick(soundEnabled: soundEnabled)
    }

    func toggleTrackpad() {
        guard !isCleaning else { return }
        config.lockTrackpad.toggle()
        feedback.playUITick(soundEnabled: soundEnabled)
    }

    func selectPreset(_ preset: DurationPreset) {
        guard !isCleaning else { return }
        guard config.selectedPreset != preset else { return }
        config.selectedPreset = preset
        if preset == .custom && !config.isCustomDurationValid {
            config.clampCustomInput()
        }
        feedback.playUITick(soundEnabled: soundEnabled)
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

        guard config.isConfigurationValid, !isCleaning else {
            return
        }

        cancelCelebrationTimer()
        showingCompletionCelebration = false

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
        exactFractionRemaining = 1.0
        escHoldProgress = 0.0
        isHoldingEsc = false
        blockedInputCount = 0
        shieldPulseToken = 0
        lastEscMilestone = 0
        isCleaning = true
        lastTrustCheckSecond = duration

        let now = ProcessInfo.processInfo.systemUptime
        sessionEndUptime = now + TimeInterval(duration)

        feedback.playLockStart(soundEnabled: soundEnabled)
        awakeManager.beginKeepingAwake()
        overlayManager.show(controller: self)

        startCountdownTimer()
    }

    func stopCleaning(playManualFeedback: Bool = false) {
        let wasCleaning = isCleaning
        countdownTimer?.invalidate()
        countdownTimer = nil
        cancelCelebrationTimer()

        inputBlocker.stop()
        escapeHUDManager.hide()
        showingCompletionCelebration = false
        overlayManager.hide(animated: wasCleaning)
        awakeManager.endKeepingAwake()

        isCleaning = false
        remainingSeconds = 0
        exactFractionRemaining = 0.0
        escHoldProgress = 0.0
        isHoldingEsc = false
        lastEscMilestone = 0

        if wasCleaning && playManualFeedback {
            feedback.playManualUnlock(soundEnabled: soundEnabled)
        }
    }

    func quitApp() {
        stopCleaning(playManualFeedback: false)
        globalShortcutManager.unregister()
        NSApplication.shared.terminate(nil)
    }

    private func completeCleaningNaturally() {
        countdownTimer?.invalidate()
        countdownTimer = nil

        let totalBlocked = blockedInputCount
        inputBlocker.stop()
        escapeHUDManager.hide()
        awakeManager.endKeepingAwake()

        withAnimation(.spring(response: 0.34, dampingFraction: 0.84)) {
            isCleaning = false
            remainingSeconds = 0
            exactFractionRemaining = 0.0
            escHoldProgress = 0.0
            isHoldingEsc = false
            lastEscMilestone = 0
            lastCompletedBlockedCount = totalBlocked
            showingCompletionCelebration = true
        }

        overlayManager.enterPassThroughCelebrationMode()
        feedback.playCleanComplete(soundEnabled: soundEnabled)

        cancelCelebrationTimer()
        let timer = Timer(timeInterval: 1.85, repeats: false) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self else { return }
                withAnimation(.easeInOut(duration: 0.26)) {
                    self.showingCompletionCelebration = false
                }
                self.overlayManager.hide(animated: true)
            }
        }
        RunLoop.main.add(timer, forMode: .common)
        celebrationTimer = timer
    }

    private func cancelCelebrationTimer() {
        celebrationTimer?.invalidate()
        celebrationTimer = nil
    }

    private func startCountdownTimer() {
        countdownTimer?.invalidate()
        let timer = Timer(timeInterval: 0.05, repeats: true) { [weak self] _ in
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
            completeCleaningNaturally()
            return
        }

        if totalSessionSeconds > 0 {
            exactFractionRemaining = min(1.0, max(0.0, remainingExact / Double(totalSessionSeconds)))
        }

        let nextSeconds = max(1, Int(ceil(remainingExact)))
        if nextSeconds != remainingSeconds {
            remainingSeconds = nextSeconds
            if (1...3).contains(nextSeconds) && totalSessionSeconds > 3 {
                feedback.playCountdownTick(soundEnabled: soundEnabled)
            }
        }

        if nextSeconds != lastTrustCheckSecond {
            lastTrustCheckSecond = nextSeconds
            if !permissionManager.refreshTrustStatus() {
                lastErrorMessage = "Accessibility permission was revoked. Input unlocked."
                stopCleaning(playManualFeedback: true)
            }
        }
    }

    private func wireCallbacks() {
        permissionManager.onPermissionRevoked = { [weak self] in
            guard let self, self.isCleaning else { return }
            self.lastErrorMessage = "Accessibility permission was revoked. Input unlocked."
            self.stopCleaning(playManualFeedback: true)
        }

        inputBlocker.onEmergencyUnlock = { [weak self] in
            self?.stopCleaning(playManualFeedback: true)
        }

        inputBlocker.onPermissionLost = { [weak self] in
            self?.lastErrorMessage = "Accessibility permission was lost. Input unlocked."
            self?.stopCleaning(playManualFeedback: true)
        }

        inputBlocker.onBlockedInput = { [weak self] newCount in
            guard let self, self.isCleaning else { return }
            self.blockedInputCount = newCount
            self.shieldPulseToken &+= 1
        }

        inputBlocker.onHoldProgressChanged = { [weak self] progress, holding in
            guard let self else { return }
            self.escHoldProgress = progress
            self.isHoldingEsc = holding

            if !holding {
                self.lastEscMilestone = 0
                return
            }

            let milestone: Int
            if progress >= 0.67 {
                milestone = 2
            } else if progress >= 0.34 {
                milestone = 1
            } else {
                milestone = 0
            }

            if milestone > self.lastEscMilestone {
                self.lastEscMilestone = milestone
                self.feedback.playEscHoldMilestone(step: milestone, soundEnabled: self.soundEnabled)
            }
        }

        globalShortcutManager.onTrigger = { [weak self] in
            guard let self, !self.isCleaning, self.canStartCleaning else { return }
            self.startCleaning()
        }
    }

    private func setupLifecycleObservers() {
        let terminateObs = NotificationCenter.default.addObserver(
            forName: NSApplication.willTerminateNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated {
                self?.stopCleaning(playManualFeedback: false)
            }
        }

        let sleepObs = NSWorkspace.shared.notificationCenter.addObserver(
            forName: NSWorkspace.willSleepNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated {
                self?.stopCleaning(playManualFeedback: false)
            }
        }

        lifecycleObservers = [terminateObs, sleepObs]
    }
}
