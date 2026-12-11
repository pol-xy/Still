import CoreGraphics
import Foundation

struct EventMaskBuilder: Sendable {
    static let escapeKeyCode: Int64 = 53
    /// `NX_SYSDEFINED` (14) — carries MacBook top-row brightness, volume, media, and Mission Control keys.
    static let systemDefinedEventRawValue: UInt32 = 14

    /// AppKit / WindowServer raw `CGEventType` values for trackpad gestures & Force Touch.
    static let trackpadGestureRawValues: [UInt32] = [
        18, // NSEvent.EventType.rotate
        19, // NSEvent.EventType.beginGesture
        20, // NSEvent.EventType.endGesture
        29, // NSEvent.EventType.gesture
        30, // NSEvent.EventType.magnify
        31, // NSEvent.EventType.swipe
        32, // NSEvent.EventType.smartMagnify
        34  // NSEvent.EventType.pressure (Force Click)
    ]

    static let keyboardStandardTypes: [CGEventType] = [
        .keyDown,
        .keyUp,
        .flagsChanged
    ]

    static let pointerStandardTypes: [CGEventType] = [
        .leftMouseDown,
        .leftMouseUp,
        .rightMouseDown,
        .rightMouseUp,
        .mouseMoved,
        .leftMouseDragged,
        .rightMouseDragged,
        .scrollWheel,
        .otherMouseDown,
        .otherMouseUp,
        .otherMouseDragged
    ]

    private static func bit(for type: CGEventType) -> CGEventMask {
        CGEventMask(1) << CGEventMask(type.rawValue)
    }

    private static func bit(forRawValue raw: UInt32) -> CGEventMask {
        CGEventMask(1) << CGEventMask(raw)
    }

    /// Builds the `CGEventMask` for a cleaning session.
    /// Always includes `.keyDown` and `.keyUp` whenever any device is locked so the 3-second `Esc` failsafe works even in Trackpad-Only mode.
    static func buildMask(lockKeyboard: Bool, lockTrackpad: Bool) -> CGEventMask {
        guard lockKeyboard || lockTrackpad else {
            return 0
        }

        var mask: CGEventMask = bit(for: .keyDown) | bit(for: .keyUp)

        if lockKeyboard {
            mask |= bit(for: .flagsChanged)
            mask |= bit(forRawValue: systemDefinedEventRawValue)
        }

        if lockTrackpad {
            for type in pointerStandardTypes {
                mask |= bit(for: type)
            }
            for raw in trackpadGestureRawValues {
                mask |= bit(forRawValue: raw)
            }
        }

        return mask
    }

    static func contains(_ mask: CGEventMask, type: CGEventType) -> Bool {
        (mask & bit(for: type)) != 0
    }

    static func contains(_ mask: CGEventMask, rawValue: UInt32) -> Bool {
        (mask & bit(forRawValue: rawValue)) != 0
    }

    static func isKeyboardEvent(rawValue: UInt32) -> Bool {
        if rawValue == systemDefinedEventRawValue {
            return true
        }
        return keyboardStandardTypes.contains { $0.rawValue == rawValue }
    }

    static func isTrackpadOrPointerEvent(rawValue: UInt32) -> Bool {
        if trackpadGestureRawValues.contains(rawValue) {
            return true
        }
        return pointerStandardTypes.contains { $0.rawValue == rawValue }
    }

    /// Determines whether an intercepted event should be swallowed (`true`) or allowed through (`false`).
    static func shouldSwallowEvent(
        typeRawValue: UInt32,
        keyCode: Int64?,
        isAutorepeat: Bool = false,
        lockKeyboard: Bool,
        lockTrackpad: Bool
    ) -> Bool {
        if isKeyboardEvent(rawValue: typeRawValue) {
            if lockKeyboard {
                return true
            }
            // In Trackpad-Only mode, allow regular typing through,
            // only suppressing repeated Esc key-downs while the user holds Esc to unlock.
            if lockTrackpad,
               typeRawValue == CGEventType.keyDown.rawValue,
               keyCode == escapeKeyCode,
               isAutorepeat {
                return true
            }
            return false
        }

        if isTrackpadOrPointerEvent(rawValue: typeRawValue) {
            return lockTrackpad
        }

        return false
    }
}

/// Counts meaningful blocked interactions while throttling high-frequency pointer/gesture streams.
struct BlockedInputCounter: Sendable {
    let pointerCooldownSeconds: TimeInterval
    let modifierCooldownSeconds: TimeInterval

    private(set) var count: Int = 0
    private var lastPointerCountUptime: TimeInterval = -.greatestFiniteMagnitude
    private var lastModifierCountUptime: TimeInterval = -.greatestFiniteMagnitude

    init(
        pointerCooldownSeconds: TimeInterval = 0.35,
        modifierCooldownSeconds: TimeInterval = 0.22
    ) {
        self.pointerCooldownSeconds = max(0.05, pointerCooldownSeconds)
        self.modifierCooldownSeconds = max(0.05, modifierCooldownSeconds)
    }

    mutating func reset() {
        count = 0
        lastPointerCountUptime = -.greatestFiniteMagnitude
        lastModifierCountUptime = -.greatestFiniteMagnitude
    }

    /// Records a swallowed event and returns `true` when it represents a distinct user/cloth touch.
    mutating func recordSwallowedEvent(
        typeRawValue: UInt32,
        keyCode: Int64?,
        isAutorepeat: Bool,
        uptime: TimeInterval
    ) -> Bool {
        if typeRawValue == CGEventType.keyDown.rawValue {
            guard !isAutorepeat, keyCode != EventMaskBuilder.escapeKeyCode else {
                return false
            }
            count += 1
            return true
        }

        if typeRawValue == CGEventType.keyUp.rawValue {
            return false
        }

        if typeRawValue == CGEventType.flagsChanged.rawValue
            || typeRawValue == EventMaskBuilder.systemDefinedEventRawValue {
            guard (uptime - lastModifierCountUptime) >= modifierCooldownSeconds else {
                return false
            }
            lastModifierCountUptime = uptime
            count += 1
            return true
        }

        if typeRawValue == CGEventType.leftMouseDown.rawValue
            || typeRawValue == CGEventType.rightMouseDown.rawValue
            || typeRawValue == CGEventType.otherMouseDown.rawValue {
            lastPointerCountUptime = uptime
            count += 1
            return true
        }

        if typeRawValue == CGEventType.leftMouseUp.rawValue
            || typeRawValue == CGEventType.rightMouseUp.rawValue
            || typeRawValue == CGEventType.otherMouseUp.rawValue {
            return false
        }

        if EventMaskBuilder.isTrackpadOrPointerEvent(rawValue: typeRawValue) {
            guard (uptime - lastPointerCountUptime) >= pointerCooldownSeconds else {
                return false
            }
            lastPointerCountUptime = uptime
            count += 1
            return true
        }

        return false
    }
}
