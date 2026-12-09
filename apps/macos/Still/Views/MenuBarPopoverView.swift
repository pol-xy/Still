import AppKit
import SwiftUI

enum StillPalette {
    static let popoverTint = Color(red: 0.08, green: 0.11, blue: 0.15)
    static let cardSelectedFill = Color(red: 0.24, green: 0.31, blue: 0.39).opacity(0.52)
    static let cardUnselectedFill = Color.white.opacity(0.045)
    static let cardSelectedBorder = Color(red: 0.56, green: 0.78, blue: 0.96).opacity(0.38)
    static let cardUnselectedBorder = Color.white.opacity(0.08)

    static let iceBlueCTA = Color(red: 0.65, green: 0.84, blue: 0.98)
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

struct MenuBarPopoverView: View {
    @Bindable var controller: StillController
    @Environment(\.openSettings) private var openSettings

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            headerSection

            Divider()
                .overlay(Color.white.opacity(0.08))

            if controller.showingInlineInfo {
                InlineInfoView {
                    withAnimation(.spring(response: 0.26, dampingFraction: 0.84)) {
                        controller.showingInlineInfo = false
                    }
                }
                .transition(.opacity.combined(with: .move(edge: .trailing)))
            } else if controller.isCleaning {
                ActiveCleaningView(controller: controller)
                    .transition(.opacity)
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

            Button {
                withAnimation(.spring(response: 0.26, dampingFraction: 0.84)) {
                    controller.showingInlineInfo.toggle()
                }
            } label: {
                Image(systemName: controller.showingInlineInfo ? "xmark.circle.fill" : "info.circle")
                    .font(.system(size: 17, weight: .regular))
                    .foregroundStyle(Color.white.opacity(0.68))
                    .frame(width: 28, height: 28)
                    .contentShape(Circle())
            }
            .buttonStyle(.plain)
            .help(controller.showingInlineInfo ? "Back" : "Cleaning tips & hardware notes")
        }
    }

    private var statusPill: some View {
        let state = currentStatusStyle
        return HStack(spacing: 5) {
            Circle()
                .fill(state.textColor)
                .frame(width: 6, height: 6)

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

            DurationPickerView(config: $controller.config)

            HStack {
                Text("Dim Screen for Cleaning")
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(.white)

                Spacer()

                Toggle("", isOn: $controller.config.dimScreen)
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
                        .fill(StillPalette.iceBlueCTA)
                )
            }
            .buttonStyle(.plain)
            .disabled(!controller.canStartCleaning)
            .opacity(controller.canStartCleaning ? 1.0 : 0.38)
        }
    }

    private var footerSection: some View {
        VStack(spacing: 10) {
            HStack {
                Button {
                    NSApp.activate(ignoringOtherApps: true)
                    openSettings()
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "gearshape")
                            .font(.system(size: 12.5, weight: .medium))
                        Text("Settings...")
                            .font(.system(size: 12.5, weight: .medium))
                    }
                    .foregroundStyle(Color.white.opacity(0.68))
                }
                .buttonStyle(.plain)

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
                    .foregroundStyle(Color.white.opacity(0.68))
                }
                .buttonStyle(.plain)
            }

            Text("Hold Esc for 3 seconds to emergency unlock")
                .font(.system(size: 11, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.42))
                .frame(maxWidth: .infinity, alignment: .center)
        }
    }
}
