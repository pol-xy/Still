import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AppleLogo,
  WindowsLogo,
  Keyboard,
  Moon,
  Clock,
  ShieldCheck,
  CaretDown,
  ArrowUpRight,
  Check,
  X,
} from '@phosphor-icons/react';
import { SITE_LINKS, type VisitorOS } from '../config/site';
import { TiltLogoCard } from './TiltLogoCard';
import { InteractivePopoverDemo } from './InteractivePopoverDemo';

interface HeroPanelProps {
  visitorOS: VisitorOS;
  onJumpToPanel: (index: number) => void;
  onMacDownloadClick?: () => void;
}

export function HeroPanel({ visitorOS, onJumpToPanel, onMacDownloadClick }: HeroPanelProps) {
  const isMac = visitorOS === 'macos';
  const primaryUrl = isMac ? SITE_LINKS.macosDmgUrl : SITE_LINKS.windowsExeUrl;
  const primaryLabel = isMac ? 'Download for macOS' : 'Download for Windows';

  return (
    <section
      id="panel-overview"
      className="relative flex min-h-[100dvh] w-full shrink-0 items-center justify-center px-5 pt-24 pb-16 md:h-screen md:w-screen md:px-16 md:pt-22 md:pb-14"
    >
      <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Copy & CTAs */}
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span>macOS 14+ &amp; Windows 10/11 Open Source</span>
          </div>

          <h1 className="text-4xl leading-[1.06] font-bold tracking-[-0.035em] text-white sm:text-5xl lg:text-[64px]">
            Wipe your laptop
            <br />
            <span className="bg-gradient-to-r from-white via-[#A5D8FF] to-sky-300 bg-clip-text text-transparent">
              without shutting down.
            </span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
            <strong className="font-medium text-slate-200">Still</strong> lives quietly in your menu bar and temporarily freezes your keyboard and trackpad—so you can wipe away dust, smudges, and fingerprints without triggering a single keystroke or click.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <a
              href={primaryUrl}
              onClick={() => {
                if (isMac) onMacDownloadClick?.();
              }}
              className="inline-flex items-center gap-2.5 rounded-2xl bg-[#A5D8FF] px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_12px_35px_rgba(165,216,255,0.28)] transition-all hover:bg-[#8CC8FF] active:scale-[0.98] sm:text-[15px]"
            >
              {isMac ? (
                <AppleLogo size={17} weight="fill" />
              ) : (
                <WindowsLogo size={17} weight="fill" />
              )}
              <span>{primaryLabel}</span>
            </a>

            <button
              type="button"
              onClick={() => onJumpToPanel(1)}
              className="glass-card inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-medium text-slate-300 hover:text-white"
            >
              <span>Interactive Demo</span>
              <span className="text-[#A5D8FF]">→</span>
            </button>
          </div>

          <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Free &amp; lightweight native utility</span>
            <span>•</span>
            <span>Apple Silicon, Intel &amp; Win x64</span>
            <span>•</span>
            <span>MIT License</span>
          </p>
        </div>

        {/* Right Column: macOS Menu Bar Strip + 3D Floating App Icon */}
        <div className="lg:col-span-5">
          <TiltLogoCard />
        </div>
      </div>
    </section>
  );
}

interface DemoPanelProps {
  onCleaningChange: (active: boolean) => void;
}

export function DemoPanel({ onCleaningChange }: DemoPanelProps) {
  return (
    <section
      id="panel-demo"
      className="relative flex min-h-[100dvh] w-full shrink-0 items-center justify-center px-5 pt-24 pb-16 md:h-screen md:w-screen md:px-16 md:pt-22 md:pb-14"
    >
      <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Editorial Copy */}
        <div className="space-y-5 lg:col-span-5">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A5D8FF]">
            Interactive Demo
          </span>
          <h2 className="text-3xl leading-tight font-bold tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
            Try the real interface right here.
          </h2>
          <p className="text-base leading-relaxed text-slate-400">
            Built to feel like macOS Control Center. Toggle your keyboard or trackpad independently, pick a preset or custom timer, and hit{' '}
            <strong className="font-medium text-slate-200">Start Cleaning</strong> to preview the live cleaning overlay.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#A5D8FF]/15 text-xs font-bold text-[#A5D8FF]">
                1
              </span>
              <span>
                Click the <strong>Keyboard</strong> or <strong>Trackpad</strong> Bento cards
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#A5D8FF]/15 text-xs font-bold text-[#A5D8FF]">
                2
              </span>
              <span>
                Choose a duration or tap <strong>Custom</strong>
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-300">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#A5D8FF]/15 text-xs font-bold text-[#A5D8FF]">
                3
              </span>
              <span>
                Press <strong>Start Cleaning</strong> to test the live countdown
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Faithful Replica of the Real Still Popover */}
        <div className="flex justify-center lg:col-span-7">
          <InteractivePopoverDemo onCleaningChange={onCleaningChange} />
        </div>
      </div>
    </section>
  );
}

