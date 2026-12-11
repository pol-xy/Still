import ServiceManagement
import SwiftUI

struct SettingsView: View {
    @Bindable var controller: StillController
    @State private var launchAtLogin: Bool = false
    @State private var loginItemError: String?

    var body: some View {
        Form {
            Section("General") {
                Toggle("Launch Still at Login", isOn: Binding(
                    get: { launchAtLogin },
                    set: { updateLaunchAtLogin($0) }
                ))

                if let loginItemError {
                    Text(loginItemError)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                Picker("Startup Lock Duration", selection: $controller.startupDurationPreference) {
                    ForEach(StartupDurationPreference.allCases) { option in
                        Text(option.label).tag(option)
                    }
                }
            }

            Section("Sound & Shortcuts") {
                Toggle("Sound Effects", isOn: Binding(
                    get: { controller.soundEnabled },
                    set: { newValue in
                        controller.soundEnabled = newValue
                        if newValue {
                            controller.playUITick()
                        }
                    }
                ))

                Toggle("Global Quick-Lock Shortcut (\(GlobalShortcutManager.displayShortcut))", isOn: $controller.globalShortcutEnabled)

                Text("Subtle glass tones play for countdowns and unlock completion. Force Touch trackpad haptics automatically follow your macOS Trackpad settings.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            Section("Accessibility Permission") {
                HStack {
                    Label(
                        controller.permissionManager.isTrusted ? "Accessibility Granted" : "Permission Required",
                        systemImage: controller.permissionManager.isTrusted
                            ? "checkmark.shield.fill"
                            : "exclamationmark.shield.fill"
                    )
                    .foregroundStyle(controller.permissionManager.isTrusted ? .green : .orange)

                    Spacer()

                    Button("Re-check") {
                        _ = controller.permissionManager.refreshTrustStatus()
                    }

                    Button("Open Settings…") {
                        if controller.permissionManager.isTrusted {
                            controller.permissionManager.openAccessibilitySettings()
                        } else {
                            controller.permissionManager.requestAccessAndOpenSettings()
                        }
                    }
                }

                Text("Still uses macOS Accessibility event taps to temporarily swallow keyboard and trackpad input while cleaning.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            Section("Failsafes") {
                LabeledContent("Emergency Unlock", value: "Hold Esc for 3 seconds")
                LabeledContent("Timer Safety Range", value: "5 seconds – 15 minutes")
                LabeledContent("Auto-Unlock Triggers", value: "Timer end, Sleep, or Quit")
            }
        }
        .formStyle(.grouped)
        .frame(width: 440, height: 430)
        .onAppear {
            _ = controller.permissionManager.refreshTrustStatus()
            refreshLoginItemStatus()
        }
    }

    private func refreshLoginItemStatus() {
        launchAtLogin = (SMAppService.mainApp.status == .enabled)
    }

    private func updateLaunchAtLogin(_ enabled: Bool) {
        loginItemError = nil
        do {
            if enabled {
                try SMAppService.mainApp.register()
            } else {
                try SMAppService.mainApp.unregister()
            }
            refreshLoginItemStatus()
        } catch {
            refreshLoginItemStatus()
            loginItemError = "Could not update Login Item (\(error.localizedDescription)). Move Still.app to /Applications if needed."
        }
    }
}
