import { useState, type PointerEvent } from 'react';
import { GithubLogo, DownloadSimple } from '@phosphor-icons/react';
import { PANEL_ITEMS, SITE_LINKS } from '../config/site';

interface TopNavProps {
  activeIndex: number;
  onJumpToPanel: (index: number) => void;
}

export function TopNav({ activeIndex, onJumpToPanel }: TopNavProps) {
  const [burstId, setBurstId] = useState(0);
  const [rippleId, setRippleId] = useState(0);

  const handleUpvotePointerEnter = (e: PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'touch') {
      setBurstId((id) => id + 1);
    }
  };

  const handleUpvoteClick = () => {
    setBurstId((id) => id + 1);
    setRippleId((id) => id + 1);
  };

  return (
    <header className="fixed top-4 left-1/2 z-40 w-[94%] max-w-5xl -translate-x-1/2">
      <nav
        aria-label="Primary"
        className="glass-nav flex items-center justify-between rounded-2xl px-4 py-2.5 sm:px-5"
      >
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => onJumpToPanel(0)}
          className="group flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A5D8FF] rounded-lg"
        >
          <img
            src="/favicon.svg"
            alt="Still logo"
            width={32}
            height={32}
            className="h-8 w-8 rounded-[8px] shadow-md"
          />
          <span className="text-[15px] font-semibold tracking-tight text-white">
            Still
          </span>
        </button>

        {/* Center Navigation Pills */}
        <div className="hidden items-center gap-1 rounded-full border border-white/[0.06] bg-white/[0.03] p-1 md:flex">
          {PANEL_ITEMS.map((item, idx) => {
            const isActive = activeIndex === idx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onJumpToPanel(idx)}
                aria-current={isActive ? 'step' : undefined}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.id === 'panel-demo' ? 'Interactive Demo' : item.label}
              </button>
            );
          })}
        </div>

        {/* Right Actions: Upvote + GitHub + Get Still */}
        <div className="flex items-center gap-2">
          <a
            href={SITE_LINKS.upvoteUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Upvote Still on AppBuildersPH"
            onPointerEnter={handleUpvotePointerEnter}
            onClick={handleUpvoteClick}
            className="upvote-pill group inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white"
          >
            <span className="relative inline-flex h-[15px] w-[15px] items-center justify-center overflow-visible">
              <svg
                key={`tri-${burstId}`}
                viewBox="0 0 16 16"
                width={13}
                height={13}
                aria-hidden="true"
                className={`upvote-triangle text-[#34D399] ${
                  burstId > 0 ? 'upvote-triangle--burst' : ''
                }`}
              >
                <path
                  fill="currentColor"
                  d="M7.15 3.1a1 1 0 0 1 1.7 0l5.05 8.15A1 1 0 0 1 13.05 12.75H2.95a1 1 0 0 1-.85-1.5L7.15 3.1Z"
                />
              </svg>
              {burstId > 0 && (
                <span key={`sparks-${burstId}`} className="pointer-events-none absolute inset-0" aria-hidden="true">
                  <span className="upvote-spark upvote-spark--1" />
                  <span className="upvote-spark upvote-spark--2" />
                  <span className="upvote-spark upvote-spark--3" />
                  <span className="upvote-spark upvote-spark--4" />
                </span>
              )}
              {rippleId > 0 && (
                <span key={`ripple-${rippleId}`} className="upvote-ripple" aria-hidden="true" />
              )}
            </span>
            <span className="hidden sm:inline">Upvote</span>
          </a>

          <a
            href={SITE_LINKS.repoUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Still on GitHub"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.08]"
          >
            <GithubLogo size={15} weight="regular" aria-hidden="true" />
            <span className="hidden sm:inline">GitHub</span>
          </a>

          <button
            type="button"
            onClick={() => onJumpToPanel(4)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#A5D8FF] px-3.5 py-1.5 text-xs font-semibold text-[#0B131E] shadow-[0_0_20px_rgba(165,216,255,0.28)] transition-all hover:bg-[#8CC8FF] active:scale-95"
          >
            <DownloadSimple size={14} weight="bold" aria-hidden="true" />
            <span>Get Still</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
