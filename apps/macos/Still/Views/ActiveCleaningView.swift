import SwiftUI

struct ActiveCleaningView: View {
    let controller: StillController
    @State private var stopHovered = false

    private var blockedLabel: String {
        let count = controller.blockedInputCount
        if count == 0 {
            return "Shield active • wipe freely"
        }
        return count == 1 ? "1 stray input blocked" : "\(count) stray inputs blocked"
    }

    var body: some View {
        VStack(spacing: 14) {
            ZStack {
                ShieldPulseRingView(
                    pulseToken: controller.shieldPulseToken,
                    diameter: 112
                )

                Circle()
                    .stroke(Color.white.opacity(0.09), lineWidth: 7)

                Circle()
                    .trim(from: 0, to: controller.countdownFractionRemaining)
                    .stroke(
                        StillPalette.iceBlueCTA,
                        style: StrokeStyle(lineWidth: 7, lineCap: .round)
                    )
                    .shadow(color: StillPalette.iceBlueCTA.opacity(0.30), radius: 6)
                    .rotationEffect(.degrees(-90))
                    .animation(.linear(duration: 0.06), value: controller.countdownFractionRemaining)

                VStack(spacing: 2) {
                    Text(controller.ringCountdownLabel)
                        .font(.system(size: 26, weight: .bold, design: .rounded))
                        .monospacedDigit()
                        .contentTransition(.numericText())
                        .foregroundStyle(.white)

                    Text("Remaining")
                        .font(.system(size: 10.5, weight: .medium))
                        .foregroundStyle(Color.white.opacity(0.50))
                }
            }
            .frame(width: 112, height: 112)
            .padding(.top, 4)

            HStack(spacing: 5) {
                Image(systemName: "shield.lefthalf.filled")
                    .font(.system(size: 10.5, weight: .semibold))
                    .foregroundStyle(StillPalette.iceBlueCTA)

                Text(blockedLabel)
                    .font(.system(size: 11, weight: .medium, design: .rounded))
                    .monospacedDigit()
                    .foregroundStyle(Color.white.opacity(0.75))
            }
            .padding(.horizontal, 10)
            .padding(.vertical, 4)
            .background(
                Capsule()
                    .fill(Color.white.opacity(0.05))
                    .overlay(
                        Capsule()
                            .strokeBorder(Color.white.opacity(0.09), lineWidth: 1)
                    )
            )

            HStack(spacing: 8) {
                deviceStatusPill(
                    icon: "keyboard",
                    title: controller.config.lockKeyboard ? "Keyboard Locked" : "Keyboard Active",
                    locked: controller.config.lockKeyboard
                )

                deviceStatusPill(
                    icon: "hand.point.up.left.fill",
                    title: controller.config.lockTrackpad ? "Trackpad Locked" : "Trackpad Active",
                    locked: controller.config.lockTrackpad
                )
            }

            if controller.isHoldingEsc {
                VStack(spacing: 5) {
                    Text("Keep holding Esc to unlock…")
                        .font(.system(size: 11, weight: .medium))
                        .foregroundStyle(StillPalette.iceBlueCTA)

                    GeometryReader { geo in
                        ZStack(alignment: .leading) {
                            Capsule()
                                .fill(Color.white.opacity(0.10))
                            Capsule()
                                .fill(StillPalette.iceBlueCTA)
                                .frame(width: max(6, geo.size.width * controller.escHoldProgress))
                        }
                    }
                    .frame(height: 5)
                }
                .padding(.horizontal, 6)
            }

            Button {
                controller.stopCleaning(playManualFeedback: true)
            } label: {
                HStack(spacing: 7) {
                    Image(systemName: "lock.open.fill")
                        .font(.system(size: 13, weight: .semibold))
                    Text("Stop Cleaning")
                        .font(.system(size: 14, weight: .semibold))
                }
                .foregroundStyle(StillPalette.iceBlueCTAText)
                .frame(maxWidth: .infinity)
                .frame(height: 40)
                .background(
                    RoundedRectangle(cornerRadius: 11, style: .continuous)
                        .fill(stopHovered ? StillPalette.iceBlueCTAHover : StillPalette.iceBlueCTA)
                        .shadow(
                            color: StillPalette.iceBlueCTA.opacity(stopHovered ? 0.34 : 0.16),
                            radius: stopHovered ? 12 : 6,
                            y: 2
                        )
                )
            }
            .buttonStyle(StillPressButtonStyle(pressedScale: 0.97))
            .onHover { stopHovered = $0 }
        }
    }

    private func deviceStatusPill(icon: String, title: String, locked: Bool) -> some View {
        HStack(spacing: 5) {
            Image(systemName: icon)
                .font(.system(size: 10.5, weight: .semibold))
            Text(title)
                .font(.system(size: 10.5, weight: .semibold))
                .lineLimit(1)
        }
        .foregroundStyle(locked ? StillPalette.cleaningPillText : Color.white.opacity(0.55))
        .padding(.horizontal, 9)
        .padding(.vertical, 5)
        .background(
            Capsule()
                .fill(locked ? StillPalette.cleaningPillFill : Color.white.opacity(0.06))
                .overlay(
                    Capsule()
                        .strokeBorder(
                            locked ? StillPalette.cleaningPillBorder : Color.white.opacity(0.08),
                            lineWidth: 1
                        )
                )
        )
    }
}
