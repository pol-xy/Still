import AppKit
import ApplicationServices
import Foundation
import Observation

@MainActor
@Observable
final class PermissionManager {
    private(set) var isTrusted: Bool = false
    private var pollingTimer: Timer?

    @ObservationIgnored
    var onPermissionRevoked: (() -> Void)?

    init(checkImmediately: Bool = true) {
        if checkImmediately {
            isTrusted = AXIsProcessTrusted()
        }
    }

    @discardableResult
    func refreshTrustStatus() -> Bool {
        let wasTrusted = isTrusted
        let currentlyTrusted = AXIsProcessTrusted()
        isTrusted = currentlyTrusted

        if currentlyTrusted {
            stopPolling()
        } else if wasTrusted && !currentlyTrusted {
            onPermissionRevoked?()
        }

        return currentlyTrusted
    }

    /// Prompts macOS to register Still in the Accessibility list and opens System Settings > Accessibility.
    func requestAccessAndOpenSettings() {
        let options = ["AXTrustedCheckOptionPrompt": true] as CFDictionary
        let trusted = AXIsProcessTrustedWithOptions(options)
        isTrusted = trusted

        if !trusted {
            openAccessibilitySettings()
            startPolling()
        }
    }

    func openAccessibilitySettings() {
        guard let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility") else {
            return
        }
        NSWorkspace.shared.open(url)
    }

    func startPolling() {
        guard pollingTimer == nil, !isTrusted else { return }
        let timer = Timer(timeInterval: 1.0, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated {
                _ = self?.refreshTrustStatus()
            }
        }
        RunLoop.main.add(timer, forMode: .common)
        pollingTimer = timer
    }

    func stopPolling() {
        pollingTimer?.invalidate()
        pollingTimer = nil
    }
}
