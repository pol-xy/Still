import AppKit
import CoreGraphics
import SwiftUI

@MainActor
final class OverlayWindowManager {
    private var windows: [NSWindow] = []
    private var isCursorHidden: Bool = false
    private var screenObserver: NSObjectProtocol?
    private weak var activeController: StillController?
    private var hideGeneration: UInt64 = 0

    var isShowing: Bool {
        !windows.isEmpty
    }

    func show(controller: StillController) {
        hide(animated: false)
        hideGeneration &+= 1
        activeController = controller

        buildWindows(for: controller, fadeIn: true)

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

    /// Immediately restores cursor and click-through passivity while keeping windows visible for the brief completion state.
    func enterPassThroughCelebrationMode() {
        restoreCursorIfNeeded()
        for window in windows {
            window.ignoresMouseEvents = true
        }
    }

    func hide(animated: Bool = true) {
        if let observer = screenObserver {
            NotificationCenter.default.removeObserver(observer)
            screenObserver = nil
        }

        restoreCursorIfNeeded()
        activeController = nil
        hideGeneration &+= 1

        guard !windows.isEmpty else { return }
        let closingWindows = windows
        windows.removeAll()

        let reduceMotion = NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
        guard animated && !reduceMotion else {
            for window in closingWindows {
                window.orderOut(nil)
                window.close()
            }
            return
        }

        for window in closingWindows {
            window.ignoresMouseEvents = true
        }

        NSAnimationContext.runAnimationGroup { context in
            context.duration = 0.26
            context.timingFunction = CAMediaTimingFunction(name: .easeOut)
            for window in closingWindows {
                window.animator().alphaValue = 0.0
            }
        } completionHandler: {
            Task { @MainActor in
                for window in closingWindows {
                    window.orderOut(nil)
                    window.close()
                }
            }
        }
    }

    private func rebuildWindowsForScreenChange() {
        guard let controller = activeController,
              controller.isCleaning || controller.showingCompletionCelebration else {
            return
        }
        for window in windows {
            window.orderOut(nil)
            window.close()
        }
        windows.removeAll()
        buildWindows(for: controller, fadeIn: false)
    }

    private func buildWindows(for controller: StillController, fadeIn: Bool) {
        let screens = NSScreen.screens
        let primaryScreen = NSScreen.main ?? screens.first
        let reduceMotion = NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
        let shouldAnimateIn = fadeIn && !reduceMotion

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
            window.alphaValue = shouldAnimateIn ? 0.0 : 1.0
            window.ignoresMouseEvents = controller.showingCompletionCelebration ? true : controller.config.lockTrackpad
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

        if shouldAnimateIn {
            NSAnimationContext.runAnimationGroup { context in
                context.duration = 0.24
                context.timingFunction = CAMediaTimingFunction(name: .easeOut)
                for window in windows {
                    window.animator().alphaValue = 1.0
                }
            }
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
