import {
  AppleLogo,
  WindowsLogo,
  DownloadSimple,
  Play,
  Keyboard,
  MoonStars,
  Timer,
  ShieldCheck,
  WifiSlash,
  EyeSlash,
  Code,
  CaretDown,
  ArrowUpRight,
} from '@phosphor-icons/react';
import { SITE_LINKS, type VisitorOS } from '../config/site';
import { TiltLogoCard } from './TiltLogoCard';
import { InteractivePopoverDemo } from './InteractivePopoverDemo';

interface PanelsProps {
  visitorOS: VisitorOS;
  onJumpToPanel: (index: number) => void;
}

export function HeroPanel({ visitorOS, onJumpToPanel }: PanelsProps) {
  const isMac = visitorOS === 'macos';
  const primaryUrl = isMac ? SITE_LINKS.macosDmgUrl : SITE_LINKS.windowsExeUrl;
  const primaryLabel = isMac ? 'Download for macOS' : 'Download for Windows';

  return (
    <section
      id="panel-overview"
      className="panel-scene flex min-h-[100dvh] w-full shrink-0 items-center px-4 pt-20 pb-12 sm:px-6 md:w-screen lg:px-12"
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#A5D8FF]">
            Open-source macOS &amp; Windows utility
          </p>

          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.06]">
            Pause to clean.
            <br />
            Zero shutdowns.
          </h1>

          <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-slate-300 sm:text-lg">
            Freeze your keyboard and trackpad for a set countdown so you can wipe keys and glass without closing your work.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href={primaryUrl}
              className="inline-flex items-center gap-2 rounded-full bg-[#A5D8FF] px-6 py-3 text-sm font-semibold text-[#0A1626] transition-transform hover:bg-[#BAE1FF] active:scale-[0.98]"
            >
              {isMac ? (
                <AppleLogo size={18} weight="fill" />
              ) : (
                <WindowsLogo size={18} weight="fill" />
              )}
              <span>{primaryLabel}</span>
            </a>

            <button
              type="button"
              onClick={() => onJumpToPanel(1)}
              className="inline-flex items-center gap-2 rounded-full border border-white/14 bg-white/[0.04] px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-white/24 hover:bg-white/[0.08] active:scale-[0.98]"
            >
              <Play size={15} weight="fill" className="text-[#A5D8FF]" />
              <span>Try interactive demo</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <TiltLogoCard />
        </div>
      </div>
    </section>
  );
}

export function DemoPanel() {
  return (
    <section
      id="panel-demo"
      className="panel-scene flex min-h-[100dvh] w-full shrink-0 items-center px-4 pt-20 pb-12 sm:px-6 md:w-screen lg:px-12"
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Test the real popover right in your browser.
          </h2>
          <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-slate-300">
            Toggle Keyboard or Trackpad, choose a preset or custom timer, and launch the simulated 93% dark cleaning screen. Hold your physical Esc key for 3 seconds to trigger the emergency unlock.
          </p>

          <div className="mt-6 flex flex-wrap gap-2 text-xs text-slate-300">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
              Click cards to toggle inputs
            </span>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
              Hold physical Esc for 3s to unlock
            </span>
          </div>
        </div>

        <div className="flex justify-center lg:col-span-7">
          <div className="relative flex w-full max-w-xl items-center justify-center rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_50%_0%,rgba(165,216,255,0.14),transparent_62%)] px-4 py-8 sm:py-10">
            <InteractivePopoverDemo />
          </div>
        </div>
      </div>
    </section>
  );
}

