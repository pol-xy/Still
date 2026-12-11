import AppKit
import SwiftUI

enum StillPalette {
    static let popoverTint = Color(red: 0.08, green: 0.11, blue: 0.15)
    static let cardSelectedFill = Color(red: 0.24, green: 0.31, blue: 0.39).opacity(0.52)
    static let cardSelectedHoverFill = Color(red: 0.28, green: 0.36, blue: 0.45).opacity(0.60)
    static let cardUnselectedFill = Color.white.opacity(0.045)
    static let cardUnselectedHoverFill = Color.white.opacity(0.075)
    static let cardSelectedBorder = Color(red: 0.56, green: 0.78, blue: 0.96).opacity(0.38)
    static let cardSelectedHoverBorder = Color(red: 0.65, green: 0.84, blue: 0.98).opacity(0.58)
    static let cardUnselectedBorder = Color.white.opacity(0.08)
    static let cardUnselectedHoverBorder = Color.white.opacity(0.18)

    static let iceBlueCTA = Color(red: 0.65, green: 0.84, blue: 0.98)
    static let iceBlueCTAHover = Color(red: 0.73, green: 0.88, blue: 1.0)
    static let iceBlueCTAText = Color(red: 0.06, green: 0.13, blue: 0.21)
    static let segmentActive = Color(red: 0.46, green: 0.67, blue: 0.86)
    static let switchAccent = Color(red: 0.35, green: 0.67, blue: 0.93)

    static let readyPillFill = Color(red: 0.11, green: 0.42, blue: 0.25).opacity(0.36)
    static let readyPillBorder = Color(red: 0.24, green: 0.78, blue: 0.46).opacity(0.35)
    static let readyPillText = Color(red: 0.35, green: 0.88, blue: 0.55)

    static let cleaningPillFill = Color(red: 0.24, green: 0.54, blue: 0.82).opacity(0.30)
    static let cleaningPillBorder = Color(red: 0.52, green: 0.79, blue: 0.98).opacity(0.45)
    static let cleaningPillText = Color(red: 0.64, green: 0.86, blue: 1.0)

    static let warningPillFill = Color(red: 0.62, green: 0.42, blue: 0.10).opacity(0.30)
    static let warningPillBorder = Color(red: 0.95, green: 0.70, blue: 0.25).opacity(0.42)
    static let warningPillText = Color(red: 0.98, green: 0.78, blue: 0.36)
}

struct StillPressButtonStyle: ButtonStyle {
    var pressedScale: CGFloat = 0.97

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? pressedScale : 1.0)
            .animation(.spring(response: 0.20, dampingFraction: 0.76), value: configuration.isPressed)
    }
}

struct ShieldPulseRingView: View {
    let pulseToken: Int
    let diameter: CGFloat

    @State private var ringScale: CGFloat = 0.94
    @State private var ringOpacity: Double = 0.0

    var body: some View {
        Circle()
            .strokeBorder(StillPalette.iceBlueCTA, lineWidth: 2)
            .frame(width: diameter, height: diameter)
            .scaleEffect(ringScale)
            .opacity(ringOpacity)
            .allowsHitTesting(false)
            .onChange(of: pulseToken) { _, newValue in
                guard newValue > 0 else { return }
                ringScale = 0.96
                ringOpacity = 0.62
                withAnimation(.easeOut(duration: 0.44)) {
                    ringScale = 1.20
                    ringOpacity = 0.0
                }
            }
    }
}

struct MenuBarPopoverView: View {
    @Bindable var controller: StillController
    @Environment(\.openSettings) private var openSettings

    @State private var soundButtonHovered = false
    @State private var infoButtonHovered = false
    @State private var startHovered = false
    @State private var settingsHovered = false
    @State private var quitHovered = false
    @State private var dotBreathing = false

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            headerSection

            Divider()
                .overlay(Color.white.opacity(0.08))

            if controller.showingInlineInfo {
                InlineInfoView {
                    controller.playUITick()
                    withAnimation(.spring(response: 0.26, dampingFraction: 0.84)) {
                        controller.showingInlineInfo = false
                    }
                }
                .transition(.opacity.combined(with: .move(edge: .trailing)))
            } else if controller.isCleaning {
                ActiveCleaningView(controller: controller)
                    .transition(.opacity.combined(with: .scale(scale: 0.97)))
            } else if controller.showingCompletionCelebration {
                CompletionCelebrationView(
                    blockedCount: controller.lastCompletedBlockedCount,
                    compact: true
                )
                .transition(.opacity.combined(with: .scale(scale: 0.95)))
            } else {
                readySetupBody
                    .transition(.opacity)
            }

