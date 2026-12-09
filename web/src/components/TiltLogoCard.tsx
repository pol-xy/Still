import { useRef } from 'react';
import { WifiHigh, BatteryFull, SlidersHorizontal } from '@phosphor-icons/react';

export function TiltLogoCard() {
  const cardRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--rx', `${(-ny * 14).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(nx * 14).toFixed(2)}deg`);
    });
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  return (
    <div className="flex flex-col items-center gap-6 lg:items-end">
      {/* Authentic macOS Menu Bar Preview Strip */}
      <div className="frosted-surface flex w-full max-w-md items-center justify-between rounded-full px-4 py-2 text-xs text-slate-200">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#A5D8FF]/18 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#A5D8FF] ring-1 ring-[#A5D8FF]/35">
            <img
              src="/still-menubar-icon.svg"
              alt=""
              width={13}
              height={13}
              className="h-3.25 w-3.25 brightness-200 invert"
            />
            <span>45s</span>
          </span>
          <span className="text-[11px] text-slate-400">Cleaning active</span>
        </div>

        <div className="flex items-center gap-3 text-slate-300">
          <WifiHigh size={14} weight="bold" />
          <BatteryFull size={16} weight="fill" />
          <SlidersHorizontal size={14} weight="bold" />
          <span className="font-medium text-slate-200">Wed 2:00 PM</span>
        </div>
      </div>

      {/* 3D-Tilt Still Squircle Showcase */}
      <div
        className="tilt-stage w-full max-w-md"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div
          ref={cardRef}
          className="tilt-card frosted-surface relative flex flex-col items-center justify-center overflow-hidden rounded-2xl p-8 sm:p-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 h-56 w-56 rounded-full bg-[#A5D8FF]/12 blur-3xl"
          />

          <img
            src="/still-app-icon.png"
            alt="Still frosted slate-blue squircle app icon"
            width={196}
            height={196}
            fetchPriority="high"
            className="h-40 w-40 select-none drop-shadow-[0_22px_36px_rgba(3,7,16,0.65)] sm:h-44 sm:w-44"
          />

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px]">
              macOS 14+ Universal
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px]">
              Windows 10/11 x64
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