export function FeaturesPanel() {
  return (
    <section
      id="panel-features"
      className="panel-scene flex min-h-[100dvh] w-full shrink-0 items-center px-4 pt-20 pb-12 sm:px-6 md:w-screen lg:px-12"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built around hardware edge cases, not wishful thinking.
          </h2>
        </div>

        {/* Asymmetric 4-Cell Bento Grid (7+5 top, 5+7 bottom) */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-12">
          <article className="frosted-surface relative overflow-hidden rounded-2xl p-6 md:col-span-7">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A5D8FF]/14 text-[#A5D8FF]">
                <Keyboard size={22} />
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-slate-300">
                CGEventTap + WH_KEYBOARD_LL
              </span>
            </div>
            <h3 className="mt-5 text-xl font-semibold text-white">
              Selective Input &amp; Media Key Freeze
            </h3>
            <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-slate-300">
              Lock Keyboard Only, Trackpad Only, or Both. Swallows standard typing, modifiers, MacBook top-row brightness and volume keys, Windows Start keys, clicks, scrolling, and multi-finger gestures.
            </p>
          </article>

          <article className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#05080D] p-6 md:col-span-5">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/8 text-[#A5D8FF]">
                <MoonStars size={22} />
              </span>
              <span className="font-mono text-xs text-slate-400">93% deep black</span>
            </div>
            <h3 className="mt-5 text-xl font-semibold text-white">
              Dim Screen for Smudge Contrast
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Covers every connected monitor with a near-black canvas and hides the cursor so dust and fingerprints pop immediately while keeping your laptop awake.
            </p>
          </article>

          <article className="frosted-surface rounded-2xl p-6 md:col-span-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A5D8FF]/14 text-[#A5D8FF]">
              <Timer size={22} />
            </span>
            <h3 className="mt-5 text-xl font-semibold text-white">
              Bounded Preset &amp; Custom Timers
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              One-click presets (30s, 1m, 2m, 3m) or a custom duration clamped strictly between 5 seconds and 15 minutes so an accidental indefinite lockout is impossible.
            </p>
          </article>

          <article className="rounded-2xl border border-[#A5D8FF]/24 bg-[linear-gradient(135deg,rgba(165,216,255,0.12),rgba(18,26,36,0.82))] p-6 md:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A5D8FF]/20 text-[#A5D8FF]">
                <ShieldCheck size={22} />
              </span>
              <div className="flex items-center gap-2 font-mono text-xs text-[#A5D8FF]">
                <kbd className="rounded-md border border-[#A5D8FF]/40 bg-[#0A0F16]/80 px-2.5 py-1">
                  esc
                </kbd>
                <span>Hold 3.0s</span>
              </div>
            </div>
            <h3 className="mt-5 text-xl font-semibold text-white">
              Key-Repeat-Independent Esc Failsafe
            </h3>
            <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-slate-200">
              Holding Esc for 3 seconds unlocks immediately in every mode, even when Trackpad-Only is active or OS key repeat is turned off. Closing your laptop lid or quitting Still also restores input instantly.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

export function PrivacyPanel() {
  return (
    <section
      id="panel-privacy"
      className="panel-scene flex min-h-[100dvh] w-full shrink-0 items-center px-4 pt-20 pb-12 sm:px-6 md:w-screen lg:px-12"
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        {/* Left: 3 Verb-Led Workflow Blocks */}
        <div className="space-y-5 lg:col-span-6">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Clean in seconds. Zero keystrokes recorded.
          </h2>

          <div className="space-y-3.5 pt-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4.5">
              <h3 className="text-base font-semibold text-white">
                Select devices from the menu bar or tray
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Freeze your keyboard, trackpad, or both depending on whether you are wiping keys, palm rests, or display glass.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4.5">
              <h3 className="text-base font-semibold text-white">
                Wipe against a high-contrast dark screen
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Still prevents idle display sleep during your timer so smudges stay visible without touching power settings.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4.5">
              <h3 className="text-base font-semibold text-white">
                Resume work automatically
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Input hooks detach cleanly when the countdown reaches zero, or early whenever you hold Esc for 3 seconds.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Zero-Trust Privacy Card */}
        <div className="lg:col-span-6">
          <div className="frosted-surface rounded-2xl p-7 sm:p-8">
            <h3 className="text-2xl font-bold text-white">
              Zero-Trust Input Architecture
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              Any utility that intercepts keyboard events deserves scrutiny. Still contains zero networking code and discards intercepted events in memory without inspecting characters.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="rounded-xl border border-white/8 bg-[#0A0F16]/70 p-4">
                <WifiSlash size={20} className="text-[#A5D8FF]" />
                <div className="mt-2.5 text-sm font-semibold text-white">100% Offline</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  No analytics SDKs, update pings, crash reporters, or outbound sockets.
                </p>
              </div>

              <div className="rounded-xl border border-white/8 bg-[#0A0F16]/70 p-4">
                <EyeSlash size={20} className="text-[#A5D8FF]" />
                <div className="mt-2.5 text-sm font-semibold text-white">No Keystrokes Logged</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Only keyCode 53 / VK_ESCAPE is checked for the 3s unlock before dropping blocked events.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/10 pt-5 text-xs">
              <a
                href={SITE_LINKS.macosSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#A5D8FF] hover:underline"
              >
                <Code size={15} />
                <span>Inspect macOS InputBlocker.swift</span>
                <ArrowUpRight size={13} />
              </a>

              <a
                href={SITE_LINKS.windowsSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#A5D8FF] hover:underline"
              >
                <Code size={15} />
                <span>Inspect Windows InputBlocker.cs</span>
                <ArrowUpRight size={13} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DownloadPanel({ visitorOS }: { visitorOS: VisitorOS }) {
  const isMac = visitorOS === 'macos';

  return (
    <section
      id="panel-download"
      className="panel-scene flex min-h-[100dvh] w-full shrink-0 items-center px-4 pt-20 pb-12 sm:px-6 md:w-screen lg:px-12"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Download Still. Free &amp; MIT Open Source.
            </h2>
            <p className="mt-2 text-base text-slate-300">
              Native binaries served directly from GitHub Releases with SHA-256 checksums.
            </p>
          </div>

          <a
            href={SITE_LINKS.latestReleaseUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A5D8FF] hover:underline"
          >
            <span>View release notes</span>
            <ArrowUpRight size={15} />
          </a>
        </div>

        {/* Side-by-side OS Cards */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* macOS Card */}
          <div
            className={`frosted-surface flex flex-col justify-between rounded-2xl p-6 sm:p-7 ${
              isMac ? 'ring-1 ring-[#A5D8FF]/45' : ''
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/8 text-white">
                  <AppleLogo size={24} weight="fill" />
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-slate-300">
                  macOS 14.0+ Universal
                </span>
              </div>

              <h3 className="mt-5 text-2xl font-bold text-white">Still for macOS</h3>
              <p className="mt-1.5 text-sm text-slate-300">
                Native Swift 6 &amp; SwiftUI menu bar agent for Apple Silicon and Intel MacBooks. Zero dependencies.
              </p>

              <a
                href={SITE_LINKS.macosDmgUrl}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#A5D8FF] px-5 py-3 text-sm font-semibold text-[#0A1626] transition-transform hover:bg-[#BAE1FF] active:scale-[0.98]"
              >
                <DownloadSimple size={17} weight="bold" />
                <span>Download Still-macOS.dmg</span>
              </a>
            </div>

            <div className="setup-accordion mt-5 border-t border-white/10 pt-4">
              <details>
                <summary className="text-xs font-medium text-slate-300 hover:text-white">
                  <CaretDown size={13} weight="bold" className="accordion-chevron shrink-0 text-[#A5D8FF]" />
                  <span>First-run Gatekeeper &amp; Accessibility steps</span>
                </summary>
                <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-400">
                  <li>Drag Still.app into Applications and open it once.</li>
                  <li>
                    Because open-source builds are unsigned, open System Settings &gt; Privacy &amp; Security and click Open Anyway.
                  </li>
                  <li>
                    Click Still in your menu bar, select Grant Access, and enable Still under Accessibility.
                  </li>
                </ol>
              </details>
            </div>
          </div>

          {/* Windows Card */}
          <div
            className={`frosted-surface flex flex-col justify-between rounded-2xl p-6 sm:p-7 ${
              !isMac ? 'ring-1 ring-[#A5D8FF]/45' : ''
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/8 text-white">
                  <WindowsLogo size={24} weight="fill" />
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-slate-300">
                  Windows 10 / 11 x64
                </span>
              </div>

              <h3 className="mt-5 text-2xl font-bold text-white">Still for Windows</h3>
              <p className="mt-1.5 text-sm text-slate-300">
                Standalone single-file .NET 8 WPF system tray utility with Win32 low-level input hooks. No runtime install required.
              </p>

              <a
                href={SITE_LINKS.windowsExeUrl}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#A5D8FF] px-5 py-3 text-sm font-semibold text-[#0A1626] transition-transform hover:bg-[#BAE1FF] active:scale-[0.98]"
              >
                <DownloadSimple size={17} weight="bold" />
                <span>Download Still-Windows-x64.exe</span>
              </a>
            </div>

            <div className="setup-accordion mt-5 border-t border-white/10 pt-4">
              <details>
                <summary className="text-xs font-medium text-slate-300 hover:text-white">
                  <CaretDown size={13} weight="bold" className="accordion-chevron shrink-0 text-[#A5D8FF]" />
                  <span>First-run Windows SmartScreen steps</span>
                </summary>
                <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-slate-400">
                  <li>Launch Still-Windows-x64.exe.</li>
                  <li>
                    If Windows SmartScreen appears on first run, click More info and choose Run anyway.
                  </li>
                  <li>
                    Click the Still pause-sparkle icon in your taskbar system tray whenever you want to wipe your laptop.
                  </li>
                </ol>
              </details>
            </div>
          </div>
        </div>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-5 text-xs text-slate-500">
          <span>Still - Open-source laptop cleaning utility (MIT License)</span>
          <a
            href={SITE_LINKS.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="text-slate-400 hover:text-white"
          >
            GitHub Repository
          </a>
        </footer>
      </div>
    </section>
  );
}
