import Carbon
import Foundation

private func stillGlobalHotKeyHandler(
    nextHandler: EventHandlerCallRef?,
    event: EventRef?,
    userData: UnsafeMutableRawPointer?
) -> OSStatus {
    guard let userData else { return noErr }
    let rawAddress = Int(bitPattern: userData)
    MainActor.assumeIsolated {
        guard let ptr = UnsafeMutableRawPointer(bitPattern: rawAddress) else { return }
        let manager = Unmanaged<GlobalShortcutManager>.fromOpaque(ptr).takeUnretainedValue()
        manager.handleHotKeyFired()
    }
    return noErr
}

/// Registers the optional system-wide `⌃⌥⌘L` Quick-Lock shortcut via Carbon Event Manager.
@MainActor
final class GlobalShortcutManager {
    static let displayShortcut = "⌃⌥⌘L"

    // Virtual key code for ANSI 'L' = 0x25 (37)
    private static let keyCodeL: UInt32 = 0x25
    private static let modifiers: UInt32 = UInt32(controlKey | optionKey | cmdKey)
    private static let hotKeySignature: OSType = 0x5354_4C4C // 'STLL'

    private var hotKeyRef: EventHotKeyRef?
    private var eventHandlerRef: EventHandlerRef?

    var onTrigger: (() -> Void)?

    var isRegistered: Bool {
        hotKeyRef != nil
    }

    func setEnabled(_ enabled: Bool) {
        if enabled {
            registerIfNeeded()
        } else {
            unregister()
        }
    }

    func registerIfNeeded() {
        guard hotKeyRef == nil else { return }

        var eventSpec = EventTypeSpec(
            eventClass: OSType(kEventClassKeyboard),
            eventKind: UInt32(kEventHotKeyPressed)
        )

        let selfPtr = Unmanaged.passUnretained(self).toOpaque()
        var handlerRef: EventHandlerRef?
        let installStatus = InstallEventHandler(
            GetApplicationEventTarget(),
            stillGlobalHotKeyHandler,
            1,
            &eventSpec,
            selfPtr,
            &handlerRef
        )

        guard installStatus == noErr, let handlerRef else {
            return
        }

        let hotKeyID = EventHotKeyID(signature: Self.hotKeySignature, id: 1)
        var newHotKeyRef: EventHotKeyRef?
        let registerStatus = RegisterEventHotKey(
            Self.keyCodeL,
            Self.modifiers,
            hotKeyID,
            GetApplicationEventTarget(),
            0,
            &newHotKeyRef
        )

        if registerStatus == noErr, let newHotKeyRef {
            self.eventHandlerRef = handlerRef
            self.hotKeyRef = newHotKeyRef
        } else {
            RemoveEventHandler(handlerRef)
        }
    }

    func unregister() {
        if let hotKeyRef {
            UnregisterEventHotKey(hotKeyRef)
            self.hotKeyRef = nil
        }
        if let eventHandlerRef {
            RemoveEventHandler(eventHandlerRef)
            self.eventHandlerRef = nil
        }
    }

    fileprivate func handleHotKeyFired() {
        onTrigger?()
    }
}