            Divider()
                .overlay(Color.white.opacity(0.08))

            footerSection
        }
        .padding(.horizontal, 18)
        .padding(.vertical, 16)
        .frame(width: 312)
        .background(
            ZStack {
                Rectangle()
                    .fill(.ultraThinMaterial)
                StillPalette.popoverTint.opacity(0.80)
            }
        )
        .preferredColorScheme(.dark)
        .onAppear {
            controller.handlePopoverAppear()
        }
        .onDisappear {
            controller.handlePopoverDisappear()
        }
    }

    private var headerSection: some View {
        HStack(alignment: .center) {
            VStack(alignment: .leading, spacing: 6) {
                Text("Still")
                    .font(.system(size: 20, weight: .bold, design: .rounded))
                    .foregroundStyle(.white)

                statusPill
            }

            Spacer()

            HStack(spacing: 4) {
                Button {
                    controller.toggleSound()
                } label: {
                    Image(systemName: controller.soundEnabled ? "speaker.wave.2.fill" : "speaker.slash.fill")
                        .font(.system(size: 13.5, weight: .medium))
                        .foregroundStyle(
                            controller.soundEnabled
                                ? Color.white.opacity(soundButtonHovered ? 0.92 : 0.68)
                                : Color.white.opacity(soundButtonHovered ? 0.65 : 0.38)
                        )
                        .frame(width: 28, height: 28)
                        .background(
                            Circle()
                                .fill(Color.white.opacity(soundButtonHovered ? 0.09 : 0.0))
                        )
                        .contentShape(Circle())
                }
                .buttonStyle(StillPressButtonStyle(pressedScale: 0.90))
                .onHover { soundButtonHovered = $0 }
                .help(controller.soundEnabled ? "Mute sound effects" : "Enable sound effects")
                .accessibilityLabel(controller.soundEnabled ? "Mute sound effects" : "Enable sound effects")

                Button {
                    controller.playUITick()
                    withAnimation(.spring(response: 0.26, dampingFraction: 0.84)) {
                        controller.showingInlineInfo.toggle()
                    }
                } label: {
                    Image(systemName: controller.showingInlineInfo ? "xmark.circle.fill" : "info.circle")
                        .font(.system(size: 16.5, weight: .regular))
                        .foregroundStyle(Color.white.opacity(infoButtonHovered ? 0.95 : 0.68))
                        .frame(width: 28, height: 28)
                        .background(
                            Circle()
                                .fill(Color.white.opacity(infoButtonHovered ? 0.09 : 0.0))
                        )
                        .contentShape(Circle())
                }
                .buttonStyle(StillPressButtonStyle(pressedScale: 0.90))
                .onHover { infoButtonHovered = $0 }
                .help(controller.showingInlineInfo ? "Back" : "Cleaning tips & hardware notes")
            }
        }
    }

    private var statusPill: some View {
        let state = currentStatusStyle
        return HStack(spacing: 5) {
            Circle()
                .fill(state.textColor)
                .frame(width: 6, height: 6)
                .scaleEffect(controller.isCleaning && dotBreathing ? 1.28 : 1.0)
                .opacity(controller.isCleaning && dotBreathing ? 0.55 : 1.0)
                .animation(
                    controller.isCleaning
                        ? .easeInOut(duration: 0.9).repeatForever(autoreverses: true)
                        : .default,
                    value: dotBreathing
                )
                .onChange(of: controller.isCleaning, initial: true) { _, cleaning in
                    dotBreathing = cleaning
                }

            Text(state.label)
                .font(.system(size: 11.5, weight: .semibold, design: .rounded))
                .foregroundStyle(state.textColor)
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 3.5)
        .background(
            Capsule()
                .fill(state.fillColor)
                .overlay(
                    Capsule()
                        .strokeBorder(state.borderColor, lineWidth: 1)
                )
        )
    }

    private var currentStatusStyle: (label: String, fillColor: Color, borderColor: Color, textColor: Color) {
        if controller.isCleaning {
            return ("Cleaning", StillPalette.cleaningPillFill, StillPalette.cleaningPillBorder, StillPalette.cleaningPillText)
        }
        if controller.showingCompletionCelebration {
            return ("All Clean", StillPalette.readyPillFill, StillPalette.readyPillBorder, StillPalette.readyPillText)
        }
        if !controller.permissionManager.isTrusted {
            return ("Setup Needed", StillPalette.warningPillFill, StillPalette.warningPillBorder, StillPalette.warningPillText)
        }
        return ("Ready", StillPalette.readyPillFill, StillPalette.readyPillBorder, StillPalette.readyPillText)
    }

    private var readySetupBody: some View {
        VStack(alignment: .leading, spacing: 14) {
            if !controller.permissionManager.isTrusted {
                PermissionBannerView(permissionManager: controller.permissionManager)
            }

            HStack(spacing: 10) {
                BentoDeviceCard(
                    title: "Keyboard",
                    subtitle: "Keys & shortcuts",
                    kind: .keyboard,
                    isSelected: controller.config.lockKeyboard
                ) {
                    withAnimation(.spring(response: 0.22, dampingFraction: 0.82)) {
                        controller.toggleKeyboard()
                    }
                }

                BentoDeviceCard(
                    title: "Trackpad",
                    subtitle: "Gestures & clicks",
                    kind: .trackpad,
                    isSelected: controller.config.lockTrackpad
                ) {
                    withAnimation(.spring(response: 0.22, dampingFraction: 0.82)) {
                        controller.toggleTrackpad()
                    }
                }
            }

            DurationPickerView(
                config: $controller.config,
                onFeedbackTick: { controller.playUITick() }
            )

            HStack {
                Text("Dim Screen for Cleaning")
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(.white)

                Spacer()

                Toggle("", isOn: Binding(
                    get: { controller.config.dimScreen },
                    set: { newValue in
                        controller.config.dimScreen = newValue
                        controller.playUITick()
                    }
                ))
                .labelsHidden()
                .toggleStyle(.switch)
                .tint(StillPalette.switchAccent)
            }
            .padding(.vertical, 2)

            if let errorMessage = controller.lastErrorMessage {
                Text(errorMessage)
                    .font(.system(size: 11.5, weight: .medium))
                    .foregroundStyle(StillPalette.warningPillText)
                    .fixedSize(horizontal: false, vertical: true)
            }

            Button {
                controller.startCleaning()
            } label: {
                HStack(spacing: 7) {
                    Image(systemName: "lock.fill")
                        .font(.system(size: 13, weight: .semibold))
                    Text("Start Cleaning")
                        .font(.system(size: 14, weight: .semibold))
                }
                .foregroundStyle(StillPalette.iceBlueCTAText)
                .frame(maxWidth: .infinity)
                .frame(height: 40)
                .background(
                    RoundedRectangle(cornerRadius: 11, style: .continuous)
                        .fill(startHovered && controller.canStartCleaning ? StillPalette.iceBlueCTAHover : StillPalette.iceBlueCTA)
                        .shadow(
                            color: StillPalette.iceBlueCTA.opacity(startHovered && controller.canStartCleaning ? 0.34 : 0.16),
                            radius: startHovered ? 12 : 6,
                            y: 2
                        )
                )
            }
            .buttonStyle(StillPressButtonStyle(pressedScale: 0.97))
            .onHover { startHovered = $0 }
            .disabled(!controller.canStartCleaning)
            .opacity(controller.canStartCleaning ? 1.0 : 0.38)
        }
    }

    private var footerSection: some View {
        VStack(spacing: 10) {
            HStack {
                Button {
                    controller.playUITick()
                    NSApp.activate(ignoringOtherApps: true)
                    openSettings()
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "gearshape")
                            .font(.system(size: 12.5, weight: .medium))
                        Text("Settings...")
                            .font(.system(size: 12.5, weight: .medium))
                    }
                    .foregroundStyle(Color.white.opacity(settingsHovered ? 0.95 : 0.68))
                }
                .buttonStyle(StillPressButtonStyle(pressedScale: 0.95))
                .onHover { settingsHovered = $0 }

                Spacer()

                Button {
                    controller.quitApp()
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "power")
                            .font(.system(size: 12.5, weight: .medium))
                        Text("Quit Still")
                            .font(.system(size: 12.5, weight: .medium))
                    }
                    .foregroundStyle(Color.white.opacity(quitHovered ? 0.95 : 0.68))
                }
                .buttonStyle(StillPressButtonStyle(pressedScale: 0.95))
                .onHover { quitHovered = $0 }
            }

            Text(
                controller.globalShortcutEnabled
                    ? "Hold Esc 3s to unlock • \(GlobalShortcutManager.displayShortcut) quick lock"
                    : "Hold Esc for 3 seconds to emergency unlock"
            )
            .font(.system(size: 11, weight: .regular))
            .foregroundStyle(Color.white.opacity(0.42))
            .frame(maxWidth: .infinity, alignment: .center)
        }
    }
}
