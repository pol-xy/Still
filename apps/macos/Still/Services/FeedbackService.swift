import AppKit
import AVFoundation
import Foundation

@MainActor
final class FeedbackService {
    enum Cue: CaseIterable {
        case uiTick
        case lockStart
        case countdownTick
        case escStep1
        case escStep2
        case cleanComplete
        case manualUnlock
    }

    private let isRunningTests: Bool
    private var playersPool: [Cue: [AVAudioPlayer]] = [:]

    init(isRunningTests: Bool? = nil) {
        let underTest = isRunningTests ?? (ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil)
        self.isRunningTests = underTest
        if !underTest {
            prewarmPlayers()
        }
    }

    func playUITick(soundEnabled: Bool) {
        performHaptic(.alignment)
        play(.uiTick, soundEnabled: soundEnabled)
    }

    func playLockStart(soundEnabled: Bool) {
        performHaptic(.levelChange)
        play(.lockStart, soundEnabled: soundEnabled)
    }

    func playCountdownTick(soundEnabled: Bool) {
        play(.countdownTick, soundEnabled: soundEnabled)
    }

    func playEscHoldMilestone(step: Int, soundEnabled: Bool) {
        performHaptic(.generic)
        let cue: Cue = (step <= 1) ? .escStep1 : .escStep2
        play(cue, soundEnabled: soundEnabled)
    }

    func playCleanComplete(soundEnabled: Bool) {
        performHaptic(.levelChange)
        play(.cleanComplete, soundEnabled: soundEnabled)
    }

    func playManualUnlock(soundEnabled: Bool) {
        performHaptic(.alignment)
        play(.manualUnlock, soundEnabled: soundEnabled)
    }

    private func performHaptic(_ pattern: NSHapticFeedbackManager.FeedbackPattern) {
        guard !isRunningTests else { return }
        NSHapticFeedbackManager.defaultPerformer.perform(pattern, performanceTime: .default)
    }

    private func play(_ cue: Cue, soundEnabled: Bool) {
        guard soundEnabled, !isRunningTests else { return }
        guard let pool = playersPool[cue], !pool.isEmpty else { return }

        if let idle = pool.first(where: { !$0.isPlaying }) {
            idle.currentTime = 0
            idle.play()
        } else if let first = pool.first {
            first.currentTime = 0
            first.play()
        }
    }

    private func prewarmPlayers() {
        for cue in Cue.allCases {
            let wavData = Self.synthesizeWAV(for: cue)
            var voices: [AVAudioPlayer] = []
            let voiceCount = (cue == .uiTick || cue == .countdownTick) ? 2 : 1
            for _ in 0..<voiceCount {
                if let player = try? AVAudioPlayer(data: wavData) {
                    player.prepareToPlay()
                    voices.append(player)
                }
            }
            playersPool[cue] = voices
        }
    }

    // MARK: - Procedural Glass / Zen Tone Synthesis

    private struct ToneNote {
        let startSeconds: Double
        let durationSeconds: Double
        let startFreq: Double
        let endFreq: Double
        let amplitude: Double
        let shimmerRatio: Double
    }

