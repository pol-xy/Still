import Foundation

/// Key-repeat-independent 3-second `Esc` hold state machine.
@MainActor
final class EscHoldTracker {
    let holdDuration: TimeInterval
    let tickInterval: TimeInterval
    private let now: () -> TimeInterval
    private let scheduleRepeatingTimer: Bool

    private(set) var isHolding: Bool = false
    private(set) var progress: Double = 0.0
    private var holdStartTime: TimeInterval?
    private var timer: Timer?

    var onProgressChanged: ((Double, Bool) -> Void)?
    var onUnlockTriggered: (() -> Void)?

    init(
        holdDuration: TimeInterval = 3.0,
        tickInterval: TimeInterval = 0.05,
        scheduleRepeatingTimer: Bool = true,
        now: @escaping () -> TimeInterval = { ProcessInfo.processInfo.systemUptime }
    ) {
        self.holdDuration = max(0.1, holdDuration)
        self.tickInterval = max(0.01, tickInterval)
        self.scheduleRepeatingTimer = scheduleRepeatingTimer
        self.now = now
    }

    func handleEscapeKeyDown(isAutorepeat: Bool) {
        guard !isAutorepeat, !isHolding else { return }

        isHolding = true
        holdStartTime = now()
        progress = 0.0
        onProgressChanged?(0.0, true)

        if scheduleRepeatingTimer {
            let newTimer = Timer(timeInterval: tickInterval, repeats: true) { [weak self] _ in
                MainActor.assumeIsolated {
                    self?.evaluateProgress()
                }
            }
            RunLoop.main.add(newTimer, forMode: .common)
            timer = newTimer
        }
    }

    func handleEscapeKeyUp() {
        guard isHolding else { return }
        reset(notify: true)
    }

    /// Evaluates elapsed hold time against `holdDuration`. Can be driven directly in unit tests with a simulated clock.
    func evaluateProgress() {
        guard isHolding, let start = holdStartTime else { return }
        let elapsed = max(0.0, now() - start)
        let clamped = min(1.0, elapsed / holdDuration)
        progress = clamped

        if elapsed >= holdDuration {
            reset(notify: true)
            onUnlockTriggered?()
        } else {
            onProgressChanged?(clamped, true)
        }
    }

    func reset(notify: Bool = true) {
        let wasHolding = isHolding
        timer?.invalidate()
        timer = nil
        isHolding = false
        holdStartTime = nil
        progress = 0.0
        if notify && wasHolding {
            onProgressChanged?(0.0, false)
        }
    }
}
