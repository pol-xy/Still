import XCTest
@testable import Still

@MainActor
final class EscHoldTrackerTests: XCTestCase {
    func testCompletesAfterThreeSecondsWithoutKeyRepeat() {
        var simulatedTime: TimeInterval = 100.0
        let tracker = EscHoldTracker(
            holdDuration: 3.0,
            scheduleRepeatingTimer: false,
            now: { simulatedTime }
        )

        var recordedProgress: [(Double, Bool)] = []
        var unlockCount = 0

        tracker.onProgressChanged = { progress, holding in
            recordedProgress.append((progress, holding))
        }
        tracker.onUnlockTriggered = {
            unlockCount += 1
        }

        // Single initial keyDown (simulating macOS Key Repeat disabled)
        tracker.handleEscapeKeyDown(isAutorepeat: false)
        XCTAssertTrue(tracker.isHolding)
        XCTAssertEqual(unlockCount, 0)

        simulatedTime = 101.5
        tracker.evaluateProgress()
        XCTAssertTrue(tracker.isHolding)
        XCTAssertEqual(tracker.progress, 0.5, accuracy: 0.001)
        XCTAssertEqual(unlockCount, 0)

        // Autorepeat keyDown mid-hold must not restart the 3-second clock
        tracker.handleEscapeKeyDown(isAutorepeat: true)

        simulatedTime = 103.0
        tracker.evaluateProgress()
        XCTAssertFalse(tracker.isHolding)
        XCTAssertEqual(tracker.progress, 0.0, accuracy: 0.001)
        XCTAssertEqual(unlockCount, 1)
        XCTAssertEqual(recordedProgress.last?.1, false)
    }

    func testEarlyKeyReleaseCancelsUnlockAndAllowsSubsequentHold() {
        var simulatedTime: TimeInterval = 50.0
        let tracker = EscHoldTracker(
            holdDuration: 3.0,
            scheduleRepeatingTimer: false,
            now: { simulatedTime }
        )

        var unlockCount = 0
        tracker.onUnlockTriggered = {
            unlockCount += 1
        }

        tracker.handleEscapeKeyDown(isAutorepeat: false)
        simulatedTime = 52.4
        tracker.evaluateProgress()
        XCTAssertEqual(tracker.progress, 0.8, accuracy: 0.001)

        // User releases Esc at 2.4s before threshold
        tracker.handleEscapeKeyUp()
        XCTAssertFalse(tracker.isHolding)
        XCTAssertEqual(tracker.progress, 0.0, accuracy: 0.001)

        simulatedTime = 55.0
        tracker.evaluateProgress()
        XCTAssertEqual(unlockCount, 0)

        // Fresh 3s hold succeeds
        tracker.handleEscapeKeyDown(isAutorepeat: false)
        simulatedTime = 58.1
        tracker.evaluateProgress()
        XCTAssertEqual(unlockCount, 1)
    }
}
