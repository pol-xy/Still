import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { detectVisitorOS, PANEL_ITEMS, type VisitorOS } from './config/site';
import { TopNav } from './components/TopNav';
import {
  HeroPanel,
  DemoPanel,
  FeaturesPanel,
  PrivacyPanel,
  DownloadPanel,
} from './components/Panels';
import { InstallGuideModal } from './components/InstallGuideModal';

const TOTAL_PANELS = PANEL_ITEMS.length;

export function App() {
  const visitorOS = useMemo(() => detectVisitorOS(), []);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showScrollHint, setShowScrollHint] = useState(true);
  const [installModalPlatform, setInstallModalPlatform] = useState<VisitorOS | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const cleaningActiveRef = useRef(false);

  const currentXRef = useRef(0);
  const targetXRef = useRef(0);
  const maxScrollRef = useRef(0);
  const isDesktopRef = useRef(
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );

  const handleCleaningChange = useCallback((active: boolean) => {
    cleaningActiveRef.current = active;
  }, []);

  const goToPanel = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_PANELS - 1, index));
    if (isDesktopRef.current) {
      targetXRef.current = clamped * window.innerWidth;
    } else {
      const el = document.getElementById(PANEL_ITEMS[clamped].id);
      if (el) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      }
    }
  }, []);

  useEffect(() => {
    const updateBounds = () => {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const desktop = window.innerWidth >= 768 && !reducedMotion;
      isDesktopRef.current = desktop;

      maxScrollRef.current = desktop ? (TOTAL_PANELS - 1) * window.innerWidth : 0;
      targetXRef.current = Math.max(0, Math.min(targetXRef.current, maxScrollRef.current));
      currentXRef.current = Math.max(0, Math.min(currentXRef.current, maxScrollRef.current));

      if (!desktop && trackRef.current) {
        trackRef.current.style.transform = '';
      }
    };

    let rafId = 0;
    const animateScroll = () => {
      if (isDesktopRef.current && trackRef.current) {
        let cur = currentXRef.current;
        const tgt = targetXRef.current;
        cur += (tgt - cur) * 0.095;
        if (Math.abs(tgt - cur) < 0.15) cur = tgt;
        currentXRef.current = cur;

        trackRef.current.style.transform = `translate3d(${-cur}px, 0, 0)`;

        const maxScroll = maxScrollRef.current;
        const progress = maxScroll > 0 ? cur / maxScroll : 0;
        if (progressBarRef.current) {
          progressBarRef.current.style.width = `${progress * 100}%`;
        }

        const hintVisible = cur <= 40;
        setShowScrollHint((prev) => (prev === hintVisible ? prev : hintVisible));

        const idx = Math.min(
          TOTAL_PANELS - 1,
          Math.max(0, Math.round(cur / window.innerWidth)),
        );
        setActiveIndex((prev) => (prev === idx ? prev : idx));
      }
      rafId = window.requestAnimationFrame(animateScroll);
    };

    const onWheel = (e: WheelEvent) => {
      if (!isDesktopRef.current || cleaningActiveRef.current) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      targetXRef.current = Math.max(
        0,
        Math.min(maxScrollRef.current, targetXRef.current + delta * 1.15),
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isDesktopRef.current || cleaningActiveRef.current) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      const curIdx = Math.round(targetXRef.current / window.innerWidth);
      if (e.key === 'ArrowRight') {
        goToPanel(Math.min(TOTAL_PANELS - 1, curIdx + 1));
      } else if (e.key === 'ArrowLeft') {
        goToPanel(Math.max(0, curIdx - 1));
      }
    };

    let touchStartX = 0;
    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isDesktopRef.current || cleaningActiveRef.current) return;
      const dx = touchStartX - e.touches[0].clientX;
      const dy = touchStartY - e.touches[0].clientY;
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      targetXRef.current = Math.max(
        0,
        Math.min(maxScrollRef.current, targetXRef.current + delta * 1.4),
      );
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };

    window.addEventListener('resize', updateBounds);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    updateBounds();
    rafId = window.requestAnimationFrame(animateScroll);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateBounds);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [goToPanel]);

  return (
    <div className="relative min-h-[100dvh] text-slate-100 selection:bg-[#A5D8FF]/30 selection:text-white">
      {/* Ambient Background Glows */}
      <div className="ambient-orb orb-1" aria-hidden="true" />
      <div className="ambient-orb orb-2" aria-hidden="true" />

      <TopNav activeIndex={activeIndex} onJumpToPanel={goToPanel} />

      <main className="relative z-10 w-full overflow-hidden md:fixed md:inset-0 md:h-screen md:w-screen">
        <div
          ref={trackRef}
          className="flex flex-col will-change-transform md:h-screen md:w-[500vw] md:flex-row"
        >
          <HeroPanel
            visitorOS={visitorOS}
            onJumpToPanel={goToPanel}
            onDownloadClick={(platform) => setInstallModalPlatform(platform)}
          />
          <DemoPanel onCleaningChange={handleCleaningChange} />
          <FeaturesPanel />
          <PrivacyPanel />
          <DownloadPanel
            visitorOS={visitorOS}
            onDownloadClick={(platform) => setInstallModalPlatform(platform)}
          />
        </div>
      </main>

      <InstallGuideModal
        platform={installModalPlatform}
        onClose={() => setInstallModalPlatform(null)}
      />

      {/* Persistent Bottom Progress Bar & Scroll Hint */}
      <div className="pointer-events-none fixed right-0 bottom-0 left-0 z-40 hidden md:block">
        <div
          className={`mb-4 flex justify-center transition-opacity duration-500 ${
            showScrollHint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1.5 text-[11px] text-slate-300 backdrop-blur-md">
            <span>Scroll down to explore</span>
            <span className="text-[#A5D8FF]">→</span>
          </div>
        </div>
        <div className="h-[2px] w-full bg-white/[0.07]">
          <div
            ref={progressBarRef}
            className="h-full w-0 bg-gradient-to-r from-[#A5D8FF] to-sky-400 shadow-[0_0_12px_#A5D8FF]"
          />
        </div>
      </div>
    </div>
  );
}
