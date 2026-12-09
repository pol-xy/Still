import AppKit
import CoreGraphics
import SwiftUI

@MainActor
final class OverlayWindowManager {
    private var windows: [NSWindow] = []
    private var isCursorHidden: Bool = false
    private var screenObserver: NSObjectProtocol?
    private weak var activeController: StillController?

    var isShowing: Bool {
        !windows.isEmpty
    }

    func show(controller: StillController) {
        hide()
        activeController = controller

        buildWindows(for: controller)

        if controller.config.dimScreen && controller.config.lockTrackpad {
            hideCursorIfNeeded()
        }

        screenObserver = NotificationCenter.default.addObserver(
            forName: NSApplication.didChangeScreenParametersNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated {
                self?.rebuildWindowsForScreenChange()
            }
        }
    }

    func hide() {
        if let observer = screenObserver {
            NotificationCenter.default.removeObserver(observer)
            screenObserver = nil
        }

        restoreCursorIfNeeded()

        for window in windows {
            window.orderOut(nil)
            window.close()
        }
        windows.removeAll()
        activeController = nil
    }

    private func rebuildWindowsForScreenChange() {
        guard let controller = activeController, controller.isCleaning else {
            return
        }
        for window in windows {
            window.orderOut(nil)
            window.close()
        }
        windows.removeAll()
        buildWindows(for: controller)
    }

    private func buildWindows(for controller: StillController) {
        let screens = NSScreen.screens
        let primaryScreen = NSScreen.main ?? screens.first

        for screen in screens {
            let isPrimary = (screen == primaryScreen)
            let window = NSWindow(
                contentRect: screen.frame,
                styleMask: [.borderless],
                backing: .buffered,
                defer: false
            )
            window.setFrame(screen.frame, display: true)
            window.isReleasedWhenClosed = false
            window.level = .screenSaver
            window.backgroundColor = .clear
            window.isOpaque = false
            window.hasShadow = false
            window.ignoresMouseEvents = controller.config.lockTrackpad
            window.collectionBehavior = [
                .canJoinAllSpaces,
                .fullScreenAuxiliary,
                .stationary,
                .ignoresCycle
            ]

            let overlayView = CleaningOverlayView(
                controller: controller,
                showsCenterControls: isPrimary
            )
            window.contentView = NSHostingView(rootView: overlayView)
            window.orderFrontRegardless()
            windows.append(window)
        }
    }

    private func hideCursorIfNeeded() {
        guard !isCursorHidden else { return }
        CGDisplayHideCursor(CGMainDisplayID())
        isCursorHidden = true
    }

    private func restoreCursorIfNeeded() {
        guard isCursorHidden else { return }
        CGDisplayShowCursor(CGMainDisplayID())
        isCursorHidden = false
    }
}
