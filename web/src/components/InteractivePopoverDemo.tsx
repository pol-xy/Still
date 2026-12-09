import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Keyboard,
  HandTap,
  Info,
  X,
  LockSimple,
  LockSimpleOpen,
  GearSix,
  Power,
  Minus,
  Plus,
  CaretLeft,
  Sparkle,
  KeyReturn,
  FingerprintSimple,
} from '@phosphor-icons/react';

type Preset = 30 | 60 | 120 | 180 | 'custom';
type Unit = 'sec' | 'min';

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface InteractivePopoverDemoProps {
  onCleaningChange?: (active: boolean) => void;
}

export function InteractivePopoverDemo({ onCleaningChange }: InteractivePopoverDemoProps) {
  const [lockKeyboard, setLockKeyboard] = useState(true);
  const [lockTrackpad, setLockTrackpad] = useState(true);
  const [preset, setPreset] = useState<Preset>(60);
  const [customValue, setCustomValue] = useState(45);
  const [customUnit, setCustomUnit] = useState<Unit>('sec');
  const [dimScreen, setDimScreen] = useState(true);

  const [showingInfo, setShowingInfo] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(60);
  const [remainingSeconds, setRemainingSeconds] = useState(60);

  const [isHoldingEsc, setIsHoldingEsc] = useState(false);
  const [escProgress, setEscProgress] = useState(0);

  const escStartRef = useRef<number | null>(null);
  const escIntervalRef = useRef<number | null>(null);

  const rawCustomSeconds =
    customValue > 0 ? customValue * (customUnit === 'min' ? 60 : 1) : 0;
  const isCustomValid = rawCustomSeconds >= 5 && rawCustomSeconds <= 900;
  const hasDevice = lockKeyboard || lockTrackpad;
  const canStart = hasDevice && (preset !== 'custom' || isCustomValid) && !isCleaning;

  const effectiveSeconds =
    preset === 'custom'
      ? Math.min(900, Math.max(5, rawCustomSeconds))
      : preset;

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
    setShowingInfo(false);
    setTotalSeconds(effectiveSeconds);
    setRemainingSeconds(effectiveSeconds);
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
      stopHoldStep();
    };
  }, []);

  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const holdStartedAtRef = useRef<number>(0);
  const didPointerStepRef = useRef<boolean>(false);

  const stepCustom = (delta: number) => {
    if (customUnit === 'sec') {
      setCustomValue((v) => Math.min(900, Math.max(5, v + delta)));
    } else {
      setCustomValue((v) => Math.min(15, Math.max(1, v + delta)));
    }
  };

  const stopHoldStep = () => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  const startHoldStep = (direction: -1 | 1) => {
    stopHoldStep();
    didPointerStepRef.current = true;
    holdStartedAtRef.current = performance.now();
    stepCustom(direction);

    holdTimeoutRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        const heldMs = performance.now() - holdStartedAtRef.current;
        const stepSize = customUnit === 'sec' && heldMs > 1200 ? 5 : 1;
        stepCustom(direction * stepSize);

        if (heldMs > 900 && holdIntervalRef.current !== null) {
          window.clearInterval(holdIntervalRef.current);
          holdIntervalRef.current = window.setInterval(() => {
            const elapsed = performance.now() - holdStartedAtRef.current;
            const fastStep = customUnit === 'sec' && elapsed > 1400 ? 5 : 1;
            stepCustom(direction * fastStep);
          }, 42);
        }
      }, 90);
    }, 320);
  };

  const switchUnit = (nextUnit: Unit) => {
    if (nextUnit === customUnit) return;
    const clampedTotal = Math.min(900, Math.max(5, rawCustomSeconds || 30));
    setCustomUnit(nextUnit);
    if (nextUnit === 'sec') {
      setCustomValue(clampedTotal);
    } else {
      setCustomValue(Math.min(15, Math.max(1, Math.round(clampedTotal / 60))));
    }
  };

  const fractionRemaining =
    totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;
  const popoverCircumference = 2 * Math.PI * 48;
  const overlayCircumference = 2 * Math.PI * 70;

  return (
    <>
      <div className="still-popover relative w-full max-w-[330px] rounded-[22px] p-4.5 text-left select-none">
        {/* Popover Header */}
        <div className="mb-3.5 flex items-start justify-between">
          <div>
            <h3 className="text-[20px] leading-none font-bold tracking-tight text-white">
              Still
            </h3>
            <div
              className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${
                isCleaning
                  ? 'border-[#84CAFA]/45 bg-[#3D8AD1]/30 text-[#A3DBFF]'
                  : 'border-[#3DC775]/35 bg-[#1C6B40]/35 text-[#59E08C]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isCleaning ? 'bg-[#A3DBFF]' : 'bg-[#59E08C]'
                }`}
              />
              <span>{isCleaning ? 'Cleaning' : 'Ready'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowingInfo((v) => !v)}
            title={showingInfo ? 'Back' : 'Cleaning tips & hardware notes'}
            aria-label={showingInfo ? 'Close info' : 'About Still'}
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-300/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            {showingInfo ? <X size={16} weight="bold" /> : <Info size={19} />}
          </button>
        </div>

        <div className="mb-3.5 h-px bg-white/[0.08]" />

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

            <div className="rounded-[10px] border border-white/8 bg-white/[0.045] p-2.5">
              <div className="flex items-start gap-2.5">
                <Sparkle size={15} weight="fill" className="mt-0.5 shrink-0 text-[#A5D8FF]" />
                <div>
                  <div className="text-xs font-semibold text-white">Safe Cleaning Tips</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                    Use a dry or lightly dampened microfiber cloth. Never spray liquid directly on your MacBook.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[10px] border border-white/8 bg-white/[0.045] p-2.5">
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

            <div className="rounded-[10px] border border-white/8 bg-white/[0.045] p-2.5">
              <div className="flex items-start gap-2.5">
                <FingerprintSimple size={15} weight="bold" className="mt-0.5 shrink-0 text-[#A5D8FF]" />
                <div>
                  <div className="text-xs font-semibold text-white">Touch ID &amp; Power Key</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                    OS security prevents blocking Touch ID or Ctrl+Alt+Del. Wipe gently around power keys.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : isCleaning ? (
          /* Active Cleaning Pause Timer View inside the Popover */
          <div className="flex flex-col items-center space-y-4 py-1">
            <div className="relative flex h-28 w-28 items-center justify-center">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r="48"
                  fill="none"
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth="7"
                />
                <circle
                  cx="56"
                  cy="56"
                  r="48"
                  fill="none"
                  stroke="#A5D8FF"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={popoverCircumference}
                  strokeDashoffset={popoverCircumference * (1 - fractionRemaining)}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="tabular-nums text-[26px] font-bold text-white">
                  {formatClock(remainingSeconds)}
                </span>
                <span className="text-[10.5px] font-medium text-white/50">Remaining</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${
                  lockKeyboard
                    ? 'border-[#84CAFA]/45 bg-[#3D8AD1]/30 text-[#A3DBFF]'
                    : 'border-white/10 bg-white/[0.06] text-white/55'
                }`}
              >
                <Keyboard size={11} />
                <span>{lockKeyboard ? 'Keyboard Locked' : 'Keyboard Active'}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${
                  lockTrackpad
                    ? 'border-[#84CAFA]/45 bg-[#3D8AD1]/30 text-[#A3DBFF]'
                    : 'border-white/10 bg-white/[0.06] text-white/55'
                }`}
              >
                <HandTap size={11} />
                <span>{lockTrackpad ? 'Trackpad Locked' : 'Trackpad Active'}</span>
              </span>
            </div>

            {isHoldingEsc && (
              <div className="w-full space-y-1.5 px-1">
                <div className="text-center text-[11px] font-medium text-[#A5D8FF]">
                  Keep holding Esc to unlock...
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#A5D8FF]"
                    style={{ width: `${Math.max(6, escProgress * 100)}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={stopCleaning}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[11px] bg-[#A5D8FF] text-sm font-semibold text-[#0F2135] transition-all hover:bg-[#8CC8FF] active:scale-[0.98]"
            >
              <LockSimpleOpen size={14} weight="bold" />
              <span>Stop Cleaning</span>
            </button>
          </div>
        ) : (
          <>
            {/* 2-Column Bento Toggle Cards */}
            <div className="mb-3.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setLockKeyboard((v) => !v)}
                aria-pressed={lockKeyboard}
                className={`bento-tile flex flex-col items-start rounded-[13px] p-3.5 text-left ${
                  lockKeyboard ? 'active' : ''
                }`}
              >
                <Keyboard size={23} weight="regular" className="mb-2.5 text-white" />
                <div className="text-[14px] font-bold text-white">Keyboard</div>
                <div className="mt-0.5 text-[11.5px] text-white/55">Keys &amp; shortcuts</div>
                <div
                  className={`mt-2.5 inline-block rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${
                    lockKeyboard
                      ? 'border-[#8FC7F5]/42 bg-[#5694CC]/32 text-[#B8E1FF]'
                      : 'border-white/8 bg-white/[0.06] text-white/45'
                  }`}
                >
                  {lockKeyboard ? 'Selected' : 'Off'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setLockTrackpad((v) => !v)}
                aria-pressed={lockTrackpad}
                className={`bento-tile flex flex-col items-start rounded-[13px] p-3.5 text-left ${
                  lockTrackpad ? 'active' : ''
                }`}
              >
                <HandTap size={23} weight="regular" className="mb-2.5 text-white" />
                <div className="text-[14px] font-bold text-white">Trackpad</div>
                <div className="mt-0.5 text-[11.5px] text-white/55">Gestures &amp; clicks</div>
                <div
                  className={`mt-2.5 inline-block rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${
                    lockTrackpad
                      ? 'border-[#8FC7F5]/42 bg-[#5694CC]/32 text-[#B8E1FF]'
                      : 'border-white/8 bg-white/[0.06] text-white/45'
                  }`}
                >
                  {lockTrackpad ? 'Selected' : 'Off'}
                </div>
              </button>
            </div>

            {/* Lock Duration Selector */}
            <div className="mb-3.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/50">
                  Lock Duration
                </span>
                {preset === 'custom' && (
                  <span
                    className={`text-[10.5px] font-medium ${
                      isCustomValid ? 'text-white/45' : 'text-amber-400'
                    }`}
                  >
                    {isCustomValid ? '5s – 15m' : 'Enter 5s – 15m'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-5 gap-0.5 rounded-full border border-white/[0.08] bg-white/[0.06] p-[3px]">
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
                      className={`duration-btn h-7 rounded-full text-[12px] transition-all ${
                        active
                          ? 'bg-[#75ABDB] font-semibold text-white shadow-none'
                          : 'font-medium text-white/68 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Custom Stepper + sec/min Pill Toggle matching macOS App */}
              {preset === 'custom' && (
                <div className="mt-2 flex items-center justify-between rounded-[10px] border border-white/[0.08] bg-white/[0.04] px-2.5 py-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        startHoldStep(-1);
                      }}
                      onPointerUp={stopHoldStep}
                      onPointerLeave={stopHoldStep}
                      onPointerCancel={stopHoldStep}
                      onClick={() => {
                        if (didPointerStepRef.current) {
                          didPointerStepRef.current = false;
                          return;
                        }
                        stepCustom(-1);
                      }}
                      aria-label="Decrease duration"
                      className="flex h-6.5 w-6 items-center justify-center rounded-[6px] bg-white/[0.07] text-white/80 hover:bg-white/[0.14] active:scale-95"
                    >
                      <Minus size={11} weight="bold" />
                    </button>
                    <label htmlFor="demo-custom-value" className="sr-only">
                      Custom duration value
                    </label>
                    <input
                      id="demo-custom-value"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={900}
                      value={customValue}
                      onChange={(e) => setCustomValue(Number(e.target.value) || 0)}
                      className={`no-spinner tabular-nums h-6.5 w-13 rounded-[6px] border bg-white/[0.08] text-center text-[13px] font-semibold text-white focus:outline-none ${
                        isCustomValid
                          ? 'border-white/[0.14] focus:border-[#A5D8FF]'
                          : 'border-amber-400/60'
                      }`}
                    />
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        startHoldStep(1);
                      }}
                      onPointerUp={stopHoldStep}
                      onPointerLeave={stopHoldStep}
                      onPointerCancel={stopHoldStep}
                      onClick={() => {
                        if (didPointerStepRef.current) {
                          didPointerStepRef.current = false;
                          return;
                        }
                        stepCustom(1);
                      }}
                      aria-label="Increase duration"
                      className="flex h-6.5 w-6 items-center justify-center rounded-[6px] bg-white/[0.07] text-white/80 hover:bg-white/[0.14] active:scale-95"
                    >
                      <Plus size={11} weight="bold" />
                    </button>
                  </div>

                  <div className="flex items-center gap-0.5 rounded-full border border-white/[0.08] bg-white/[0.06] p-0.5">
                    {(['sec', 'min'] as Unit[]).map((u) => {
                      const active = customUnit === u;
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => switchUnit(u)}
                          className={`h-6 rounded-full px-3 text-[11.5px] transition-colors ${
                            active
                              ? 'bg-[#75ABDB]/90 font-semibold text-white'
                              : 'font-medium text-white/62 hover:text-white'
                          }`}
                        >
                          {u}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Dim Screen Toggle */}
            <div className="mb-3.5 flex items-center justify-between py-0.5">
              <span className="text-[13px] font-medium text-white">Dim Screen for Cleaning</span>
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
              className="flex h-10 w-full items-center justify-center gap-2 rounded-[11px] bg-[#A5D8FF] text-[14px] font-semibold text-[#0F2135] transition-all hover:bg-[#BAE1FF] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-38"
            >
              <LockSimple size={14} weight="fill" />
              <span>Start Cleaning</span>
            </button>
          </>
        )}

        {/* Footer */}
        <div className="my-3.5 h-px bg-white/[0.08]" />
        <div className="mb-2.5 flex items-center justify-between text-[12.5px] text-white/68">
          <span className="flex items-center gap-1.5">
            <GearSix size={13} />
            <span>Settings...</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Power size={13} />
            <span>Quit Still</span>
          </span>
        </div>
        <p className="text-center text-[11px] text-white/42">
          Hold Esc for 3 seconds to emergency unlock
        </p>
      </div>

      {/* Simulated 93% Dark Dim Screen Overlay (portaled to body so transform ancestors never trap fixed positioning) */}
      {isCleaning &&
        dimScreen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Simulated Cleaning Mode Overlay"
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
          >
            <div className="absolute inset-0 bg-[#020408]/93 backdrop-blur-md" />

            <div className="relative z-10 flex max-w-sm flex-col items-center text-center">
              <div className="relative mb-6 flex h-40 w-40 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="5"
                    fill="none"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    stroke="rgba(165,216,255,0.68)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={overlayCircumference}
                    strokeDashoffset={overlayCircumference * (1 - fractionRemaining)}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                  <img
                    src="/still-menubar-icon.svg"
                    alt=""
                    width={18}
                    height={18}
                    className="h-4.5 w-4.5 opacity-55 brightness-0 invert"
                  />
                  <span className="tabular-nums text-[34px] font-semibold tracking-tight text-white/85">
                    {formatClock(remainingSeconds)}
                  </span>
                </div>
              </div>

              <p
                className={`mb-2.5 text-[13px] font-medium ${
                  isHoldingEsc ? 'text-[#A5D8FF]' : 'text-white/45'
                }`}
              >
                {isHoldingEsc
                  ? 'Keep holding Esc to unlock...'
                  : 'Hold Esc for 3s to unlock'}
              </p>

              <div className="mb-6 h-[5px] w-42 overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-[#A5D8FF]"
                  style={{
                    width: isHoldingEsc ? `${Math.max(8, escProgress * 100)}%` : '0%',
                  }}
                />
              </div>

              {!lockTrackpad && (
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={stopCleaning}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/11 px-5 py-2 text-xs font-semibold text-white/90 transition-all hover:bg-white/20"
                  >
                    <LockSimpleOpen size={13} weight="bold" />
                    <span>Stop Cleaning</span>
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}

      {/* Floating Esc HUD (when Dim Screen is OFF and user holds Esc) */}
      {isCleaning &&
        !dimScreen &&
        isHoldingEsc &&
        createPortal(
          <div className="still-popover fixed bottom-10 left-1/2 z-50 flex w-60 -translate-x-1/2 items-center gap-3 rounded-full border border-[#84CAFA]/45 px-4 py-2.5">
            <span className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full border-2 border-[#A5D8FF] font-mono text-[10px] font-bold text-white">
              esc
            </span>
            <div className="min-w-0 flex-1 text-left">
              <div className="text-xs font-semibold text-white">Hold Esc to Unlock...</div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                <div
                  className="h-full rounded-full bg-[#A5D8FF]"
                  style={{ width: `${Math.max(8, escProgress * 100)}%` }}
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
