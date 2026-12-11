import AppKit
import SwiftUI

@main
struct StillApp: App {
    @State private var controller = StillController()

    var body: some Scene {
        MenuBarExtra {
            MenuBarPopoverView(controller: controller)
        } label: {
            HStack(spacing: 5) {
                Image("MenuBarIcon")
                    .renderingMode(.template)

                if controller.isCleaning {
                    Text(controller.menuBarCountdownLabel)
                        .font(.system(size: 12, weight: .medium, design: .rounded))
                        .monospacedDigit()
                } else if controller.showingCompletionCelebration {
                    Text("Clean ✓")
                        .font(.system(size: 11.5, weight: .semibold, design: .rounded))
                }
            }
        }
        .menuBarExtraStyle(.window)

        Settings {
            SettingsView(controller: controller)
        }
    }
}
