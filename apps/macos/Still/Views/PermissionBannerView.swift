import SwiftUI

struct PermissionBannerView: View {
    let permissionManager: PermissionManager

    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            HStack(alignment: .top, spacing: 8) {
                Image(systemName: "hand.raised.shield.fill")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(StillPalette.warningPillText)
                    .padding(.top, 1)

                VStack(alignment: .leading, spacing: 3) {
                    Text("Accessibility Permission Needed")
                        .font(.system(size: 12.5, weight: .semibold))
                        .foregroundStyle(.white)

                    Text("Grant Still permission in System Settings so it can temporarily freeze keyboard & trackpad events.")
                        .font(.system(size: 11, weight: .regular))
                        .foregroundStyle(Color.white.opacity(0.68))
                        .fixedSize(horizontal: false, vertical: true)
                }
            }

            HStack(spacing: 8) {
                Button {
                    permissionManager.requestAccessAndOpenSettings()
                } label: {
                    Text("Grant Access…")
                        .font(.system(size: 11.5, weight: .semibold))
                        .foregroundStyle(StillPalette.iceBlueCTAText)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 5.5)
                        .background(
                            Capsule()
                                .fill(StillPalette.iceBlueCTA)
                        )
                }
                .buttonStyle(.plain)

                Button {
                    _ = permissionManager.refreshTrustStatus()
                } label: {
                    Text("Re-check")
                        .font(.system(size: 11.5, weight: .medium))
                        .foregroundStyle(Color.white.opacity(0.78))
                        .padding(.horizontal, 10)
                        .padding(.vertical, 5.5)
                        .background(
                            Capsule()
                                .fill(Color.white.opacity(0.08))
                        )
                }
                .buttonStyle(.plain)
            }
        }
        .padding(11)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 11, style: .continuous)
                .fill(StillPalette.warningPillFill)
                .overlay(
                    RoundedRectangle(cornerRadius: 11, style: .continuous)
                        .strokeBorder(StillPalette.warningPillBorder, lineWidth: 1)
                )
        )
    }
}
