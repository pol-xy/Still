import Foundation
import SwiftUI

struct InlineInfoView: View {
    let onBack: () -> Void

    private var versionLabel: String {
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0.0"
        let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "1"
        return "Still v\(version) (\(build))"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 11) {
            Button(action: onBack) {
                HStack(spacing: 4) {
                    Image(systemName: "chevron.left")
                        .font(.system(size: 11, weight: .semibold))
                    Text("Back")
                        .font(.system(size: 12, weight: .semibold))
                }
                .foregroundStyle(StillPalette.iceBlueCTA)
            }
            .buttonStyle(.plain)

            infoTile(
                icon: "sparkles",
                title: "Safe Cleaning Tips",
                detail: "Use a dry or lightly dampened microfiber cloth. Never spray liquid directly on your MacBook—power down completely for deep wet cleaning."
            )

            infoTile(
                icon: "escape",
                title: "Emergency Unlock",
                detail: "Hold Esc continuously for 3 seconds to unlock immediately in every mode, including Trackpad-Only."
            )

            infoTile(
                icon: "touchid",
                title: "Touch ID & Power Key",
                detail: "macOS security prevents apps from blocking the hardware Touch ID / Power button. Wipe gently around the top-right corner."
            )

            Text(versionLabel)
                .font(.system(size: 10.5, weight: .medium))
                .foregroundStyle(Color.white.opacity(0.38))
                .frame(maxWidth: .infinity, alignment: .center)
                .padding(.top, 2)
        }
    }

    private func infoTile(icon: String, title: String, detail: String) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: icon)
                .font(.system(size: 13.5, weight: .semibold))
                .foregroundStyle(StillPalette.iceBlueCTA)
                .frame(width: 22, height: 22)

            VStack(alignment: .leading, spacing: 2.5) {
                Text(title)
                    .font(.system(size: 12.5, weight: .semibold))
                    .foregroundStyle(.white)

                Text(detail)
                    .font(.system(size: 11, weight: .regular))
                    .foregroundStyle(Color.white.opacity(0.64))
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .padding(10)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .fill(Color.white.opacity(0.045))
                .overlay(
                    RoundedRectangle(cornerRadius: 10, style: .continuous)
                        .strokeBorder(Color.white.opacity(0.08), lineWidth: 1)
                )
        )
    }
}
