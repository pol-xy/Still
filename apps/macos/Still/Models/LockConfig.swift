import Foundation

enum DurationPreset: String, CaseIterable, Codable, Sendable, Identifiable {
    case thirtySeconds = "30s"
    case oneMinute = "1m"
    case twoMinutes = "2m"
    case threeMinutes = "3m"
    case custom = "Custom"

    var id: String { rawValue }

    var title: String { rawValue }

    var presetSeconds: Int? {
        switch self {
        case .thirtySeconds: return 30
        case .oneMinute: return 60
        case .twoMinutes: return 120
        case .threeMinutes: return 180
        case .custom: return nil
        }
    }
}

enum CustomUnit: String, CaseIterable, Codable, Sendable, Identifiable {
    case seconds = "sec"
    case minutes = "min"

    var id: String { rawValue }

    var multiplier: Int {
        switch self {
        case .seconds: return 1
        case .minutes: return 60
        }
    }
}

enum StartupDurationPreference: String, CaseIterable, Codable, Sendable, Identifiable {
    case rememberLastUsed = "remember"
    case thirtySeconds = "30s"
    case oneMinute = "1m"
    case twoMinutes = "2m"
    case threeMinutes = "3m"

    var id: String { rawValue }

    var label: String {
        switch self {
        case .rememberLastUsed: return "Remember last used"
        case .thirtySeconds: return "30 seconds"
        case .oneMinute: return "1 minute"
        case .twoMinutes: return "2 minutes"
        case .threeMinutes: return "3 minutes"
        }
    }

    var matchingPreset: DurationPreset? {
        switch self {
        case .rememberLastUsed: return nil
        case .thirtySeconds: return .thirtySeconds
        case .oneMinute: return .oneMinute
        case .twoMinutes: return .twoMinutes
        case .threeMinutes: return .threeMinutes
        }
    }
}

struct LockConfig: Equatable, Codable, Sendable {
    static let minDurationSeconds: Int = 5
    static let maxDurationSeconds: Int = 900 // 15 minutes

    var lockKeyboard: Bool = true
    var lockTrackpad: Bool = true
    var selectedPreset: DurationPreset = .oneMinute
    var customValue: Int = 45
    var customUnit: CustomUnit = .seconds
    var dimScreen: Bool = true

    var hasSelectedDevice: Bool {
        lockKeyboard || lockTrackpad
    }

    var rawCustomSeconds: Int {
        guard customValue > 0 else { return 0 }
        let (product, overflow) = customValue.multipliedReportingOverflow(by: customUnit.multiplier)
        return overflow ? Int.max : product
    }

    var isCustomDurationValid: Bool {
        (Self.minDurationSeconds...Self.maxDurationSeconds).contains(rawCustomSeconds)
    }

    var isConfigurationValid: Bool {
        guard hasSelectedDevice else { return false }
        if selectedPreset == .custom {
            return isCustomDurationValid
        }
        return true
    }

    var clampedCustomSeconds: Int {
        Self.clampDuration(rawCustomSeconds)
    }

    var effectiveDurationSeconds: Int {
        if let seconds = selectedPreset.presetSeconds {
            return seconds
        }
        return clampedCustomSeconds
    }

    mutating func clampCustomInput() {
        let clampedTotal = clampedCustomSeconds
        switch customUnit {
        case .seconds:
            customValue = clampedTotal
        case .minutes:
            let mins = max(1, min(15, Int(round(Double(clampedTotal) / 60.0))))
            customValue = mins
        }
    }

    static func clampDuration(_ seconds: Int) -> Int {
        min(maxDurationSeconds, max(minDurationSeconds, seconds))
    }

    static func formatMenuBarCountdown(_ seconds: Int) -> String {
        let clamped = max(0, seconds)
        if clamped < 60 {
            return "\(clamped)s"
        }
        let mins = clamped / 60
        let secs = clamped % 60
        return String(format: "%d:%02d", mins, secs)
    }

    static func formatClockCountdown(_ seconds: Int) -> String {
        let clamped = max(0, seconds)
        let mins = clamped / 60
        let secs = clamped % 60
        return String(format: "%d:%02d", mins, secs)
    }
}