export function FeaturesPanel() {
  return (
    <section
      id="panel-features"
      className="relative flex min-h-[100dvh] w-full shrink-0 items-center justify-center px-5 pt-24 pb-16 md:h-screen md:w-screen md:px-16 md:pt-22 md:pb-14"
    >
      <div className="relative z-10 mx-auto w-full max-w-6xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A5D8FF]">
              Crafted for Clarity
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
              Everything you need. Nothing you don’t.
            </h2>
          </div>
          <p className="max-w-xs text-sm text-slate-400">
            Engineered as a calm, native utility with built-in safeguards at every step.
          </p>
        </div>

        {/* Asymmetric 2x2 Control Center Bento Grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Card 1: Selective Input Lock (7 cols) */}
          <div className="glass-card flex min-h-[210px] flex-col justify-between rounded-3xl p-7 md:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#A5D8FF]/25 bg-[#A5D8FF]/15 text-[#A5D8FF]">
                <Keyboard size={21} />
              </div>
              <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-slate-300">
                Keyboard • Trackpad • Both
              </span>
            </div>
            <div>
              <h3 className="mb-2 text-xl font-semibold text-white">Selective Input Lock</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Lock only your keyboard while keeping your trackpad active, freeze just the trackpad, or lock both together—blocking keys, top-row media controls, clicks, and multi-finger gestures.
              </p>
            </div>
          </div>

          {/* Card 2: Dim Screen for Cleaning (5 cols) */}
          <div className="glass-card flex min-h-[210px] flex-col justify-between rounded-3xl p-7 md:col-span-5">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-sky-300/25 bg-sky-400/15 text-sky-300">
              <Moon size={21} />
            </div>
            <div>
              <h3 className="mb-2 text-xl font-semibold text-white">Dim Screen for Cleaning</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Drops a sleek, near-black curtain across all connected displays and hides the cursor so dust and fingerprints pop out instantly.
              </p>
            </div>
          </div>

          {/* Card 3: Custom Timers (5 cols) */}
          <div className="glass-card flex min-h-[210px] flex-col justify-between rounded-3xl p-7 md:col-span-5">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-300/25 bg-indigo-400/15 text-indigo-300">
              <Clock size={21} />
            </div>
            <div>
              <h3 className="mb-2 text-xl font-semibold text-white">Preset &amp; Custom Timers</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Jump in with 30s, 1m, 2m, or 3m presets—or dial in any custom duration safely clamped between 5 seconds and 15 minutes.
              </p>
            </div>
          </div>

          {/* Card 4: 3-Second Esc Failsafe (7 cols) */}
          <div className="glass-card flex min-h-[210px] flex-col justify-between rounded-3xl p-7 md:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-300/25 bg-emerald-400/15 text-emerald-300">
                <ShieldCheck size={21} />
              </div>
              <kbd className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-xs text-white">
                Hold Esc • 3s
              </kbd>
            </div>
            <div>
              <h3 className="mb-2 text-xl font-semibold text-white">3-Second Esc Failsafe</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                Never worry about getting locked out. Holding{' '}
                <strong className="text-slate-200">Esc</strong> for 3 seconds works in every mode (even with OS key repeat off), and closing the lid or quitting Still restores input instantly.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PrivacyPanel() {
  return (
    <section
      id="panel-privacy"
      className="relative flex min-h-[100dvh] w-full shrink-0 items-center justify-center px-5 pt-24 pb-16 md:h-screen md:w-screen md:px-16 md:pt-22 md:pb-14"
    >
      <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: 3-Step Flow */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A5D8FF]">
              Effortless Workflow
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
              Clean in seconds.
              <br />
              Right back to work.
            </h2>
          </div>

          <div className="space-y-4">
            <div className="glass-card flex items-start gap-4 rounded-2xl p-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A5D8FF]/15 text-sm font-bold text-[#A5D8FF]">
                01
              </div>
              <div>
                <h4 className="text-base font-semibold text-white">
                  Click Still in your menu bar or tray
                </h4>
                <p className="mt-1 text-sm text-slate-400">
                  Select Keyboard, Trackpad, or both, and pick how long you need.
                </p>
              </div>
            </div>

            <div className="glass-card flex items-start gap-4 rounded-2xl p-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A5D8FF]/15 text-sm font-bold text-[#A5D8FF]">
                02
              </div>
              <div>
                <h4 className="text-base font-semibold text-white">
                  Wipe your screen &amp; keys freely
                </h4>
                <p className="mt-1 text-sm text-slate-400">
                  Every accidental press, shortcut, and swipe is silently swallowed while your Mac stays awake.
                </p>
              </div>
            </div>

            <div className="glass-card flex items-start gap-4 rounded-2xl p-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A5D8FF]/15 text-sm font-bold text-[#A5D8FF]">
                03
              </div>
              <div>
                <h4 className="text-base font-semibold text-white">
                  Auto-unlocks when time’s up
                </h4>
                <p className="mt-1 text-sm text-slate-400">
                  Your workspace is untouched—zero restarts, zero reopened tabs.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Privacy by Design Card */}
        <div className="lg:col-span-6">
          <div className="glass-card relative overflow-hidden rounded-[28px] border-emerald-400/20 p-8">
            <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" />

            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
              <ShieldCheck size={14} weight="bold" />
              <span>Privacy by Design</span>
            </div>

            <h3 className="mb-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Zero keystrokes logged. Ever.
            </h3>
            <p className="mb-6 text-sm leading-relaxed text-slate-400">
              Because Still pauses input at the OS level, it requests Accessibility permission on macOS. We built Still with radical transparency so you can audit every line of code.
            </p>

            <ul className="space-y-3.5">
              <li className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                  <Check size={12} weight="bold" />
                </span>
                <span>
                  <strong>100% Offline</strong> — No internet connection or background servers
                </span>
              </li>
              <li className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                  <Check size={12} weight="bold" />
                </span>
                <span>
                  <strong>Zero Telemetry</strong> — No analytics, tracking, or crash uploads
                </span>
              </li>
              <li className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                  <Check size={12} weight="bold" />
                </span>
                <span>
                  <strong>No Keystroke Recording</strong> — Events are dropped immediately in memory
                </span>
              </li>
              <li className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                  <Check size={12} weight="bold" />
                </span>
                <span>
                  <strong>Open Source &amp; Auditable</strong> — Inspect{' '}
                  <a
                    href={SITE_LINKS.macosSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#A5D8FF] underline decoration-[#A5D8FF]/40 underline-offset-2 hover:decoration-[#A5D8FF]"
                  >
                    macOS
                  </a>{' '}
                  &amp;{' '}
                  <a
                    href={SITE_LINKS.windowsSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#A5D8FF] underline decoration-[#A5D8FF]/40 underline-offset-2 hover:decoration-[#A5D8FF]"
                  >
                    Windows
                  </a>{' '}
                  source on GitHub
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DownloadPanel({
  visitorOS,
  onMacDownloadClick,
}: {
  visitorOS: VisitorOS;
  onMacDownloadClick?: () => void;
}) {
  const isMac = visitorOS === 'macos';

  return (
    <section
      id="panel-download"
      className="relative flex min-h-[100dvh] w-full shrink-0 items-center justify-center px-5 pt-24 pb-16 md:h-screen md:w-screen md:px-16 md:pt-22 md:pb-14"
    >
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-between">
        <div className="mx-auto mb-9 max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A5D8FF]">
            Get Still
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl lg:text-5xl">
            Built for macOS &amp; Windows.
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Download native builds directly from GitHub Releases, or inspect the full source code.
          </p>
        </div>

        {/* 2 Platform Cards */}
        <div className="mx-auto mb-8 grid w-full max-w-3xl grid-cols-1 gap-6 md:grid-cols-2">
          {/* macOS Card */}
          <div
            className={`glass-card flex flex-col justify-between rounded-3xl p-6 ${
              isMac ? 'border-[#A5D8FF]/35 bg-[#A5D8FF]/[0.06]' : ''
            }`}
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#A5D8FF]/20 text-[#A5D8FF]">
                  <AppleLogo size={21} weight="fill" />
                </div>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                  macOS 14+ Universal
                </span>
              </div>
              <h3 className="text-xl font-bold text-white">macOS</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Native Swift 6 &amp; SwiftUI menu bar app. Supports Apple Silicon &amp; Intel on macOS 14+.
              </p>
            </div>

            <div className="mt-5 space-y-3">
              <a
                href={SITE_LINKS.macosDmgUrl}
                onClick={() => onMacDownloadClick?.()}
                className="block w-full rounded-xl bg-[#A5D8FF] py-3 text-center text-sm font-semibold text-slate-950 transition-all hover:bg-[#8CC8FF] active:scale-[0.98]"
              >
                Download Still-macOS.dmg
              </a>

              <div className="setup-accordion border-t border-white/10 pt-3">
                <details open>
                  <summary className="text-[11.5px] font-medium text-slate-300 hover:text-white">
                    <CaretDown size={12} weight="bold" className="accordion-chevron shrink-0 text-[#A5D8FF]" />
                    <span>First-run Gatekeeper &amp; Accessibility setup</span>
                  </summary>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-slate-400">
                    <li>Drag Still.app to Applications and open it once.</li>
                    <li>
                      If macOS shows &ldquo;Still Not Opened&rdquo;, click{' '}
                      <strong className="text-slate-200">Done</strong> (not Move to Trash), then go to{' '}
                      <strong className="text-slate-200">System Settings → Privacy &amp; Security → Open Anyway</strong>.
                    </li>
                    <li>Enable Still under Privacy &amp; Security → Accessibility.</li>
                  </ol>
                </details>
              </div>
            </div>
          </div>

          {/* Windows Card */}
          <div
            className={`glass-card flex flex-col justify-between rounded-3xl p-6 ${
              !isMac ? 'border-[#A5D8FF]/35 bg-[#A5D8FF]/[0.06]' : ''
            }`}
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.08] text-slate-200">
                  <WindowsLogo size={21} weight="fill" />
                </div>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                  Windows 10 / 11 x64
                </span>
              </div>
              <h3 className="text-xl font-bold text-white">Windows</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Standalone single-file .NET 8 WPF system tray utility with Win32 low-level hooks.
              </p>
            </div>

            <div className="mt-5 space-y-3">
              <a
                href={SITE_LINKS.windowsExeUrl}
                className="block w-full rounded-xl bg-[#A5D8FF] py-3 text-center text-sm font-semibold text-slate-950 transition-all hover:bg-[#8CC8FF] active:scale-[0.98]"
              >
                Download Still-Windows-x64.exe
              </a>

              <div className="setup-accordion border-t border-white/10 pt-3">
                <details>
                  <summary className="text-[11.5px] font-medium text-slate-300 hover:text-white">
                    <CaretDown size={12} weight="bold" className="accordion-chevron shrink-0 text-[#A5D8FF]" />
                    <span>Windows SmartScreen note</span>
                  </summary>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-slate-400">
                    <li>Run Still-Windows-x64.exe (no .NET install needed).</li>
                    <li>If SmartScreen appears, click More info → Run anyway.</li>
                    <li>Click the Still icon in the taskbar tray to start cleaning.</li>
                  </ol>
                </details>
              </div>
            </div>
          </div>
        </div>

        {/* Minimal Footer */}
        <footer className="flex flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-xs text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">Still</span>
            <span>•</span>
            <span>Pause to Clean.</span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={SITE_LINKS.latestReleaseUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-slate-400 hover:text-[#A5D8FF]"
            >
              <span>Release Notes</span>
              <ArrowUpRight size={12} />
            </a>
            <a
              href={SITE_LINKS.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-slate-400 hover:text-[#A5D8FF]"
            >
              <span>GitHub (MIT)</span>
              <ArrowUpRight size={12} />
            </a>
          </div>
        </footer>
      </div>
    </section>
  );
}

export function MacFirstRunGuideModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mac-setup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="absolute inset-0 bg-[#04070C]/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="still-popover relative z-10 w-full max-w-md rounded-3xl p-6 text-left">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#A5D8FF]/18 text-[#A5D8FF]">
              <AppleLogo size={20} weight="fill" />
            </div>
            <div>
              <h3 id="mac-setup-title" className="text-lg font-bold text-white">
                Downloading Still for macOS
              </h3>
              <p className="text-xs text-slate-400">
                1-minute first-run setup for unsigned open-source builds
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X size={15} weight="bold" />
          </button>
        </div>

        <ol className="mt-5 space-y-3 text-xs leading-relaxed text-slate-300">
          <li className="rounded-xl border border-white/8 bg-white/[0.04] p-3">
            <strong className="text-white">1. Install &amp; open once:</strong>{' '}
            Open <code className="font-mono text-[#A5D8FF]">Still-macOS.dmg</code>, drag{' '}
            <strong className="text-white">Still.app</strong> into{' '}
            <strong className="text-white">Applications</strong>, and double-click it.
          </li>
          <li className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3">
            <strong className="text-amber-200">
              2. When macOS says &ldquo;Still Not Opened&rdquo;:
            </strong>{' '}
            Click <strong className="text-white">Done</strong> (do <em>not</em> click Move to Trash). Then open{' '}
            <strong className="text-white">
              System Settings → Privacy &amp; Security
            </strong>
            , scroll down, and click{' '}
            <strong className="text-white">Open Anyway</strong>.
          </li>
          <li className="rounded-xl border border-white/8 bg-white/[0.04] p-3">
            <strong className="text-white">3. Enable Accessibility:</strong>{' '}
            Click the Still pause icon in your top-right menu bar, click{' '}
            <strong className="text-white">Grant Access…</strong>, and toggle Still ON.
          </li>
        </ol>

        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText('open "x-apple.systempreferences:com.apple.preference.security?Privacy_Security"');
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            }}
            className="text-[11px] font-medium text-slate-400 hover:text-[#A5D8FF]"
          >
            {copied ? 'Copied Settings command!' : 'Copy Settings shortcut'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#A5D8FF] px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-[#8CC8FF]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
