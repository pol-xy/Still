export type StillSoundCue =
  | 'uiTick'
  | 'lockStart'
  | 'countdownTick'
  | 'escStep1'
  | 'escStep2'
  | 'cleanComplete'
  | 'manualUnlock';

interface SynthNote {
  delay: number;
  duration: number;
  startFreq: number;
  endFreq: number;
  gain: number;
  shimmer: number;
}

const CUE_NOTES: Record<StillSoundCue, SynthNote[]> = {
  uiTick: [
    { delay: 0, duration: 0.04, startFreq: 920, endFreq: 700, gain: 0.075, shimmer: 0.15 },
  ],
  lockStart: [
    { delay: 0, duration: 0.13, startFreq: 440, endFreq: 440, gain: 0.11, shimmer: 0.22 },
    { delay: 0.075, duration: 0.16, startFreq: 659.25, endFreq: 659.25, gain: 0.13, shimmer: 0.25 },
  ],
  countdownTick: [
    { delay: 0, duration: 0.072, startFreq: 587.33, endFreq: 560, gain: 0.09, shimmer: 0.18 },
  ],
  escStep1: [
    { delay: 0, duration: 0.09, startFreq: 523.25, endFreq: 554.37, gain: 0.095, shimmer: 0.18 },
  ],
  escStep2: [
    { delay: 0, duration: 0.1, startFreq: 659.25, endFreq: 698.46, gain: 0.11, shimmer: 0.2 },
  ],
  cleanComplete: [
    { delay: 0, duration: 0.16, startFreq: 523.25, endFreq: 523.25, gain: 0.11, shimmer: 0.24 },
    { delay: 0.085, duration: 0.18, startFreq: 659.25, endFreq: 659.25, gain: 0.12, shimmer: 0.24 },
    { delay: 0.175, duration: 0.24, startFreq: 783.99, endFreq: 783.99, gain: 0.14, shimmer: 0.3 },
  ],
  manualUnlock: [
    { delay: 0, duration: 0.11, startFreq: 587.33, endFreq: 587.33, gain: 0.1, shimmer: 0.18 },
    { delay: 0.065, duration: 0.12, startFreq: 493.88, endFreq: 493.88, gain: 0.095, shimmer: 0.16 },
  ],
};

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function playStillSound(cue: StillSoundCue, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const baseTime = ctx.currentTime;
  const notes = CUE_NOTES[cue];

  for (const note of notes) {
    const startAt = baseTime + note.delay;
    const stopAt = startAt + note.duration + 0.02;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.linearRampToValueAtTime(note.gain, startAt + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + note.duration);
    env.connect(ctx.destination);

    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(note.startFreq, startAt);
    if (note.endFreq !== note.startFreq) {
      fund.frequency.linearRampToValueAtTime(note.endFreq, startAt + note.duration);
    }
    fund.connect(env);
    fund.start(startAt);
    fund.stop(stopAt);

    if (note.shimmer > 0) {
      const shimmerGain = ctx.createGain();
      shimmerGain.gain.setValueAtTime(note.shimmer, startAt);
      shimmerGain.connect(env);

      const overtone = ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(note.startFreq * 2, startAt);
      if (note.endFreq !== note.startFreq) {
        overtone.frequency.linearRampToValueAtTime(note.endFreq * 2, startAt + note.duration);
      }
      overtone.connect(shimmerGain);
      overtone.start(startAt);
      overtone.stop(stopAt);
    }
  }
}
