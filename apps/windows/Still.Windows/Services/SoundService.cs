using System;
using System.Collections.Generic;
using System.IO;
using System.Media;

namespace Still.Windows.Services;

public enum SoundCue
{
    UiTick,
    LockStart,
    CountdownTick,
    EscStep1,
    EscStep2,
    CleanComplete,
    ManualUnlock
}

/// <summary>
/// Procedural in-memory glass/zen tone synthesizer for zero-asset-bloat audio feedback.
/// </summary>
public sealed class SoundService
{
    private readonly Dictionary<SoundCue, byte[]> _wavBuffers = new();

    private readonly record struct ToneNote(
        double StartSeconds,
        double DurationSeconds,
        double StartFreq,
        double EndFreq,
        double Amplitude,
        double ShimmerRatio);

    public SoundService()
    {
        foreach (SoundCue cue in Enum.GetValues<SoundCue>())
        {
            _wavBuffers[cue] = SynthesizeWav(cue);
        }
    }

    public void Play(SoundCue cue, bool soundEnabled)
    {
        if (!soundEnabled || !_wavBuffers.TryGetValue(cue, out byte[]? wavBytes))
        {
            return;
        }

        try
        {
            MemoryStream stream = new(wavBytes, writable: false);
            SoundPlayer player = new(stream);
            player.Play();
        }
        catch
        {
            // Ignore playback failures on systems without active audio output devices.
        }
    }

    private static byte[] SynthesizeWav(SoundCue cue)
    {
        (double totalDuration, ToneNote[] notes) = cue switch
        {
            SoundCue.UiTick => (0.042, new[]
            {
                new ToneNote(0.0, 0.038, 920.0, 700.0, 0.11, 0.15)
            }),
            SoundCue.LockStart => (0.24, new[]
            {
                new ToneNote(0.0, 0.13, 440.0, 440.0, 0.17, 0.22),
                new ToneNote(0.075, 0.16, 659.25, 659.25, 0.19, 0.25)
            }),
            SoundCue.CountdownTick => (0.075, new[]
            {
                new ToneNote(0.0, 0.07, 587.33, 560.0, 0.13, 0.18)
            }),
            SoundCue.EscStep1 => (0.095, new[]
            {
                new ToneNote(0.0, 0.09, 523.25, 554.37, 0.14, 0.18)
            }),
            SoundCue.EscStep2 => (0.105, new[]
            {
                new ToneNote(0.0, 0.10, 659.25, 698.46, 0.16, 0.20)
            }),
            SoundCue.CleanComplete => (0.42, new[]
            {
                new ToneNote(0.0, 0.16, 523.25, 523.25, 0.17, 0.24),
                new ToneNote(0.085, 0.18, 659.25, 659.25, 0.18, 0.24),
                new ToneNote(0.175, 0.24, 783.99, 783.99, 0.20, 0.30)
            }),
            _ => (0.19, new[]
            {
                new ToneNote(0.0, 0.11, 587.33, 587.33, 0.15, 0.18),
                new ToneNote(0.065, 0.12, 493.88, 493.88, 0.14, 0.16)
            })
        };

        const int sampleRate = 44100;
        int frameCount = Math.Max(1, (int)(totalDuration * sampleRate));
        short[] samples = new short[frameCount];

        for (int i = 0; i < frameCount; i++)
        {
            double t = (double)i / sampleRate;
            double mixed = 0.0;

            foreach (ToneNote note in notes)
            {
                double localT = t - note.StartSeconds;
                if (localT < 0.0 || localT > note.DurationSeconds)
                {
                    continue;
                }

                double progress = localT / Math.Max(0.001, note.DurationSeconds);
                double freq = note.StartFreq + (note.EndFreq - note.StartFreq) * progress;

                double attack = Math.Min(1.0, localT / 0.004);
                double decay = Math.Exp(-4.8 * progress) * (1.0 - progress * 0.15);
                double env = attack * Math.Max(0.0, decay);

                double phase = 2.0 * Math.PI * freq * localT;
                double wave = Math.Sin(phase) + Math.Sin(phase * 2.0) * note.ShimmerRatio;
                mixed += wave * note.Amplitude * env;
            }

            double clamped = Math.Clamp(mixed, -0.95, 0.95);
            samples[i] = (short)(clamped * short.MaxValue);
        }

        return EncodeMonoPcm16Wav(samples, sampleRate);
    }

    private static byte[] EncodeMonoPcm16Wav(short[] samples, int sampleRate)
    {
        int dataBytes = samples.Length * 2;
        using MemoryStream ms = new(44 + dataBytes);
        using BinaryWriter writer = new(ms);

        writer.Write(new[] { 'R', 'I', 'F', 'F' });
        writer.Write(36 + dataBytes);
        writer.Write(new[] { 'W', 'A', 'V', 'E' });

        writer.Write(new[] { 'f', 'm', 't', ' ' });
        writer.Write(16);
        writer.Write((short)1); // PCM
        writer.Write((short)1); // Mono
        writer.Write(sampleRate);
        writer.Write(sampleRate * 2);
        writer.Write((short)2);
        writer.Write((short)16);

        writer.Write(new[] { 'd', 'a', 't', 'a' });
        writer.Write(dataBytes);

        foreach (short s in samples)
        {
            writer.Write(s);
        }

        return ms.ToArray();
    }
}
