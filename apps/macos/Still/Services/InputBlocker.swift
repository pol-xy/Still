import ApplicationServices
import CoreGraphics
import Foundation

private func stillEventTapCallback(
    proxy: CGEventTapProxy,
    type: CGEventType,
    event: CGEvent,
    userInfo: UnsafeMutableRawPointer?
) -> Unmanaged<CGEvent>? {
    guard let userInfo else {
        return Unmanaged.passUnretained(event)
    }

    var keyCode: Int64?
    var isAutorepeat = false
    if type == .keyDown || type == .keyUp {
        keyCode = event.getIntegerValueField(.keyboardEventKeycode)
        isAutorepeat = event.getIntegerValueField(.keyboardEventAutorepeat) != 0
    }

    let rawUserInfo = Int(bitPattern: userInfo)
    let shouldSwallow = MainActor.assumeIsolated {
        guard let ptr = UnsafeMutableRawPointer(bitPattern: rawUserInfo) else {
            return false
        }
        let blocker = Unmanaged<InputBlocker>.fromOpaque(ptr).takeUnretainedValue()
        return blocker.shouldSwallowTapEvent(
            type: type,
            keyCode: keyCode,
            isAutorepeat: isAutorepeat
        )
    }

    return shouldSwallow ? nil : Unmanaged.passUnretained(event)
}

@MainActor
final class InputBlocker {
    enum StartError: LocalizedError {
        case noDeviceSelected
        case accessibilityNotGranted
        case tapCreationFailed

        var errorDescription: String? {
            switch self {
            case .noDeviceSelected:
                return "Select Keyboard or Trackpad before starting."
            case .accessibilityNotGranted:
                return "Accessibility permission is required to lock input devices."
            case .tapCreationFailed:
                return "Could not create macOS input event tap. Check Accessibility settings."
            }
        }
    }

    let escHoldTracker: EscHoldTracker

    private(set) var isActive: Bool = false
    private var lockKeyboard: Bool = false
    private var lockTrackpad: Bool = false
    private var eventTap: CFMachPort?
    private var runLoopSource: CFRunLoopSource?
    private var blockedCounter = BlockedInputCounter()

    var onEmergencyUnlock: (() -> Void)?
    var onHoldProgressChanged: ((Double, Bool) -> Void)?
    var onPermissionLost: (() -> Void)?
    var onBlockedInput: ((Int) -> Void)?

    init(escHoldTracker: EscHoldTracker? = nil) {
        self.escHoldTracker = escHoldTracker ?? EscHoldTracker()
        wireTrackerCallbacks()
    }

    private func wireTrackerCallbacks() {
        escHoldTracker.onProgressChanged = { [weak self] progress, isHolding in
            self?.onHoldProgressChanged?(progress, isHolding)
        }
        escHoldTracker.onUnlockTriggered = { [weak self] in
            self?.onEmergencyUnlock?()
        }
    }

    func start(lockKeyboard: Bool, lockTrackpad: Bool) throws {
        stop()

        guard lockKeyboard || lockTrackpad else {
            throw StartError.noDeviceSelected
        }
        guard AXIsProcessTrusted() else {
            throw StartError.accessibilityNotGranted
        }

        let mask = EventMaskBuilder.buildMask(lockKeyboard: lockKeyboard, lockTrackpad: lockTrackpad)
        let userInfo = Unmanaged.passUnretained(self).toOpaque()

        guard let tap = CGEvent.tapCreate(
            tap: .cgSessionEventTap,
            place: .headInsertEventTap,
            options: .defaultTap,
            eventsOfInterest: mask,
            callback: stillEventTapCallback,
            userInfo: userInfo
        ) else {
            throw StartError.tapCreationFailed
        }

        guard let source = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, tap, 0) else {
            CFMachPortInvalidate(tap)
            throw StartError.tapCreationFailed
        }

        self.lockKeyboard = lockKeyboard
        self.lockTrackpad = lockTrackpad
        self.blockedCounter.reset()
        self.eventTap = tap
        self.runLoopSource = source
        self.isActive = true

        CFRunLoopAddSource(CFRunLoopGetMain(), source, .commonModes)
        CGEvent.tapEnable(tap: tap, enable: true)
    }

    func stop() {
        escHoldTracker.reset(notify: true)
        blockedCounter.reset()

        if let tap = eventTap {
            CGEvent.tapEnable(tap: tap, enable: false)
        }
        if let source = runLoopSource {
            CFRunLoopRemoveSource(CFRunLoopGetMain(), source, .commonModes)
        }
        if let tap = eventTap {
            CFMachPortInvalidate(tap)
        }

        runLoopSource = nil
        eventTap = nil
        isActive = false
        lockKeyboard = false
        lockTrackpad = false
    }

    fileprivate func shouldSwallowTapEvent(
        type: CGEventType,
        keyCode: Int64?,
        isAutorepeat: Bool
    ) -> Bool {
        if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput {
            if isActive {
                if AXIsProcessTrusted(), let tap = eventTap {
                    CGEvent.tapEnable(tap: tap, enable: true)
                } else {
                    onPermissionLost?()
                }
            }
            return false
        }

        guard isActive else {
            return false
        }

        // Always process 3-second Esc emergency unlock BEFORE swallowing events.
        if (type == .keyDown || type == .keyUp),
           keyCode == EventMaskBuilder.escapeKeyCode {
            if type == .keyDown {
                escHoldTracker.handleEscapeKeyDown(isAutorepeat: isAutorepeat)
            } else if type == .keyUp {
                escHoldTracker.handleEscapeKeyUp()
            }
        }

        let shouldSwallow = EventMaskBuilder.shouldSwallowEvent(
            typeRawValue: type.rawValue,
            keyCode: keyCode,
            isAutorepeat: isAutorepeat,
            lockKeyboard: lockKeyboard,
            lockTrackpad: lockTrackpad
        )

        if shouldSwallow {
            let uptime = ProcessInfo.processInfo.systemUptime
            if blockedCounter.recordSwallowedEvent(
                typeRawValue: type.rawValue,
                keyCode: keyCode,
                isAutorepeat: isAutorepeat,
                uptime: uptime
            ) {
                onBlockedInput?(blockedCounter.count)
            }
        }

        return shouldSwallow
    }
}
