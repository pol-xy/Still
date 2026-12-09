import AppKit
import SwiftUI

@MainActor
final class EscapeHUDManager {
    private var panel: NSPanel?

    func showOrUpdate(controller: StillController) {
        if panel == nil {
            createPanel(for: controller)
        }
        positionPanel()
        panel?.orderFrontRegardless()
    }

    func hide() {
        guard let panel else { return }
        panel.orderOut(nil)
        panel.close()
        self.panel = nil
    }

    private func createPanel(for controller: StillController) {
        let hudWidth: CGFloat = 236
        let hudHeight: CGFloat = 54
        let rect = NSRect(x: 0, y: 0, width: hudWidth, height: hudHeight)

        let newPanel = NSPanel(
            contentRect: rect,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        newPanel.isReleasedWhenClosed = false
        newPanel.level = .statusBar
        newPanel.backgroundColor = .clear
        newPanel.isOpaque = false
        newPanel.hasShadow = true
        newPanel.ignoresMouseEvents = true
        newPanel.collectionBehavior = [
            .canJoinAllSpaces,
            .fullScreenAuxiliary,
            .stationary,
            .ignoresCycle
        ]
        newPanel.contentView = NSHostingView(rootView: EscapeHUDView(controller: controller))
        self.panel = newPanel
    }

    private func positionPanel() {
        guard let panel,
              let screen = NSScreen.main ?? NSScreen.screens.first else {
            return
        }
        let frame = screen.visibleFrame
        let size = panel.frame.size
        let originX = frame.midX - (size.width / 2.0)
        let originY = frame.minY + 64.0
        panel.setFrameOrigin(NSPoint(x: originX, y: originY))
    }
}
