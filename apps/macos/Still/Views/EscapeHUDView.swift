import SwiftUI

struct EscapeHUDView: View {
    let controller: StillController

    var body: some View {
        HStack(spacing: 12) {
            ZStack {
                Circle()
                    .stroke(Color.white.opacity(0.14), lineWidth: 3)

                Circle()
                    .trim(from: 0, to: controller.escHoldProgress)
                    .stroke(
                        StillPalette.iceBlueCTA,
                        style: StrokeStyle(lineWidth: 3, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))

                Text("esc")
                    .font(.system(size: 9.5, weight: .bold, design: .rounded))
                    .foregroundStyle(.white)
            }
            .frame(width: 30, height: 30)

            VStack(alignment: .leading, spacing: 5) {
                Text("Hold Esc to Unlock…")
                    .font(.system(size: 12.5, weight: .semibold, design: .rounded))
                    .foregroundStyle(.white)

                GeometryReader { geo in
                    ZStack(alignment: .leading) {
                        Capsule()
                            .fill(Color.white.opacity(0.12))
                        Capsule()
                            .fill(StillPalette.iceBlueCTA)
                            .frame(width: max(6, geo.size.width * controller.escHoldProgress))
                    }
                }
                .frame(height: 5)
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 11)
        .frame(width: 236, height: 54)
        .background(
            Capsule()
                .fill(.ultraThinMaterial)
                .overlay(
                    Capsule()
                        .fill(StillPalette.popoverTint.opacity(0.76))
                )
                .overlay(
                    Capsule()
                        .strokeBorder(StillPalette.cleaningPillBorder, lineWidth: 1)
                )
        )
        .preferredColorScheme(.dark)
    }
}
