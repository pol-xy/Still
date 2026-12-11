import SwiftUI

struct DurationPickerView: View {
    @Binding var config: LockConfig
    var onFeedbackTick: (() -> Void)? = nil
    @Namespace private var pillNamespace
    @State private var hoveredPreset: DurationPreset?

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("LOCK DURATION")
                    .font(.system(size: 10.5, weight: .semibold))
                    .tracking(0.8)
                    .foregroundStyle(Color.white.opacity(0.48))

                Spacer()

                if config.selectedPreset == .custom {
                    Text(config.isCustomDurationValid ? "5s – 15m" : "Enter 5s – 15m")
                        .font(.system(size: 10.5, weight: .medium))
                        .foregroundStyle(
                            config.isCustomDurationValid
                                ? Color.white.opacity(0.42)
                                : StillPalette.warningPillText
                        )
                }
            }

            HStack(spacing: 3) {
                ForEach(DurationPreset.allCases) { preset in
                    let isSelected = (config.selectedPreset == preset)
                    let isHovered = (hoveredPreset == preset)
                    Button {
                        let changed = (config.selectedPreset != preset)
                        withAnimation(.spring(response: 0.25, dampingFraction: 0.84)) {
                            config.selectedPreset = preset
                            if preset == .custom && !config.isCustomDurationValid {
                                config.clampCustomInput()
                            }
                        }
                        if changed {
                            onFeedbackTick?()
                        }
                    } label: {
                        Text(preset.title)
                            .font(.system(size: 12, weight: isSelected ? .semibold : .medium))
                            .foregroundStyle(
                                isSelected
                                    ? .white
                                    : Color.white.opacity(isHovered ? 0.92 : 0.68)
                            )
                            .frame(maxWidth: .infinity)
                            .frame(height: 28)
                            .background {
                                if isSelected {
                                    Capsule()
                                        .fill(StillPalette.segmentActive)
                                        .shadow(color: StillPalette.segmentActive.opacity(0.35), radius: 6, y: 1)
                                        .matchedGeometryEffect(id: "durationPill", in: pillNamespace)
                                } else if isHovered {
                                    Capsule()
                                        .fill(Color.white.opacity(0.05))
                                }
                            }
                            .contentShape(Capsule())
                    }
                    .buttonStyle(.plain)
                    .onHover { hovering in
                        hoveredPreset = hovering ? preset : (hoveredPreset == preset ? nil : hoveredPreset)
                    }
                }
            }
            .padding(3)
            .background(
                Capsule()
                    .fill(Color.white.opacity(0.06))
                    .overlay(
                        Capsule()
                            .strokeBorder(Color.white.opacity(0.08), lineWidth: 1)
                    )
            )

            if config.selectedPreset == .custom {
                customDurationRow
                    .transition(.opacity.combined(with: .move(edge: .top)))
            }
        }
    }

    private var customDurationRow: some View {
        HStack(spacing: 8) {
            HStack(spacing: 4) {
                HoldStepperButton(
                    systemImage: "minus",
                    accessibilityLabel: "Decrease duration"
                ) { heldSeconds in
                    let step = (config.customUnit == .seconds && heldSeconds > 1.1) ? -5 : -1
                    stepCustomValue(by: step)
                }

                TextField(
                    "Duration",
                    value: $config.customValue,
                    format: .number
                )
                .textFieldStyle(.plain)
                .font(.system(size: 13, weight: .semibold, design: .rounded))
                .monospacedDigit()
                .multilineTextAlignment(.center)
                .foregroundStyle(.white)
                .frame(width: 52, height: 26)
                .background(
                    RoundedRectangle(cornerRadius: 6, style: .continuous)
                        .fill(Color.white.opacity(0.08))
                        .overlay(
                            RoundedRectangle(cornerRadius: 6, style: .continuous)
                                .strokeBorder(
                                    config.isCustomDurationValid
                                        ? Color.white.opacity(0.14)
                                        : StillPalette.warningPillBorder,
                                    lineWidth: 1
                                )
                        )
                )
                .onSubmit {
                    config.clampCustomInput()
                }

                HoldStepperButton(
                    systemImage: "plus",
                    accessibilityLabel: "Increase duration"
                ) { heldSeconds in
                    let step = (config.customUnit == .seconds && heldSeconds > 1.1) ? 5 : 1
                    stepCustomValue(by: step)
                }
            }

            Spacer()

            HStack(spacing: 2) {
                ForEach(CustomUnit.allCases) { unit in
                    let active = (config.customUnit == unit)
                    Button {
                        let changed = (config.customUnit != unit)
                        withAnimation(.easeInOut(duration: 0.16)) {
                            convertCustomUnit(to: unit)
                        }
                        if changed {
                            onFeedbackTick?()
                        }
                    } label: {
                        Text(unit.rawValue)
                            .font(.system(size: 11.5, weight: active ? .semibold : .medium))
                            .foregroundStyle(active ? .white : Color.white.opacity(0.62))
                            .padding(.horizontal, 11)
                            .frame(height: 24)
                            .background(
                                Capsule()
                                    .fill(active ? StillPalette.segmentActive.opacity(0.85) : Color.clear)
                            )
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(2)
            .background(
                Capsule()
                    .fill(Color.white.opacity(0.06))
                    .overlay(
                        Capsule()
                            .strokeBorder(Color.white.opacity(0.08), lineWidth: 1)
                    )
            )
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 8)
        .background(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .fill(Color.white.opacity(0.04))
                .overlay(
                    RoundedRectangle(cornerRadius: 10, style: .continuous)
                        .strokeBorder(Color.white.opacity(0.08), lineWidth: 1)
                )
        )
    }

    private func stepCustomValue(by delta: Int) {
        switch config.customUnit {
        case .seconds:
            let next = config.customValue + delta
            config.customValue = min(LockConfig.maxDurationSeconds, max(LockConfig.minDurationSeconds, next))
        case .minutes:
            let next = config.customValue + delta
            config.customValue = min(15, max(1, next))
        }
    }

    private func convertCustomUnit(to newUnit: CustomUnit) {
        guard config.customUnit != newUnit else { return }
        let clampedTotal = config.clampedCustomSeconds
        config.customUnit = newUnit
        switch newUnit {
        case .seconds:
            config.customValue = clampedTotal
        case .minutes:
            config.customValue = max(1, min(15, Int(round(Double(clampedTotal) / 60.0))))
        }
    }
}

private struct HoldStepperButton: View {
    let systemImage: String
    let accessibilityLabel: String
    let onStep: (TimeInterval) -> Void

    @State private var isPressed: Bool = false
    @State private var holdStartUptime: TimeInterval = 0
    @State private var tickCount: Int = 0
    @State private var repeatTimer: Timer?

    var body: some View {
        Image(systemName: systemImage)
            .font(.system(size: 10, weight: .bold))
            .foregroundStyle(Color.white.opacity(isPressed ? 0.95 : 0.75))
            .frame(width: 24, height: 26)
            .background(
                Color.white.opacity(isPressed ? 0.14 : 0.07),
                in: RoundedRectangle(cornerRadius: 6, style: .continuous)
            )
            .scaleEffect(isPressed ? 0.94 : 1.0)
            .contentShape(RoundedRectangle(cornerRadius: 6, style: .continuous))
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { _ in
                        if !isPressed {
                            beginHold()
                        }
                    }
                    .onEnded { _ in
                        endHold()
                    }
            )
            .onDisappear {
                endHold()
            }
            .accessibilityLabel(accessibilityLabel)
            .accessibilityAddTraits(.isButton)
            .accessibilityAction {
                onStep(0)
            }
    }

    private func beginHold() {
        isPressed = true
        holdStartUptime = ProcessInfo.processInfo.systemUptime
        tickCount = 0
        onStep(0)

        let timer = Timer(timeInterval: 0.05, repeats: true) { _ in
            MainActor.assumeIsolated {
                guard isPressed else { return }
                tickCount += 1
                let held = ProcessInfo.processInfo.systemUptime - holdStartUptime
                guard held >= 0.32 else { return }

                if held < 0.95 {
                    if tickCount.isMultiple(of: 2) {
                        onStep(held)
                    }
                } else {
                    onStep(held)
                }
            }
        }
        RunLoop.main.add(timer, forMode: .common)
        repeatTimer = timer
    }

    private func endHold() {
        repeatTimer?.invalidate()
        repeatTimer = nil
        isPressed = false
    }
}
