import SwiftUI

struct CleaningOverlayView: View {
    let controller: StillController
    let showsCenterControls: Bool

    @State private var stopHovered = false

    private var shouldDimBackdrop: Bool {
        controller.config.dimScreen && controller.isCleaning
    }

    private var blockedOverlayLabel: String {
        let count = controller.blockedInputCount
        if count == 0 {
            return "Input shield active"
        }
        return count == 1 ? "1 input blocked" : "\(count) inputs blocked"
    }

    var body: some View {
        ZStack {
            Color.black
                .opacity(shouldDimBackdrop ? 0.97 : 0.0)
                .ignoresSafeArea()
                .animation(.easeInOut(duration: 0.28), value: shouldDimBackdrop)

            if showsCenterControls {
                if controller.showingCompletionCelebration {
                    CompletionCelebrationView(
                        blockedCount: controller.lastCompletedBlockedCount,
                        compact: false
                    )
                    .padding(.horizontal, 34)
                    .padding(.vertical, 12)
                    .frame(width: 268)
                    .background(floatingGlassCard)
                    .transition(.opacity.combined(with: .scale(scale: 0.94)))
                } else if controller.isCleaning {
                    centerTimerContent
                        .padding(controller.config.dimScreen ? 0 : 28)
                        .background {
                            if !controller.config.dimScreen {
                                floatingGlassCard
                            }
                        }
                        .transition(.opacity)
                }
            } else if shouldDimBackdrop {
                VStack {
                    Spacer()
                    Text("Still Cleaning Mode • Hold Esc for 3s to unlock")
                        .font(.system(size: 12, weight: .medium, design: .rounded))
                        .foregroundStyle(Color.white.opacity(0.26))
                        .padding(.bottom, 36)
                }
            }
        }
        .preferredColorScheme(.dark)
    }

    private var floatingGlassCard: some View {
        RoundedRectangle(cornerRadius: 24, style: .continuous)
            .fill(.ultraThinMaterial)
            .overlay(
                RoundedRectangle(cornerRadius: 24, style: .continuous)
                    .fill(StillPalette.popoverTint.opacity(0.82))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 24, style: .continuous)
                    .strokeBorder(Color.white.opacity(0.14), lineWidth: 1)
            )
            .shadow(color: Color.black.opacity(0.45), radius: 32, y: 12)
    }

    private var centerTimerContent: some View {
        VStack(spacing: 18) {
            ZStack {
                ShieldPulseRingView(
                    pulseToken: controller.shieldPulseToken,
                    diameter: 156
                )

                Circle()
                    .stroke(Color.white.opacity(0.08), lineWidth: 5)

                Circle()
                    .trim(from: 0, to: controller.countdownFractionRemaining)
                    .stroke(
                        StillPalette.iceBlueCTA.opacity(0.68),
                        style: StrokeStyle(lineWidth: 5, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))
                    .animation(.linear(duration: 0.06), value: controller.countdownFractionRemaining)

                VStack(spacing: 4) {
                    Image("MenuBarIcon")
                        .renderingMode(.template)
                        .resizable()
                        .scaledToFit()
                        .frame(width: 18, height: 18)
                        .foregroundStyle(Color.white.opacity(0.50))

                    Text(controller.ringCountdownLabel)
                        .font(.system(size: 34, weight: .semibold, design: .rounded))
                        .monospacedDigit()
                        .contentTransition(.numericText())
                        .foregroundStyle(Color.white.opacity(0.82))
                }
            }
            .frame(width: 156, height: 156)

            HStack(spacing: 5.5) {
                Image(systemName: "shield.lefthalf.filled")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(
                        controller.blockedInputCount > 0
                            ? StillPalette.iceBlueCTA.opacity(0.82)
                            : Color.white.opacity(0.36)
                    )

                Text(blockedOverlayLabel)
                    .font(.system(size: 12, weight: .medium, design: .rounded))
                    .monospacedDigit()
                    .foregroundStyle(
                        controller.blockedInputCount > 0
                            ? Color.white.opacity(0.68)
                            : Color.white.opacity(0.36)
                    )
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 5)
            .background(
                Capsule()
                    .fill(Color.white.opacity(0.045))
                    .overlay(
                        Capsule()
                            .strokeBorder(
                                controller.blockedInputCount > 0
                                    ? StillPalette.iceBlueCTA.opacity(0.22)
                                    : Color.white.opacity(0.07),
                                lineWidth: 1
                            )
                    )
            )

            escFeedbackSection

            if !controller.config.lockTrackpad {
                Button {
                    controller.stopCleaning(playManualFeedback: true)
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: "lock.open.fill")
                            .font(.system(size: 12, weight: .semibold))
                        Text("Stop Cleaning")
                            .font(.system(size: 13, weight: .semibold))
                    }
                    .foregroundStyle(Color.white.opacity(stopHovered ? 0.98 : 0.88))
                    .padding(.horizontal, 18)
                    .padding(.vertical, 9)
                    .background(
                        Capsule()
                            .fill(Color.white.opacity(stopHovered ? 0.16 : 0.11))
                            .overlay(
                                Capsule()
                                    .strokeBorder(Color.white.opacity(stopHovered ? 0.30 : 0.20), lineWidth: 1)
                            )
                    )
                }
                .buttonStyle(StillPressButtonStyle(pressedScale: 0.96))
                .onHover { stopHovered = $0 }
            }
        }
    }

    private var escFeedbackSection: some View {
        VStack(spacing: 8) {
            Text(controller.isHoldingEsc ? "Keep holding Esc to unlock…" : "Hold Esc for 3s to unlock")
                .font(.system(size: 13, weight: .medium, design: .rounded))
                .foregroundStyle(
                    controller.isHoldingEsc
                        ? StillPalette.iceBlueCTA
                        : Color.white.opacity(0.42)
                )

            ZStack(alignment: .leading) {
                Capsule()
                    .fill(Color.white.opacity(controller.isHoldingEsc ? 0.14 : 0.05))
                    .frame(width: 168, height: 5)

                if controller.isHoldingEsc {
                    Capsule()
                        .fill(StillPalette.iceBlueCTA)
                        .frame(width: max(8, 168 * controller.escHoldProgress), height: 5)
                }
            }
        }
    }
}