    private static func synthesizeWAV(for cue: Cue) -> Data {
        let notes: [ToneNote]
        let totalDuration: Double

        switch cue {
        case .uiTick:
            totalDuration = 0.042
            notes = [
                ToneNote(startSeconds: 0.0, durationSeconds: 0.038, startFreq: 920.0, endFreq: 700.0, amplitude: 0.11, shimmerRatio: 0.15)
            ]

        case .lockStart:
            totalDuration = 0.24
            notes = [
                ToneNote(startSeconds: 0.0, durationSeconds: 0.13, startFreq: 440.0, endFreq: 440.0, amplitude: 0.17, shimmerRatio: 0.22),
                ToneNote(startSeconds: 0.075, durationSeconds: 0.16, startFreq: 659.25, endFreq: 659.25, amplitude: 0.19, shimmerRatio: 0.25)
            ]

        case .countdownTick:
            totalDuration = 0.075
            notes = [
                ToneNote(startSeconds: 0.0, durationSeconds: 0.07, startFreq: 587.33, endFreq: 560.0, amplitude: 0.13, shimmerRatio: 0.18)
            ]

        case .escStep1:
            totalDuration = 0.095
            notes = [
                ToneNote(startSeconds: 0.0, durationSeconds: 0.09, startFreq: 523.25, endFreq: 554.37, amplitude: 0.14, shimmerRatio: 0.18)
            ]

        case .escStep2:
            totalDuration = 0.105
            notes = [
                ToneNote(startSeconds: 0.0, durationSeconds: 0.10, startFreq: 659.25, endFreq: 698.46, amplitude: 0.16, shimmerRatio: 0.20)
            ]

        case .cleanComplete:
            totalDuration = 0.42
            notes = [
                ToneNote(startSeconds: 0.0, durationSeconds: 0.16, startFreq: 523.25, endFreq: 523.25, amplitude: 0.17, shimmerRatio: 0.24),
                ToneNote(startSeconds: 0.085, durationSeconds: 0.18, startFreq: 659.25, endFreq: 659.25, amplitude: 0.18, shimmerRatio: 0.24),
                ToneNote(startSeconds: 0.175, durationSeconds: 0.24, startFreq: 783.99, endFreq: 783.99, amplitude: 0.20, shimmerRatio: 0.30)
            ]

        case .manualUnlock:
            totalDuration = 0.19
            notes = [
                ToneNote(startSeconds: 0.0, durationSeconds: 0.11, startFreq: 587.33, endFreq: 587.33, amplitude: 0.15, shimmerRatio: 0.18),
                ToneNote(startSeconds: 0.065, durationSeconds: 0.12, startFreq: 493.88, endFreq: 493.88, amplitude: 0.14, shimmerRatio: 0.16)
            ]
        }

        let sampleRate = 44_100
        let frameCount = max(1, Int(totalDuration * Double(sampleRate)))
        var samples = [Int16](repeating: 0, count: frameCount)

        for i in 0..<frameCount {
            let t = Double(i) / Double(sampleRate)
            var mixed = 0.0

            for note in notes {
                let localT = t - note.startSeconds
                guard localT >= 0.0, localT <= note.durationSeconds else { continue }

                let progress = localT / max(0.001, note.durationSeconds)
                let freq = note.startFreq + (note.endFreq - note.startFreq) * progress

                // Fast soft attack (4ms) + smooth exponential glass decay
                let attack = min(1.0, localT / 0.004)
                let decay = exp(-4.8 * progress) * (1.0 - progress * 0.15)
                let env = attack * max(0.0, decay)

                let phase = 2.0 * Double.pi * freq * localT
                let fundamental = sin(phase)
                let overtone = sin(phase * 2.0) * note.shimmerRatio
                mixed += (fundamental + overtone) * note.amplitude * env
            }

            let clamped = max(-0.95, min(0.95, mixed))
            samples[i] = Int16(clamped * Double(Int16.max))
        }

        return encodeMonoPCM16WAV(samples: samples, sampleRate: UInt32(sampleRate))
    }

    private static func encodeMonoPCM16WAV(samples: [Int16], sampleRate: UInt32) -> Data {
        let dataByteCount = UInt32(samples.count * 2)
        let riffChunkSize = 36 + dataByteCount
        var data = Data(capacity: Int(44 + dataByteCount))

        data.append(contentsOf: "RIFF".utf8)
        data.appendLittleEndian(riffChunkSize)
        data.append(contentsOf: "WAVE".utf8)

        data.append(contentsOf: "fmt ".utf8)
        data.appendLittleEndian(UInt32(16))          // PCM fmt chunk size
        data.appendLittleEndian(UInt16(1))           // AudioFormat = 1 (PCM)
        data.appendLittleEndian(UInt16(1))           // NumChannels = 1 (Mono)
        data.appendLittleEndian(sampleRate)
        data.appendLittleEndian(sampleRate * 2)      // ByteRate
        data.appendLittleEndian(UInt16(2))           // BlockAlign
        data.appendLittleEndian(UInt16(16))          // BitsPerSample

        data.append(contentsOf: "data".utf8)
        data.appendLittleEndian(dataByteCount)

        for sample in samples {
            data.appendLittleEndian(UInt16(bitPattern: sample))
        }

        return data
    }
}

private extension Data {
    mutating func appendLittleEndian(_ value: UInt16) {
        var le = value.littleEndian
        Swift.withUnsafeBytes(of: &le) { append(contentsOf: $0) }
    }

    mutating func appendLittleEndian(_ value: UInt32) {
        var le = value.littleEndian
        Swift.withUnsafeBytes(of: &le) { append(contentsOf: $0) }
    }
}
