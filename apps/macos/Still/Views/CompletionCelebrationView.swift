import SwiftUI

struct CompletionCelebrationView: View {
    let blockedCount: Int
    var compact: Bool = false

    @State private var appeared: Bool = false

    private var blockedSummaryText: String {
        if blockedCount == 0 {
            return "Input unlocked & ready"
        }
        return blockedCount == 1
            ? "1 stray input blocked"
            : "\(blockedCount) stray inputs blocked"
    }

    var body: some View {
        VStack(spacing: compact ? 12 : 16) {
            ZStack {
                Circle()
                    .fill(StillPalette.readyPillFill.opacity(appeared ? 0.55 : 0.0))
                    .frame(width: compact ? 86 : 108, height: compact ? 86 : 108)
                    .scaleEffect(appeared ? 1.18 : 0.75)

                Circle()
                    .strokeBorder(StillPalette.readyPillBorder.opacity(0.85), lineWidth: compact ? 2.5 : 3)
                    .background(
                        Circle().fill(StillPalette.readyPillFill)
                    )
                    .frame(width: compact ? 68 : 84, height: compact ? 68 : 84)
                    .scaleEffect(appeared ? 1.0 : 0.65)

                Image(systemName: "checkmark")
                    .font(.system(size: compact ? 27 : 34, weight: .bold, design: .rounded))
                    .foregroundStyle(StillPalette.readyPillText)
                    .scaleEffect(appeared ? 1.0 : 0.4)
                    .opacity(appeared ? 1.0 : 0.0)
            }
            .padding(.top, compact ? 6 : 4)

            VStack(spacing: 5) {
                HStack(spacing: 5) {
                    Text("All Clean")
                        .font(.system(size: compact ? 18 : 22, weight: .bold, design: .rounded))
                        .foregroundStyle(.white)

                    Image(systemName: "sparkles")
                        .font(.system(size: compact ? 14 : 16, weight: .semibold))
                        .foregroundStyle(StillPalette.readyPillText)
                }

                HStack(spacing: 5) {
                    Image(systemName: "shield.checkered")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(StillPalette.readyPillText)

                    Text(blockedSummaryText)
                        .font(.system(size: 12, weight: .medium, design: .rounded))
                        .foregroundStyle(Color.white.opacity(0.76))
                }
                .padding(.horizontal, 11)
                .padding(.vertical, 5)
                .background(
                    Capsule()
                        .fill(Color.white.opacity(0.06))
                        .overlay(
                            Capsule()
                                .strokeBorder(StillPalette.readyPillBorder.opacity(0.55), lineWidth: 1)
                        )
                )
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, compact ? 14 : 20)
        .onAppear {
            withAnimation(.spring(response: 0.36, dampingFraction: 0.72)) {
                appeared = true
            }
        }
    }
}
