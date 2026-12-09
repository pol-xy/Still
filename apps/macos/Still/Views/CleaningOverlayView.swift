import SwiftUI

struct CleaningOverlayView: View {
    let controller: StillController
    let showsCenterControls: Bool

    var body: some View {
        ZStack {
            if controller.config.dimScreen {
                Color.black.opacity(0.93)
                    .ignoresSafeArea()
            } else {
                Color.clear
                    .ignoresSafeArea()
            }

            if showsCenterControls {
                centerTimerContent
                    .padding(controller.config.dimScreen ? 0 : 28)
                    .background {
                        if !controller.config.dimScreen {
                            RoundedRectangle(cornerRadius: 24, style: .continuous)
                                .fill(.ultraThinMaterial)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 24, style: .continuous)
                                        .fill(StillPalette.popoverTint.opacity(0.78))
                                )
                                .overlay(
                                    RoundedRectangle(cornerRadius: 24, style: .continuous)
                                        .strokeBorder(Color.white.opacity(0.14), lineWidth: 1)
                                )
                                .shadow(color: Color.black.opacity(0.45), radius: 32, y: 12)
                        }
                    }
            } else if controller.config.dimScreen {
                VStack {
                    Spacer()
                    Text("Still Cleaning Mode • Hold Esc for 3s to unlock")
                        .font(.system(size: 12, weight: .medium, design: .rounded))
                        .foregroundStyle(Color.white.opacity(0.28))
                        .padding(.bottom, 36)
                }
            }
        }
        .preferredColorScheme(.dark)
    }

    private var centerTimerContent: some View {
        VStack(spacing: 22) {
            ZStack {
                Circle()
                    .stroke(Color.white.opacity(0.08), lineWidth: 5)

                Circle()
                    .trim(from: 0, to: controller.countdownFractionRemaining)
                    .stroke(
                        StillPalette.iceBlueCTA.opacity(0.62),
                        style: StrokeStyle(lineWidth: 5, lineCap: .round)
                    )
                    .rotationEffect(.degrees(-90))
                    .animation(.easeOut(duration: 0.25), value: controller.countdownFractionRemaining)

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
                        .foregroundStyle(Color.white.opacity(0.80))
                }
            }
            .frame(width: 156, height: 156)

            escFeedbackSection

            if !controller.config.lockTrackpad {
                Button {
                    controller.stopCleaning()
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: "lock.open.fill")
                            .font(.system(size: 12, weight: .semibold))
                        Text("Stop Cleaning")
                            .font(.system(size: 13, weight: .semibold))
                    }
                    .foregroundStyle(Color.white.opacity(0.88))
                    .padding(.horizontal, 18)
                    .padding(.vertical, 9)
                    .background(
                        Capsule()
                            .fill(Color.white.opacity(0.11))
                            .overlay(
                                Capsule()
                                    .strokeBorder(Color.white.opacity(0.20), lineWidth: 1)
                            )
                    )
                }
                .buttonStyle(.plain)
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
