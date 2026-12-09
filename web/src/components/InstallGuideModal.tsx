import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  FolderSimple,
  ShieldCheck,
  Sliders,
  CaretRight,
  DownloadSimple,
  FileArrowDown,
  AppWindow,
} from '@phosphor-icons/react';
import { SITE_LINKS, type VisitorOS } from '../config/site';

interface InstallGuideModalProps {
  platform: VisitorOS | null;
  onClose: () => void;
}

export function InstallGuideModal({ platform, onClose }: InstallGuideModalProps) {
  useEffect(() => {
    if (!platform) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [platform, onClose]);

  if (!platform) return null;

  const isMac = platform === 'macos';
  const downloadUrl = isMac ? SITE_LINKS.macosDmgUrl : SITE_LINKS.windowsExeUrl;
  const fileName = isMac ? 'Still-macOS.dmg' : 'Still-Windows-x64.exe';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Dimmed Backdrop */}
      <div
        className="absolute inset-0 bg-[#04070C]/80 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Frosted Sheet */}
      <div className="still-popover relative z-10 w-full max-w-[468px] overflow-hidden rounded-[28px] p-6 text-left sm:p-7">
        {/* Subtle Top Ice Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 h-48 bg-[radial-gradient(ellipse_at_top,rgba(165,216,255,0.16),transparent_68%)]"
        />

        {/* Header */}
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/favicon.svg"
              alt=""
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-[11px] shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
            />
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>Downloading {fileName}</span>
              </div>
              <h3
                id="install-guide-title"
                className="mt-1.5 text-[19px] leading-tight font-bold tracking-tight text-white"
              >
                {isMac ? 'First-Run Setup on macOS' : 'First-Run Setup on Windows'}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup guide"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={14} weight="bold" />
          </button>
        </div>

        <p className="relative mt-3 text-[13px] leading-relaxed text-slate-400">
          {isMac
            ? 'Because Still is a free, unsigned open-source app, macOS asks you to approve it once before opening.'
            : 'Because Still is a free, unsigned open-source app, Windows SmartScreen asks you to confirm once before running.'}
        </p>

        {/* Vertical Timeline Stepper */}
        <div className="relative mt-6 space-y-5">
          <div
            aria-hidden="true"
            className="absolute top-4 bottom-4 left-[15px] w-px bg-gradient-to-b from-[#A5D8FF]/35 via-white/12 to-white/5"
          />

          {isMac ? (
            <>
              {/* macOS Step 1 */}
              <div className="relative flex items-start gap-4">
                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#A5D8FF]/35 bg-[#122030] text-[#A5D8FF] shadow-sm">
                  <FolderSimple size={15} weight="fill" />
                </div>
                <div className="pt-0.5">
                  <div className="text-[13.5px] font-semibold text-white">
                    Drag Still to Applications &amp; open once
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
                    Mount <span className="font-mono text-[11.5px] text-[#A5D8FF]">Still-macOS.dmg</span>, move{' '}
                    <strong className="font-medium text-slate-200">Still.app</strong> into{' '}
                    <strong className="font-medium text-slate-200">Applications</strong>, then double-click it.
                  </p>
                </div>
              </div>

              {/* macOS Step 2 */}
              <div className="relative flex items-start gap-4">
                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#A5D8FF]/35 bg-[#122030] text-[#A5D8FF] shadow-sm">
                  <ShieldCheck size={15} weight="fill" />
                </div>
                <div className="pt-0.5">
                  <div className="text-[13.5px] font-semibold text-white">
                    Click <span className="text-[#A5D8FF]">Done</span>, then approve in Settings
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
                    When macOS shows &ldquo;Still Not Opened&rdquo;, click{' '}
                    <strong className="font-medium text-slate-200">Done</strong>{' '}
                    <span className="text-slate-500">(not Move to Trash)</span> and open:
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1 text-[11px] font-medium text-slate-200">
                    <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5">
                      System Settings
                    </span>
                    <CaretRight size={11} className="text-slate-500" />
                    <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5">
                      Privacy &amp; Security
                    </span>
                    <CaretRight size={11} className="text-slate-500" />
                    <span className="rounded-md border border-[#A5D8FF]/35 bg-[#A5D8FF]/15 px-2 py-0.5 text-[#A5D8FF]">
                      Open Anyway
                    </span>
                  </div>
                </div>
              </div>

              {/* macOS Step 3 */}
              <div className="relative flex items-start gap-4">
                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#A5D8FF]/35 bg-[#122030] text-[#A5D8FF] shadow-sm">
                  <Sliders size={15} weight="bold" />
                </div>
                <div className="pt-0.5">
                  <div className="text-[13.5px] font-semibold text-white">
                    Grant Accessibility from the menu bar
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
                    Click the Still icon in your top-right menu bar, press{' '}
                    <strong className="font-medium text-slate-200">Grant Access…</strong>, and toggle{' '}
                    <strong className="font-medium text-slate-200">Still</strong> ON.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Windows Step 1 */}
              <div className="relative flex items-start gap-4">
                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#A5D8FF]/35 bg-[#122030] text-[#A5D8FF] shadow-sm">
                  <FileArrowDown size={15} weight="fill" />
                </div>
                <div className="pt-0.5">
                  <div className="text-[13.5px] font-semibold text-white">
                    Run the standalone executable
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
                    Open{' '}
                    <span className="font-mono text-[11.5px] text-[#A5D8FF]">
                      Still-Windows-x64.exe
                    </span>{' '}
                    from Downloads (or move it to any folder). No .NET runtime install is required.
                  </p>
                </div>
              </div>

              {/* Windows Step 2 */}
              <div className="relative flex items-start gap-4">
                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#A5D8FF]/35 bg-[#122030] text-[#A5D8FF] shadow-sm">
                  <ShieldCheck size={15} weight="fill" />
                </div>
                <div className="pt-0.5">
                  <div className="text-[13.5px] font-semibold text-white">
                    Allow through Windows SmartScreen
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
                    If SmartScreen displays &ldquo;Windows protected your PC&rdquo;, select:
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1 text-[11px] font-medium text-slate-200">
                    <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5">
                      More info
                    </span>
                    <CaretRight size={11} className="text-slate-500" />
                    <span className="rounded-md border border-[#A5D8FF]/35 bg-[#A5D8FF]/15 px-2 py-0.5 text-[#A5D8FF]">
                      Run anyway
                    </span>
                  </div>
                </div>
              </div>

              {/* Windows Step 3 */}
              <div className="relative flex items-start gap-4">
                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#A5D8FF]/35 bg-[#122030] text-[#A5D8FF] shadow-sm">
                  <AppWindow size={15} weight="fill" />
                </div>
                <div className="pt-0.5">
                  <div className="text-[13.5px] font-semibold text-white">
                    Open Still from the taskbar system tray
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
                    Click the Still pause icon in your bottom-right system tray (or the{' '}
                    <strong className="font-medium text-slate-200">^</strong> hidden icons arrow) anytime you want to wipe your laptop.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="relative mt-6 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
          <a
            href={downloadUrl}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-[#A5D8FF]"
          >
            <DownloadSimple size={14} weight="bold" />
            <span>Restart download</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#A5D8FF] px-6 py-2 text-xs font-semibold text-slate-950 shadow-[0_6px_20px_rgba(165,216,255,0.28)] transition-all hover:bg-[#8CC8FF] active:scale-[0.98]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
