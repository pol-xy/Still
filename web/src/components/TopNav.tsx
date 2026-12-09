import { GithubLogo, DownloadSimple } from '@phosphor-icons/react';
import { PANEL_ITEMS, SITE_LINKS } from '../config/site';

interface TopNavProps {
  activeIndex: number;
  onJumpToPanel: (index: number) => void;
}

export function TopNav({ activeIndex, onJumpToPanel }: TopNavProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-white/8 bg-[#0A0F16]/80 backdrop-blur-xl">
      <div
        id="scroll-progress-bar"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#A5D8FF]"
      />

      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onJumpToPanel(0)}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A5D8FF]"
        >
          <img
            src="/still-app-icon.png"
            alt="Still app icon"
            width={30}
            height={30}
            className="h-7.5 w-7.5 rounded-[7px]"
          />
          <span className="text-base font-semibold tracking-tight text-white">
            Still
          </span>
        </button>

        <nav aria-label="Page sections" className="hidden items-center gap-1 md:flex">
          {PANEL_ITEMS.map((item, idx) => {
            const isActive = activeIndex === idx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onJumpToPanel(idx)}
                aria-current={isActive ? 'step' : undefined}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A5D8FF] ${
                  isActive
                    ? 'bg-[#A5D8FF]/16 text-[#A5D8FF]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <a
            href={SITE_LINKS.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A5D8FF]"
          >
            <GithubLogo size={15} weight="regular" />
            <span className="hidden sm:inline">GitHub</span>
          </a>

          <button
            type="button"
            onClick={() => onJumpToPanel(4)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#A5D8FF] px-3.5 py-1.5 text-xs font-semibold text-[#0A1626] transition-transform hover:bg-[#BAE1FF] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A5D8FF]"
          >
            <DownloadSimple size={14} weight="bold" />
            <span>Get Still</span>
          </button>
        </div>
      </div>
    </header>
  );
}
