import { useEffect, useRef, useState } from 'react';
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

type Preset = '30s' | '1m' | '2m' | '3m' | 'Custom';
type Unit = 'sec' | 'min';

const PRESET_SECONDS: Record<Exclude<Preset, 'Custom'>, number> = {
  '30s': 30,
  '1m': 60,
  '2m': 120,
  '3m': 180,
};

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function InteractivePopoverDemo() {
  const [lockKeyboard, setLockKeyboard] = useState(true);
  const [lockTrackpad, setLockTrackpad] = useState(true);
  const [preset, setPreset] = useState<Preset>('30s');
  const [customValue, setCustomValue] = useState(15);
  const [customUnit, setCustomUnit] = useState<Unit>('sec');
  const [dimScreen, setDimScreen] = useState(true);

  const [showingInfo, setShowingInfo] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(30);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [isHoldingEsc, setIsHoldingEsc] = useState(false);
  const [escProgress, setEscProgress] = useState(0);

  const escStartRef = useRef<number | null>(null);
  const escIntervalRef = useRef<number | null>(null);

  const rawCustomSeconds =
    customValue > 0 ? customValue * (customUnit === 'min' ? 60 : 1) : 0;
  const isCustomValid = rawCustomSeconds >= 5 && rawCustomSeconds <= 900;
  const hasDevice = lockKeyboard || lockTrackpad;
  const canStart = hasDevice && (preset !== 'Custom' || isCustomValid) && !isCleaning;

  const effectiveSeconds =
    preset === 'Custom'
      ? Math.min(900, Math.max(5, rawCustomSeconds))
      : PRESET_SECONDS[preset];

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
    };
  }, []);

  const stepCustom = (delta: number) => {
    if (customUnit === 'sec') {
      setCustomValue((v) => Math.min(900, Math.max(5, v + delta * 5)));
    } else {
      setCustomValue((v) => Math.min(15, Math.max(1, v + delta)));
    }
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
  const ringCircumference = 2 * Math.PI * 48;
  const overlayCircumference = 2 * Math.PI * 70;

  return (
    <>
      <div className="frosted-popover w-[316px] max-w-full rounded-2xl p-4.5 text-slate-100 select-none">
        {/* Popover Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xl font-bold tracking-tight text-white">Still</div>
            <div
              className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${
                isCleaning
                  ? 'border-[#A5D8FF]/45 bg-[#3D8AD1]/25 text-[#A5D8FF]'
                  : 'border-[#34D399]/38 bg-[#125C36]/35 text-[#34D399]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isCleaning ? 'bg-[#A5D8FF]' : 'bg-[#34D399]'
                }`}
              />
              <span>{isCleaning ? 'Cleaning' : 'Ready'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowingInfo((v) => !v)}
            aria-label={showingInfo ? 'Close info' : 'Open cleaning tips'}
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            {showingInfo ? <X size={16} weight="bold" /> : <Info size={18} />}
          </button>
        </div>

        <div className="my-3.5 h-px bg-white/8" />

        {/* Body switcher */}
        {showingInfo ? (
          <div className="space-y-2.5 text-left">
            <button
              type="button"
              onClick={() => setShowingInfo(false)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A5D8FF] hover:underline"
            >
              <CaretLeft size={12} weight="bold" />
              <span>Back</span>
            </button>

            <div className="rounded-xl border border-white/8 bg-white/[0.04] p-2.5">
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

            <div className="rounded-xl border border-white/8 bg-white/[0.04] p-2.5">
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

            <div className="rounded-xl border border-white/8 bg-white/[0.04] p-2.5">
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
        ) : isCleaning ? (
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
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - fractionRemaining)}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="font-mono text-2xl font-bold text-white">
                  {formatClock(remainingSeconds)}
                </span>
                <span className="text-[10.5px] text-slate-400">Remaining</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-1.5">
              <span className="rounded-full border border-[#A5D8FF]/35 bg-[#3D8AD1]/20 px-2.5 py-1 text-[10.5px] font-semibold text-[#A5D8FF]">
                {lockKeyboard ? 'Keyboard Locked' : 'Keyboard Active'}
              </span>
              <span className="rounded-full border border-[#A5D8FF]/35 bg-[#3D8AD1]/20 px-2.5 py-1 text-[10.5px] font-semibold text-[#A5D8FF]">
                {lockTrackpad ? 'Trackpad Locked' : 'Trackpad Active'}
              </span>
            </div>

            <div className="w-full space-y-1.5">
              <button
                type="button"
                onPointerDown={beginEscHold}
                onPointerUp={stopEscHold}
                onPointerLeave={stopEscHold}
                className="w-full rounded-lg border border-white/10 bg-white/[0.04] py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:bg-white/[0.08]"
              >
                {isHoldingEsc
                  ? `Keep holding Esc... ${Math.round(escProgress * 100)}%`
                  : 'Press & hold physical Esc (or hold here) for 3s'}
              </button>
              {isHoldingEsc && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#A5D8FF]"
                    style={{ width: `${Math.max(5, escProgress * 100)}%` }}
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={stopCleaning}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#A5D8FF] text-sm font-semibold text-[#0A1626] transition-transform hover:bg-[#BAE1FF] active:scale-[0.98]"
            >
              <LockSimpleOpen size={15} weight="bold" />
              <span>Stop Cleaning</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* 2-Column Bento Cards */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setLockKeyboard((v) => !v)}
                aria-pressed={lockKeyboard}
                className={`flex flex-col items-start rounded-[13px] border p-3 text-left transition-all active:scale-[0.98] ${
                  lockKeyboard
                    ? 'border-[#8FC7F5]/40 bg-[#3D4F63]/50'
                    : 'border-white/8 bg-white/[0.04] hover:bg-white/[0.06]'
                }`}
              >
                <Keyboard
                  size={22}
                  weight="regular"
                  className={lockKeyboard ? 'text-white' : 'text-slate-400'}
                />
                <span
                  className={`mt-2.5 text-sm font-bold ${
                    lockKeyboard ? 'text-white' : 'text-slate-300'
                  }`}
                >
                  Keyboard
                </span>
                <span className="text-[11.5px] text-slate-400">Keys &amp; shortcuts</span>
                <span
                  className={`mt-2.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${
                    lockKeyboard
                      ? 'border-[#8FC7F5]/42 bg-[#5694CC]/32 text-[#B8E1FF]'
                      : 'border-white/8 bg-white/[0.06] text-slate-400'
                  }`}
                >
                  {lockKeyboard ? 'Selected' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLockTrackpad((v) => !v)}
                aria-pressed={lockTrackpad}
                className={`flex flex-col items-start rounded-[13px] border p-3 text-left transition-all active:scale-[0.98] ${
                  lockTrackpad
                    ? 'border-[#8FC7F5]/40 bg-[#3D4F63]/50'
                    : 'border-white/8 bg-white/[0.04] hover:bg-white/[0.06]'
                }`}
              >
                <HandTap
                  size={22}
                  weight="regular"
                  className={lockTrackpad ? 'text-white' : 'text-slate-400'}
                />
                <span
                  className={`mt-2.5 text-sm font-bold ${
                    lockTrackpad ? 'text-white' : 'text-slate-300'
                  }`}
                >
                  Trackpad
                </span>
                <span className="text-[11.5px] text-slate-400">Gestures &amp; clicks</span>
                <span
                  className={`mt-2.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${
                    lockTrackpad
                      ? 'border-[#8FC7F5]/42 bg-[#5694CC]/32 text-[#B8E1FF]'
                      : 'border-white/8 bg-white/[0.06] text-slate-400'
                  }`}
                >
                  {lockTrackpad ? 'Selected' : 'Off'}
                </span>
              </button>
            </div>

            {/* Lock Duration */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-slate-400">
                  Lock duration
                </span>
                {preset === 'Custom' && (
                  <span
                    className={`font-mono text-[10.5px] ${
                      isCustomValid ? 'text-slate-400' : 'text-amber-400'
                    }`}
                  >
                    {isCustomValid ? '5s - 15m' : 'Enter 5s - 15m'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-5 gap-0.5 rounded-full border border-white/8 bg-white/[0.06] p-[3px]">
                {(['30s', '1m', '2m', '3m', 'Custom'] as Preset[]).map((item) => {
                  const active = preset === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPreset(item)}
                      className={`h-7 rounded-full text-[11.5px] transition-colors ${
                        active
                          ? 'bg-[#75ABDB] font-semibold text-white'
                          : 'font-medium text-slate-300 hover:text-white'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>

              {preset === 'Custom' && (
                <div className="mt-2 flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.04] px-2.5 py-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => stepCustom(-1)}
                      aria-label="Decrease duration"
                      className="flex h-6.5 w-6 items-center justify-center rounded-md bg-white/8 text-slate-200 hover:bg-white/14"
                    >
                      <Minus size={11} weight="bold" />
                    </button>
                    <label htmlFor="demo-custom-duration" className="sr-only">
                      Custom duration value
                    </label>
                    <input
                      id="demo-custom-duration"
                      type="number"
                      min={1}
                      max={900}
                      value={customValue}
                      onChange={(e) => setCustomValue(Number(e.target.value) || 0)}
                      className="h-6.5 w-13 rounded-md border border-white/14 bg-white/8 text-center font-mono text-xs font-semibold text-white focus:border-[#A5D8FF] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => stepCustom(1)}
                      aria-label="Increase duration"
                      className="flex h-6.5 w-6 items-center justify-center rounded-md bg-white/8 text-slate-200 hover:bg-white/14"
                    >
                      <Plus size={11} weight="bold" />
                    </button>
                  </div>

                  <div className="flex rounded-full border border-white/8 bg-white/[0.06] p-0.5">
                    {(['sec', 'min'] as Unit[]).map((u) => {
                      const active = customUnit === u;
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => switchUnit(u)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] ${
                            active
                              ? 'bg-[#75ABDB] font-semibold text-white'
                              : 'text-slate-400 hover:text-slate-200'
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

            {/* Dim Screen Switch */}
            <div className="flex items-center justify-between py-0.5">
              <span className="text-[13px] font-medium text-white">
                Dim Screen for Cleaning
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={dimScreen}
                aria-label="Dim Screen for Cleaning"
                onClick={() => setDimScreen((v) => !v)}
                className={`relative h-[23px] w-[40px] rounded-full p-0.5 transition-colors ${
                  dimScreen ? 'bg-[#59ABED]' : 'bg-white/16'
                }`}
              >
                <span
                  className={`block h-[19px] w-[19px] rounded-full bg-white transition-transform ${
                    dimScreen ? 'translate-x-[17px]' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              disabled={!canStart}
              onClick={startCleaning}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#A5D8FF] text-sm font-semibold text-[#0A1626] transition-all hover:bg-[#BAE1FF] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-38"
            >
              <LockSimple size={15} weight="fill" />
              <span>Start Cleaning</span>
            </button>
          </div>
        )}

        <div className="my-3.5 h-px bg-white/8" />

        {/* Popover Footer */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <GearSix size={13} />
              <span>Settings...</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Power size={13} />
              <span>Quit Still</span>
            </span>
          </div>
          <p className="text-center text-[11px] text-slate-500">
            Hold Esc for 3 seconds to emergency unlock
          </p>
        </div>
      </div>

      {/* Simulated 93% Deep Dark Dim Screen Overlay */}
      {isCleaning && dimScreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Simulated Dim Screen cleaning overlay"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#020408]/93 px-4 text-center"
        >
          <div className="relative flex h-40 w-40 items-center justify-center">
            <svg className="h-40 w-40 -rotate-90" viewBox="0 0 160 160">
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="5"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                stroke="rgba(165,216,255,0.68)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={overlayCircumference}
                strokeDashoffset={overlayCircumference * (1 - fractionRemaining)}
              />
            </svg>
            <div className="absolute flex flex-col items-center gap-1">
              <img
                src="/still-menubar-icon.svg"
                alt=""
                width={18}
                height={18}
                className="h-4.5 w-4.5 opacity-55 invert"
              />
              <span className="font-mono text-3xl font-semibold text-white/85">
                {formatClock(remainingSeconds)}
              </span>
            </div>
          </div>

          <p
            className={`mt-6 text-sm font-medium ${
              isHoldingEsc ? 'text-[#A5D8FF]' : 'text-slate-400'
            }`}
          >
            {isHoldingEsc
              ? 'Keep holding Esc to unlock...'
              : 'Hold your physical Esc key (or hold below) for 3s to unlock'}
          </p>

          <div className="mt-2.5 h-1.5 w-44 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#A5D8FF] transition-[width] duration-75"
              style={{ width: `${isHoldingEsc ? Math.max(6, escProgress * 100) : 0}%` }}
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onPointerDown={beginEscHold}
              onPointerUp={stopEscHold}
              onPointerLeave={stopEscHold}
              className="rounded-full border border-[#A5D8FF]/35 bg-[#A5D8FF]/14 px-5 py-2 text-xs font-semibold text-[#A5D8FF] transition-colors hover:bg-[#A5D8FF]/22"
            >
              Hold Esc (3s)
            </button>

            <button
              type="button"
              onClick={stopCleaning}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-white/10 px-5 py-2 text-xs font-semibold text-white/90 transition-colors hover:bg-white/16"
            >
              <LockSimpleOpen size={14} weight="bold" />
              <span>Exit Demo Overlay</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Esc HUD when Dim Screen is OFF and user holds Esc */}
      {isCleaning && !dimScreen && isHoldingEsc && (
        <div className="frosted-popover fixed bottom-10 left-1/2 z-50 flex w-60 -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2.5">
          <span className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full border border-[#A5D8FF]/45 font-mono text-[10px] font-bold text-white">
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
        </div>
      )}
    </>
  );
}
