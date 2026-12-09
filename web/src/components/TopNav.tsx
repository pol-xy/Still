import { GithubLogo, DownloadSimple } from '@phosphor-icons/react';
import { PANEL_ITEMS, SITE_LINKS } from '../config/site';

interface TopNavProps {
  activeIndex: number;
  onJumpToPanel: (index: number) => void;
}

export function TopNav({ activeIndex, onJumpToPanel }: TopNavProps) {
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
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-gradient-to-br from-[#9BB3C9] via-[#4C6178] to-[#223042] shadow-inner">
            <img
              src="/still-menubar-icon.svg"
              alt=""
              width={15}
              height={15}
              className="h-3.75 w-3.75 brightness-0 invert"
            />
          </div>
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

        {/* Right Actions: GitHub + Get Still */}
        <div className="flex items-center gap-2">
          <a
            href={SITE_LINKS.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.08]"
          >
            <GithubLogo size={15} weight="regular" />
            <span className="hidden sm:inline">GitHub</span>
          </a>

          <button
            type="button"
            onClick={() => onJumpToPanel(4)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#A5D8FF] px-3.5 py-1.5 text-xs font-semibold text-[#0B131E] shadow-[0_0_20px_rgba(165,216,255,0.28)] transition-all hover:bg-[#8CC8FF] active:scale-95"
          >
            <DownloadSimple size={14} weight="bold" />
            <span>Get Still</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
