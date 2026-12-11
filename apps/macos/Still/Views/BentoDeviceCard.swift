import SwiftUI

struct BentoDeviceCard: View {
    enum DeviceKind {
        case keyboard
        case trackpad
    }

    let title: String
    let subtitle: String
    let kind: DeviceKind
    let isSelected: Bool
    let action: () -> Void

    @State private var isHovered: Bool = false

    private var fillColor: Color {
        if isSelected {
            return isHovered ? StillPalette.cardSelectedHoverFill : StillPalette.cardSelectedFill
        }
        return isHovered ? StillPalette.cardUnselectedHoverFill : StillPalette.cardUnselectedFill
    }

    private var borderColor: Color {
        if isSelected {
            return isHovered ? StillPalette.cardSelectedHoverBorder : StillPalette.cardSelectedBorder
        }
        return isHovered ? StillPalette.cardUnselectedHoverBorder : StillPalette.cardUnselectedBorder
    }

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 10) {
                deviceGlyph
                    .frame(height: 26, alignment: .leading)

                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(isSelected ? .white : Color.white.opacity(isHovered ? 0.88 : 0.75))

                    Text(subtitle)
                        .font(.system(size: 11.5, weight: .regular))
                        .foregroundStyle(Color.white.opacity(0.52))
                        .lineLimit(1)
                }

                selectionBadge
            }
            .padding(13)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(
                RoundedRectangle(cornerRadius: 13, style: .continuous)
                    .fill(fillColor)
                    .overlay(
                        RoundedRectangle(cornerRadius: 13, style: .continuous)
                            .strokeBorder(borderColor, lineWidth: 1)
                    )
            )
            .contentShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
        }
        .buttonStyle(StillPressButtonStyle(pressedScale: 0.97))
        .onHover { hovering in
            withAnimation(.easeOut(duration: 0.16)) {
                isHovered = hovering
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(title), \(subtitle)")
        .accessibilityValue(isSelected ? "Selected" : "Off")
        .accessibilityAddTraits(.isButton)
    }

    @ViewBuilder
    private var deviceGlyph: some View {
        switch kind {
        case .keyboard:
            Image(systemName: "keyboard")
                .font(.system(size: 21, weight: .regular))
                .foregroundStyle(isSelected ? .white : Color.white.opacity(isHovered ? 0.75 : 0.55))

        case .trackpad:
            ZStack(alignment: .bottomTrailing) {
                RoundedRectangle(cornerRadius: 4, style: .continuous)
                    .strokeBorder(
                        isSelected ? Color.white : Color.white.opacity(isHovered ? 0.75 : 0.55),
                        lineWidth: 1.7
                    )
                    .frame(width: 22, height: 17)
                    .padding(.trailing, 4)
                    .padding(.bottom, 4)

                Image(systemName: "hand.point.up.left.fill")
                    .font(.system(size: 13.5, weight: .medium))
                    .foregroundStyle(isSelected ? .white : Color.white.opacity(isHovered ? 0.75 : 0.55))
            }
        }
    }

    private var selectionBadge: some View {
        Text(isSelected ? "Selected" : "Off")
            .font(.system(size: 10.5, weight: .semibold))
            .foregroundStyle(
                isSelected
                    ? Color(red: 0.72, green: 0.88, blue: 1.0)
                    : Color.white.opacity(0.42)
            )
            .padding(.horizontal, 9)
            .padding(.vertical, 3)
            .background(
                Capsule()
                    .fill(
                        isSelected
                            ? Color(red: 0.34, green: 0.58, blue: 0.80).opacity(0.32)
                            : Color.white.opacity(0.06)
                    )
                    .overlay(
                        Capsule()
                            .strokeBorder(
                                isSelected
                                    ? Color(red: 0.56, green: 0.80, blue: 0.98).opacity(0.42)
                                    : Color.white.opacity(0.08),
                                lineWidth: 1
                            )
                    )
            )
    }
}
