import { useEffect, useRef, useState } from 'react';
import { WifiHigh, SlidersHorizontal } from '@phosphor-icons/react';

function formatMenuClock(): string {
  const now = new Date();
  const day = now.toLocaleDateString('en-US', { weekday: 'short' });
  const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${day} ${time}`;
}

export function TiltLogoCard() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const squircleRef = useRef<HTMLDivElement>(null);
  const [clockLabel, setClockLabel] = useState<string>(() => formatMenuClock());

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockLabel(formatMenuClock());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const wrapper = wrapperRef.current;
    const squircle = squircleRef.current;
    if (!wrapper || !squircle) return;
    const rect = wrapper.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    squircle.style.transform = `rotateY(${(x * 22).toFixed(2)}deg) rotateX(${(-y * 22).toFixed(2)}deg) scale(1.03)`;
  };

  const handleMouseLeave = () => {
    const squircle = squircleRef.current;
    if (!squircle) return;
    squircle.style.transform = 'rotateY(0deg) rotateX(0deg) scale(1)';
  };

  return (
    <div className="flex flex-col items-center justify-center gap-8">
      {/* Authentic macOS Menu Bar Strip */}
      <div className="flex w-full max-w-sm items-center justify-between rounded-xl border border-white/10 bg-black/75 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center rounded-md bg-white/15 px-2 py-1">
            <img
              src="/still-menubar-icon.svg"
              alt=""
              width={15}
              height={15}
              className="h-3.75 w-3.75 brightness-0 invert"
            />
          </div>
          <span className="text-[11px] font-medium tracking-wide text-[#A5D8FF]/90">
            Still Active
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-200">
          <WifiHigh size={14} weight="bold" />
          {/* Battery Pill */}
          <div className="flex items-center gap-0.5" aria-hidden="true">
            <div className="flex h-3 w-6 items-center rounded-[4px] border border-white/50 p-[1.5px]">
              <div className="h-full w-4 rounded-[2px] bg-emerald-400" />
            </div>
            <div className="h-1.5 w-0.5 rounded-r-sm bg-white/50" />
          </div>
          <SlidersHorizontal size={14} weight="bold" />
          <span className="tabular-nums text-[11px] font-medium">
            {clockLabel}
          </span>
        </div>
      </div>

      {/* 3D Tilt Still Squircle Logo */}
      <div
        ref={wrapperRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative flex cursor-pointer flex-col items-center p-4 sm:p-6"
        style={{ perspective: '900px' }}
      >
        <div
          ref={squircleRef}
          className="still-squircle relative mx-auto flex h-48 w-48 items-center justify-center sm:h-56 sm:w-56"
        >
          {/* Subtle Top Gloss Highlight */}
          <div className="pointer-events-none absolute inset-0 rounded-[26%] bg-gradient-to-br from-white/25 via-transparent to-transparent" />
          {/* Pause Bars + Top-Right Sparkle */}
          <svg
            className="h-28 w-28 drop-shadow-[0_10px_20px_rgba(0,0,0,0.32)] sm:h-32 sm:w-32"
            viewBox="0 0 100 100"
            fill="none"
            aria-label="Still app icon"
          >
            <rect x="26" y="25" width="17" height="52" rx="7.5" fill="url(#stillBarGrad)" />
            <rect x="54" y="25" width="17" height="52" rx="7.5" fill="url(#stillBarGrad)" />
            <path
              d="M80 12L82.5 19.5L90 22L82.5 24.5L80 32L77.5 24.5L70 22L77.5 19.5L80 12Z"
              fill="white"
              filter="url(#stillSparkleGlow)"
            />
            <defs>
              <linearGradient
                id="stillBarGrad"
                x1="26"
                y1="25"
                x2="71"
                y2="77"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#FFFFFF" />
                <stop offset="1" stopColor="#DCE8F4" />
              </linearGradient>
              <filter
                id="stillSparkleGlow"
                x="64"
                y="6"
                width="32"
                height="32"
                filterUnits="userSpaceOnUse"
              >
                <feGaussianBlur stdDeviation="1.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
          </svg>
        </div>
        <p className="mt-5 text-center text-xs tracking-wide text-slate-500">
          Move cursor to tilt · Scroll down to glide right
        </p>
      </div>
    </div>
  );
}
