import CoreGraphics
import XCTest
@testable import Still

final class EventMaskBuilderTests: XCTestCase {
    func testEmptyMaskWhenNoDeviceLocked() {
        let mask = EventMaskBuilder.buildMask(lockKeyboard: false, lockTrackpad: false)
        XCTAssertEqual(mask, 0)
    }

    func testKeyboardOnlyMaskIncludesMediaKeysAndExcludesPointer() {
        let mask = EventMaskBuilder.buildMask(lockKeyboard: true, lockTrackpad: false)

        XCTAssertTrue(EventMaskBuilder.contains(mask, type: .keyDown))
        XCTAssertTrue(EventMaskBuilder.contains(mask, type: .keyUp))
        XCTAssertTrue(EventMaskBuilder.contains(mask, type: .flagsChanged))
        XCTAssertTrue(EventMaskBuilder.contains(mask, rawValue: EventMaskBuilder.systemDefinedEventRawValue))

        XCTAssertFalse(EventMaskBuilder.contains(mask, type: .leftMouseDown))
        XCTAssertFalse(EventMaskBuilder.contains(mask, type: .mouseMoved))
        XCTAssertFalse(EventMaskBuilder.contains(mask, type: .scrollWheel))
        XCTAssertFalse(EventMaskBuilder.contains(mask, rawValue: 30)) // Magnify gesture
    }

    func testTrackpadOnlyMaskIncludesGesturesAndMonitorsKeyDownUpForEscFailsafe() {
        let mask = EventMaskBuilder.buildMask(lockKeyboard: false, lockTrackpad: true)

        // Must still monitor keyDown/keyUp so Hold Esc (3s) unlocks Trackpad-Only mode
        XCTAssertTrue(EventMaskBuilder.contains(mask, type: .keyDown))
        XCTAssertTrue(EventMaskBuilder.contains(mask, type: .keyUp))
        XCTAssertFalse(EventMaskBuilder.contains(mask, type: .flagsChanged))
        XCTAssertFalse(EventMaskBuilder.contains(mask, rawValue: EventMaskBuilder.systemDefinedEventRawValue))

        for pointerType in EventMaskBuilder.pointerStandardTypes {
            XCTAssertTrue(EventMaskBuilder.contains(mask, type: pointerType), "Missing pointer type \(pointerType.rawValue)")
        }
        for gestureRaw in EventMaskBuilder.trackpadGestureRawValues {
            XCTAssertTrue(EventMaskBuilder.contains(mask, rawValue: gestureRaw), "Missing gesture raw type \(gestureRaw)")
        }
    }

    func testEventSwallowingDecisionAcrossModes() {
        // Keyboard-Only: swallow all keyboard + media keys, pass pointer events
        XCTAssertTrue(
            EventMaskBuilder.shouldSwallowEvent(
                typeRawValue: CGEventType.keyDown.rawValue,
                keyCode: 0,
                lockKeyboard: true,
                lockTrackpad: false
            )
        )
        XCTAssertTrue(
            EventMaskBuilder.shouldSwallowEvent(
                typeRawValue: EventMaskBuilder.systemDefinedEventRawValue,
                keyCode: nil,
                lockKeyboard: true,
                lockTrackpad: false
            )
        )
        XCTAssertFalse(
            EventMaskBuilder.shouldSwallowEvent(
                typeRawValue: CGEventType.leftMouseDown.rawValue,
                keyCode: nil,
                lockKeyboard: true,
                lockTrackpad: false
            )
        )

        // Trackpad-Only: pass regular typing & single Esc press, suppress Esc autorepeat, swallow pointer/gestures
        XCTAssertFalse(
            EventMaskBuilder.shouldSwallowEvent(
                typeRawValue: CGEventType.keyDown.rawValue,
                keyCode: 0,
                isAutorepeat: false,
                lockKeyboard: false,
                lockTrackpad: true
            )
        )
        XCTAssertFalse(
            EventMaskBuilder.shouldSwallowEvent(
                typeRawValue: CGEventType.keyDown.rawValue,
                keyCode: EventMaskBuilder.escapeKeyCode,
                isAutorepeat: false,
                lockKeyboard: false,
                lockTrackpad: true
            )
        )
        XCTAssertTrue(
            EventMaskBuilder.shouldSwallowEvent(
                typeRawValue: CGEventType.keyDown.rawValue,
                keyCode: EventMaskBuilder.escapeKeyCode,
                isAutorepeat: true,
                lockKeyboard: false,
                lockTrackpad: true
            )
        )
        XCTAssertTrue(
            EventMaskBuilder.shouldSwallowEvent(
                typeRawValue: CGEventType.mouseMoved.rawValue,
                keyCode: nil,
                lockKeyboard: false,
                lockTrackpad: true
            )
        )
        XCTAssertTrue(
            EventMaskBuilder.shouldSwallowEvent(
                typeRawValue: 31, // Swipe gesture
                keyCode: nil,
                lockKeyboard: false,
                lockTrackpad: true
            )
        )
    }
}
