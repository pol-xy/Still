import { useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { detectVisitorOS, PANEL_ITEMS } from './config/site';
import { TopNav } from './components/TopNav';
import {
  HeroPanel,
  DemoPanel,
  FeaturesPanel,
  PrivacyPanel,
  DownloadPanel,
} from './components/Panels';

gsap.registerPlugin(ScrollTrigger);

export function App() {
  const visitorOS = useMemo(() => detectVisitorOS(), []);
  const [activeIndex, setActiveIndex] = useState(0);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const isHorizontalPinnedRef = useRef(false);

  useEffect(() => {
    const mm = gsap.matchMedia();

    // Desktop horizontal scrolltelling with reduced-motion opt-in
    mm.add(
      '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
      () => {
        const wrap = wrapperRef.current;
        const track = trackRef.current;
        if (!wrap || !track) return;

        isHorizontalPinnedRef.current = true;

        const lenis = new Lenis({
          lerp: 0.1,
          smoothWheel: true,
        });
        lenisRef.current = lenis;

        lenis.on('scroll', ScrollTrigger.update);
        const tickerCallback = (time: number) => {
          lenis.raf(time * 1000);
        };
        gsap.ticker.add(tickerCallback);
        gsap.ticker.lagSmoothing(0);

        const supportsCssScrollTimeline =
          typeof CSS !== 'undefined' &&
          CSS.supports('animation-timeline', 'scroll()');

        const getDistance = () => Math.max(0, track.scrollWidth - window.innerWidth);

        const tween = gsap.to(track, {
          x: () => -getDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top top',
            end: () => `+=${getDistance()}`,
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const idx = Math.min(
                PANEL_ITEMS.length - 1,
                Math.max(0, Math.round(self.progress * (PANEL_ITEMS.length - 1))),
              );
              setActiveIndex((prev) => (prev === idx ? prev : idx));

              if (!supportsCssScrollTimeline) {
                document.documentElement.style.setProperty(
                  '--scroll-progress',
                  self.progress.toFixed(4),
                );
              }
            },
          },
        });

        triggerRef.current = tween.scrollTrigger ?? null;

        return () => {
          isHorizontalPinnedRef.current = false;
          triggerRef.current = null;
          tween.kill();
          gsap.ticker.remove(tickerCallback);
          lenis.destroy();
          lenisRef.current = null;
          gsap.set(track, { clearProps: 'transform' });
        };
      },
    );

    // Mobile (<768px) or prefers-reduced-motion: vertical layout with IntersectionObserver nav tracking
    mm.add(
      '(max-width: 767px), (prefers-reduced-motion: reduce)',
      () => {
        isHorizontalPinnedRef.current = false;
        const sections = PANEL_ITEMS.map((item) =>
          document.getElementById(item.id),
        ).filter((el): el is HTMLElement => el !== null);

        const observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                const idx = PANEL_ITEMS.findIndex((p) => p.id === entry.target.id);
                if (idx !== -1) {
                  setActiveIndex(idx);
                }
              }
            }
          },
          { threshold: 0.45 },
        );

        sections.forEach((sec) => observer.observe(sec));
        return () => observer.disconnect();
      },
    );

    return () => mm.revert();
  }, []);

  const handleJumpToPanel = (index: number) => {
    const clamped = Math.max(0, Math.min(PANEL_ITEMS.length - 1, index));

    if (isHorizontalPinnedRef.current && triggerRef.current) {
      const st = triggerRef.current;
      const ratio = clamped / (PANEL_ITEMS.length - 1);
      const targetScroll = st.start + (st.end - st.start) * ratio;

      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetScroll, { duration: 0.9 });
      } else {
        window.scrollTo({ top: targetScroll, behavior: 'smooth' });
      }
      return;
    }

    const targetEl = document.getElementById(PANEL_ITEMS[clamped].id);
    if (targetEl) {
      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      targetEl.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#0A0F16] text-slate-100">
      {/* Subtle fixed ambient top glow (fixed & pointer-events-none for zero scroll repaint cost) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(165,216,255,0.09),transparent)]"
      />

      <TopNav activeIndex={activeIndex} onJumpToPanel={handleJumpToPanel} />

      <main ref={wrapperRef} className="relative z-10 overflow-x-hidden">
        <div
          ref={trackRef}
          className="flex flex-col md:w-max md:flex-row md:motion-reduce:w-full md:motion-reduce:flex-col"
        >
          <HeroPanel visitorOS={visitorOS} onJumpToPanel={handleJumpToPanel} />
          <DemoPanel />
          <FeaturesPanel />
          <PrivacyPanel />
          <DownloadPanel visitorOS={visitorOS} />
        </div>
      </main>
    </div>
  );
}
