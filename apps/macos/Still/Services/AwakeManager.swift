import Foundation

@MainActor
final class AwakeManager {
    private var activityToken: NSObjectProtocol?

    var isKeepingAwake: Bool {
        activityToken != nil
    }

    func beginKeepingAwake() {
        guard activityToken == nil else { return }
        activityToken = ProcessInfo.processInfo.beginActivity(
            options: [.idleDisplaySleepDisabled, .idleSystemSleepDisabled],
            reason: "Still cleaning session active"
        )
    }

    func endKeepingAwake() {
        guard let token = activityToken else { return }
        ProcessInfo.processInfo.endActivity(token)
        activityToken = nil
    }
}
