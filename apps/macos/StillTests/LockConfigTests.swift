import XCTest
@testable import Still

@MainActor
final class LockConfigTests: XCTestCase {
    func testPresetDurations() {
        XCTAssertEqual(DurationPreset.thirtySeconds.presetSeconds, 30)
        XCTAssertEqual(DurationPreset.oneMinute.presetSeconds, 60)
        XCTAssertEqual(DurationPreset.twoMinutes.presetSeconds, 120)
        XCTAssertEqual(DurationPreset.threeMinutes.presetSeconds, 180)
        XCTAssertNil(DurationPreset.custom.presetSeconds)
    }

    func testDurationClampingBoundaries() {
        XCTAssertEqual(LockConfig.clampDuration(-10), 5)
        XCTAssertEqual(LockConfig.clampDuration(0), 5)
        XCTAssertEqual(LockConfig.clampDuration(4), 5)
        XCTAssertEqual(LockConfig.clampDuration(5), 5)
        XCTAssertEqual(LockConfig.clampDuration(120), 120)
        XCTAssertEqual(LockConfig.clampDuration(900), 900)
        XCTAssertEqual(LockConfig.clampDuration(901), 900)
        XCTAssertEqual(LockConfig.clampDuration(10_000), 900)
    }

    func testCustomDurationValidationAndOverflowProtection() {
        var config = LockConfig(
            lockKeyboard: true,
            lockTrackpad: false,
            selectedPreset: .custom,
            customValue: 4,
            customUnit: .seconds,
            dimScreen: false
        )
        XCTAssertFalse(config.isCustomDurationValid)
        XCTAssertFalse(config.isConfigurationValid)
        XCTAssertEqual(config.effectiveDurationSeconds, 5)

        config.customValue = 5
        XCTAssertTrue(config.isCustomDurationValid)
        XCTAssertTrue(config.isConfigurationValid)
        XCTAssertEqual(config.effectiveDurationSeconds, 5)

        config.customUnit = .minutes
        config.customValue = 15
        XCTAssertTrue(config.isCustomDurationValid)
        XCTAssertEqual(config.effectiveDurationSeconds, 900)

        config.customValue = 16
        XCTAssertFalse(config.isCustomDurationValid)
        XCTAssertFalse(config.isConfigurationValid)
        XCTAssertEqual(config.effectiveDurationSeconds, 900)

        config.customValue = Int.max
        XCTAssertFalse(config.isCustomDurationValid)
        XCTAssertEqual(config.effectiveDurationSeconds, 900)
    }

    func testDeviceSelectionRequirement() {
        let noneSelected = LockConfig(lockKeyboard: false, lockTrackpad: false)
        XCTAssertFalse(noneSelected.hasSelectedDevice)
        XCTAssertFalse(noneSelected.isConfigurationValid)

        let keyboardOnly = LockConfig(lockKeyboard: true, lockTrackpad: false)
        XCTAssertTrue(keyboardOnly.hasSelectedDevice)
        XCTAssertTrue(keyboardOnly.isConfigurationValid)

        let trackpadOnly = LockConfig(lockKeyboard: false, lockTrackpad: true)
        XCTAssertTrue(trackpadOnly.hasSelectedDevice)
        XCTAssertTrue(trackpadOnly.isConfigurationValid)
    }

    func testCountdownFormatting() {
        XCTAssertEqual(LockConfig.formatMenuBarCountdown(45), "45s")
        XCTAssertEqual(LockConfig.formatMenuBarCountdown(59), "59s")
        XCTAssertEqual(LockConfig.formatMenuBarCountdown(60), "1:00")
        XCTAssertEqual(LockConfig.formatMenuBarCountdown(125), "2:05")
        XCTAssertEqual(LockConfig.formatClockCountdown(9), "0:09")
        XCTAssertEqual(LockConfig.formatClockCountdown(180), "3:00")
    }

    func testSettingsStorePersistenceAndStartupPreference() {
        let suiteName = "com.stillapp.tests.\(UUID().uuidString)"
        guard let defaults = UserDefaults(suiteName: suiteName) else {
            XCTFail("Failed to create isolated UserDefaults suite")
            return
        }
        defer {
            defaults.removePersistentDomain(forName: suiteName)
        }

        let store = SettingsStore(defaults: defaults)
        let saved = LockConfig(
            lockKeyboard: true,
            lockTrackpad: false,
            selectedPreset: .custom,
            customValue: 90,
            customUnit: .seconds,
            dimScreen: false
        )
        store.saveConfig(saved)

        let loaded = store.loadConfig()
        XCTAssertEqual(loaded, saved)

        // Setting an explicit startup duration preference overrides selectedPreset on load
        store.startupDurationPreference = .twoMinutes
        let overridden = store.loadConfig()
        XCTAssertEqual(overridden.selectedPreset, .twoMinutes)
        XCTAssertEqual(overridden.customValue, 90)
        XCTAssertEqual(overridden.lockKeyboard, true)
        XCTAssertEqual(overridden.lockTrackpad, false)

        // Sound & global shortcut preferences default to true and persist changes
        XCTAssertTrue(store.soundEnabled)
        XCTAssertTrue(store.globalShortcutEnabled)
        store.soundEnabled = false
        store.globalShortcutEnabled = false
        XCTAssertFalse(store.soundEnabled)
        XCTAssertFalse(store.globalShortcutEnabled)
    }
}
