import Foundation

@MainActor
final class SettingsStore {
    private enum Keys {
        static let hasSavedConfig = "still.hasSavedConfig"
        static let lockKeyboard = "still.lockKeyboard"
        static let lockTrackpad = "still.lockTrackpad"
        static let selectedPreset = "still.selectedPreset"
        static let customValue = "still.customValue"
        static let customUnit = "still.customUnit"
        static let dimScreen = "still.dimScreen"
        static let startupDurationPreference = "still.startupDurationPreference"
        static let soundEnabled = "still.soundEnabled"
        static let globalShortcutEnabled = "still.globalShortcutEnabled"
    }

    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    var soundEnabled: Bool {
        get {
            guard defaults.object(forKey: Keys.soundEnabled) != nil else {
                return true
            }
            return defaults.bool(forKey: Keys.soundEnabled)
        }
        set {
            defaults.set(newValue, forKey: Keys.soundEnabled)
        }
    }

    var globalShortcutEnabled: Bool {
        get {
            guard defaults.object(forKey: Keys.globalShortcutEnabled) != nil else {
                return true
            }
            return defaults.bool(forKey: Keys.globalShortcutEnabled)
        }
        set {
            defaults.set(newValue, forKey: Keys.globalShortcutEnabled)
        }
    }

    var startupDurationPreference: StartupDurationPreference {
        get {
            guard let raw = defaults.string(forKey: Keys.startupDurationPreference),
                  let pref = StartupDurationPreference(rawValue: raw) else {
                return .rememberLastUsed
            }
            return pref
        }
        set {
            defaults.set(newValue.rawValue, forKey: Keys.startupDurationPreference)
        }
    }

    func loadConfig() -> LockConfig {
        var config = LockConfig()
        guard defaults.bool(forKey: Keys.hasSavedConfig) else {
            if let overridePreset = startupDurationPreference.matchingPreset {
                config.selectedPreset = overridePreset
            }
            return config
        }

        config.lockKeyboard = defaults.bool(forKey: Keys.lockKeyboard)
        config.lockTrackpad = defaults.bool(forKey: Keys.lockTrackpad)

        if let rawPreset = defaults.string(forKey: Keys.selectedPreset),
           let preset = DurationPreset(rawValue: rawPreset) {
            config.selectedPreset = preset
        }

        let savedCustomValue = defaults.integer(forKey: Keys.customValue)
        if savedCustomValue > 0 {
            config.customValue = savedCustomValue
        }

        if let rawUnit = defaults.string(forKey: Keys.customUnit),
           let unit = CustomUnit(rawValue: rawUnit) {
            config.customUnit = unit
        }

        config.dimScreen = defaults.bool(forKey: Keys.dimScreen)

        if let overridePreset = startupDurationPreference.matchingPreset {
            config.selectedPreset = overridePreset
        }

        return config
    }

    func saveConfig(_ config: LockConfig) {
        defaults.set(true, forKey: Keys.hasSavedConfig)
        defaults.set(config.lockKeyboard, forKey: Keys.lockKeyboard)
        defaults.set(config.lockTrackpad, forKey: Keys.lockTrackpad)
        defaults.set(config.selectedPreset.rawValue, forKey: Keys.selectedPreset)
        defaults.set(config.customValue, forKey: Keys.customValue)
        defaults.set(config.customUnit.rawValue, forKey: Keys.customUnit)
        defaults.set(config.dimScreen, forKey: Keys.dimScreen)
    }
}
