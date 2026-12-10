const rawRepo = (import.meta.env.VITE_GITHUB_REPO as string | undefined)?.trim();

export const GITHUB_REPO =
  rawRepo && rawRepo.length > 0 ? rawRepo : 'pol-xy/Still';

export const SITE_LINKS = {
  repoUrl: `https://github.com/${GITHUB_REPO}`,
  upvoteUrl: 'https://appbuildersph.com/apps/still',
  latestReleaseUrl: `https://github.com/${GITHUB_REPO}/releases/latest`,
  macosDmgUrl: `https://github.com/${GITHUB_REPO}/releases/latest/download/Still-macOS.dmg`,
  windowsExeUrl: `https://github.com/${GITHUB_REPO}/releases/latest/download/Still-Windows-x64.exe`,
  macosSourceUrl: `https://github.com/${GITHUB_REPO}/tree/main/apps/macos`,
  windowsSourceUrl: `https://github.com/${GITHUB_REPO}/tree/main/apps/windows`,
} as const;

export type VisitorOS = 'macos' | 'windows';

export function detectVisitorOS(): VisitorOS {
  if (typeof navigator === 'undefined') {
    return 'macos';
  }
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) {
    return 'windows';
  }
  return 'macos';
}

export const PANEL_ITEMS = [
  { id: 'panel-overview', label: 'Overview' },
  { id: 'panel-demo', label: 'Demo' },
  { id: 'panel-features', label: 'Features' },
  { id: 'panel-privacy', label: 'Privacy' },
  { id: 'panel-download', label: 'Download' },
] as const;
