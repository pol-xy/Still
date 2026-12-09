import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  HandTap,
  X,
  LockSimple,
  GearSix,
  Power,
  CaretLeft,
  Sparkle,
  KeyReturn,
  FingerprintSimple,
} from '@phosphor-icons/react';

type Preset = 30 | 60 | 120 | 180 | 'custom';

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface InteractivePopoverDemoProps {
  onCleaningChange?: (active: boolean) => void;
}

export function InteractivePopoverDemo({ onCleaningChange }: InteractivePopoverDemoProps) {
  const [lockKeyboard, setLockKeyboard] = useState(true);
  const [lockTrackpad, setLockTrackpad] = useState(true);
  const [preset, setPreset] = useState<Preset>(60);
  const [customSeconds, setCustomSeconds] = useState(45);
  const [dimScreen, setDimScreen] = useState(true);

  const [showingInfo, setShowingInfo] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(60);
  const [remainingSeconds, setRemainingSeconds] = useState(60);

  const [isHoldingEsc, setIsHoldingEsc] = useState(false);
  const [escProgress, setEscProgress] = useState(0);

  const escStartRef = useRef<number | null>(null);
  const escIntervalRef = useRef<number | null>(null);

  const canStart = (lockKeyboard || lockTrackpad) && !isCleaning;

  useEffect(() => {
    onCleaningChange?.(isCleaning);
  }, [isCleaning, onCleaningChange]);

  const stopEscHold = () => {
    if (escIntervalRef.current !== null) {
      window.clearInterval(escIntervalRef.current);
      escIntervalRef.current = null;
    }
    escStartRef.current = null;
    setIsHoldingEsc(false);
    setEscProgress(0);
  };

  const stopCleaning = () => {
    stopEscHold();
    setIsCleaning(false);
    setRemainingSeconds(0);
  };

  const beginEscHold = () => {
    if (!isCleaning || escStartRef.current !== null) return;
    const startedAt = performance.now();
    escStartRef.current = startedAt;
    setIsHoldingEsc(true);
    setEscProgress(0);

    escIntervalRef.current = window.setInterval(() => {
      if (escStartRef.current === null) return;
      const elapsed = (performance.now() - escStartRef.current) / 1000;
      const ratio = Math.min(1, elapsed / 3.0);
      setEscProgress(ratio);
      if (elapsed >= 3.0) {
        stopCleaning();
      }
    }, 40);
  };

  const startCleaning = () => {
    if (!canStart) return;
    const clampedCustom = Math.min(900, Math.max(5, Number.isFinite(customSeconds) ? customSeconds : 45));
    setCustomSeconds(clampedCustom);
    const chosen = preset === 'custom' ? clampedCustom : preset;

    setShowingInfo(false);
    setTotalSeconds(chosen);
    setRemainingSeconds(chosen);
    setIsCleaning(true);
  };

  useEffect(() => {
    if (!isCleaning) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          stopEscHold();
          setIsCleaning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isCleaning]);

  useEffect(() => {
    if (!isCleaning) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!e.repeat) {
          beginEscHold();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        stopEscHold();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isCleaning]);

  useEffect(() => {
    return () => {
      if (escIntervalRef.current !== null) {
        window.clearInterval(escIntervalRef.current);
      }
    };
  }, []);

  const fractionRemaining =
    totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;
  const ringCircumference = 326.72;

  const lockedList: string[] = [];
  if (lockKeyboard) lockedList.push('Keyboard');
  if (lockTrackpad) lockedList.push('Trackpad');

  return (
    <>
      <div className="still-popover relative w-full max-w-[360px] rounded-[26px] p-5 text-left select-none">
        {/* Popover Header */}
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-xl leading-none font-bold tracking-tight text-white">
              Still
            </h3>
            <div
              className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                isCleaning
                  ? 'border-[#A5D8FF]/35 bg-[#A5D8FF]/15 text-[#A5D8FF]'
                  : 'border-emerald-400/30 bg-emerald-500/15 text-emerald-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isCleaning ? 'bg-[#A5D8FF]' : 'bg-emerald-400'
                }`}
              />
              <span>{isCleaning ? 'Cleaning' : 'Ready'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowingInfo((v) => !v)}
            title="About Still"
            aria-label={showingInfo ? 'Close info' : 'About Still'}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 text-xs font-semibold text-slate-300 transition-colors hover:border-white/40 hover:text-white"
          >
            {showingInfo ? <X size={13} weight="bold" /> : 'i'}
          </button>
        </div>

        <div className="mb-4 h-px bg-white/[0.08]" />

        {showingInfo ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowingInfo(false)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A5D8FF] hover:underline"
            >
              <CaretLeft size={12} weight="bold" />
              <span>Back</span>
            </button>

            <div className="rounded-2xl border border-white/8 bg-white/[0.04] p-3">
              <div className="flex items-start gap-2.5">
                <Sparkle size={15} weight="fill" className="mt-0.5 shrink-0 text-[#A5D8FF]" />
                <div>
                  <div className="text-xs font-semibold text-white">Safe Cleaning Tips</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                    Use a dry or lightly dampened microfiber cloth. Power down completely for deep wet cleaning.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.04] p-3">
              <div className="flex items-start gap-2.5">
                <KeyReturn size={15} weight="bold" className="mt-0.5 shrink-0 text-[#A5D8FF]" />
                <div>
                  <div className="text-xs font-semibold text-white">Emergency Unlock</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                    Hold Esc continuously for 3 seconds to unlock immediately in every mode, including Trackpad-Only.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.04] p-3">
              <div className="flex items-start gap-2.5">
                <FingerprintSimple size={15} weight="bold" className="mt-0.5 shrink-0 text-[#A5D8FF]" />
                <div>
                  <div className="text-xs font-semibold text-white">Hardware Note</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                    OS security prevents blocking MacBook Touch ID or Windows Ctrl+Alt+Del. Wipe gently around power keys.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* 2-Column Bento Toggle Cards */}
            <div className="mb-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setLockKeyboard((v) => !v)}
                aria-pressed={lockKeyboard}
                className={`bento-tile flex min-h-[132px] flex-col justify-between rounded-2xl p-3.5 text-left ${
                  lockKeyboard ? 'active' : ''
                }`}
              >
                <Keyboard size={26} weight="regular" className="mb-2 text-white" />
                <div>
                  <div className="text-[15px] font-semibold text-white">Keyboard</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">Keys &amp; shortcuts</div>
                  <div
                    className={`mt-2.5 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      lockKeyboard
                        ? 'border-[#A5D8FF]/30 bg-[#A5D8FF]/15 text-[#A5D8FF]'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    {lockKeyboard ? 'Selected' : 'Active'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setLockTrackpad((v) => !v)}
                aria-pressed={lockTrackpad}
                className={`bento-tile flex min-h-[132px] flex-col justify-between rounded-2xl p-3.5 text-left ${
                  lockTrackpad ? 'active' : ''
                }`}
              >
                <HandTap size={26} weight="regular" className="mb-2 text-white" />
                <div>
                  <div className="text-[15px] font-semibold text-white">Trackpad</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">Gestures &amp; clicks</div>
                  <div
                    className={`mt-2.5 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      lockTrackpad
                        ? 'border-[#A5D8FF]/30 bg-[#A5D8FF]/15 text-[#A5D8FF]'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    {lockTrackpad ? 'Selected' : 'Active'}
                  </div>
                </div>
              </button>
            </div>

            {/* Lock Duration Selector */}
            <div className="mb-4">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                Lock Duration
              </div>
              <div className="grid grid-cols-5 gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] p-1">
                {(
                  [
                    { label: '30s', val: 30 },
                    { label: '1m', val: 60 },
                    { label: '2m', val: 120 },
                    { label: '3m', val: 180 },
                    { label: 'Custom', val: 'custom' },
                  ] as { label: string; val: Preset }[]
                ).map((item) => {
                  const active = preset === item.val;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setPreset(item.val)}
                      className={`duration-btn rounded-full py-1.5 text-xs font-medium transition-all ${
                        active ? 'active' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {preset === 'custom' && (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2">
                  <label htmlFor="demo-custom-seconds" className="text-xs text-slate-300">
                    Custom (5–900s):
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="demo-custom-seconds"
                      type="number"
                      min={5}
                      max={900}
                      value={customSeconds}
                      onChange={(e) => setCustomSeconds(Number(e.target.value) || 0)}
                      className="tabular-nums w-16 rounded-lg border border-white/15 bg-slate-900/80 px-2 py-1 text-right text-xs text-white focus:border-[#A5D8FF] focus:outline-none"
                    />
                    <span className="text-xs text-slate-400">sec</span>
                  </div>
                </div>
              )}
            </div>

            {/* Dim Screen Toggle */}
            <div className="mb-4 flex items-center justify-between py-2.5">
              <span className="text-sm font-medium text-white">Dim Screen for Cleaning</span>
              <button
                type="button"
                role="switch"
                aria-checked={dimScreen}
                aria-label="Dim Screen for Cleaning"
                onClick={() => setDimScreen((v) => !v)}
                className={`mac-switch ${dimScreen ? 'on' : ''}`}
              />
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              disabled={!canStart}
              onClick={startCleaning}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#A5D8FF] py-3.5 text-sm font-semibold text-slate-950 shadow-[0_8px_24px_rgba(165,216,255,0.25)] transition-all hover:bg-[#8CC8FF] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <LockSimple size={16} weight="fill" />
              <span>Start Cleaning</span>
            </button>
          </>
        )}

        {/* Footer */}
        <div className="my-4 h-px bg-white/[0.08]" />
        <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <GearSix size={14} />
            <span>Settings...</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Power size={14} />
            <span>Quit Still</span>
          </span>
        </div>
        <p className="text-center text-[11px] text-slate-500">
          Hold Esc for 3 seconds to emergency unlock
        </p>
      </div>

      {/* Simulated Cleaning Mode Overlay */}
      {isCleaning && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Simulated Cleaning Mode Overlay"
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
        >
          <div
            className="absolute inset-0 backdrop-blur-md transition-colors"
            style={{
              backgroundColor: dimScreen
                ? 'rgba(4, 7, 12, 0.94)'
                : 'rgba(10, 15, 22, 0.55)',
            }}
          />

          <div className="relative z-10 flex max-w-sm flex-col items-center text-center">
            {/* Circular Countdown Ring */}
            <div className="relative mb-6 flex h-44 w-44 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="5"
                  fill="none"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  stroke="#A5D8FF"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - fractionRemaining)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="tabular-nums text-4xl font-bold tracking-tight text-white">
                  {formatClock(remainingSeconds)}
                </span>
                <span className="mt-1 text-[11px] uppercase tracking-[0.15em] text-[#A5D8FF]">
                  Cleaning Mode
                </span>
              </div>
            </div>

            <p className="mb-6 text-sm text-slate-300">
              {lockedList.join(' & ')} paused (Interactive Demo)
            </p>

            <div className="flex flex-col items-center gap-3">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onPointerDown={beginEscHold}
                  onPointerUp={stopEscHold}
                  onPointerLeave={stopEscHold}
                  className="rounded-full border border-[#A5D8FF]/35 bg-[#A5D8FF]/15 px-5 py-2.5 text-sm font-medium text-[#A5D8FF] transition-all hover:bg-[#A5D8FF]/25"
                >
                  Hold Esc (3s)
                </button>
                <button
                  type="button"
                  onClick={stopCleaning}
                  className="rounded-full border border-white/15 bg-white/10 px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-white/20"
                >
                  Unlock Now
                </button>
              </div>

              <p
                className={`text-xs ${
                  isHoldingEsc ? 'text-[#A5D8FF]' : 'text-slate-500'
                }`}
              >
                {isHoldingEsc ? (
                  `Holding Esc... ${Math.round(escProgress * 100)}%`
                ) : (
                  <>
                    Or hold{' '}
                    <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-slate-300">
                      Esc
                    </kbd>{' '}
                    for 3 seconds
                  </>
                )}
              </p>

              {isHoldingEsc && (
                <div className="h-1.5 w-44 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#A5D8FF]"
                    style={{ width: `${Math.max(6, escProgress * 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
