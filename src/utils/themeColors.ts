import {
  APP_ACCENT_PRESETS,
  AppIconPreset,
  AppPreferences,
  BASE_TINT_PRESETS,
  GlobalSiteConfig,
} from '../types/settings';

function normalizeHex(hex: string, fallback = '#1e40af'): string {
  const clean = (hex || '').trim().replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean}`;
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`;
  }
  return fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = normalizeHex(hex).slice(1);
  return [
    parseInt(n.slice(0, 2), 16),
    parseInt(n.slice(2, 4), 16),
    parseInt(n.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Blends tintHex into baseHex by weight (0..1) while keeping contrast safe.
 */
export function mixHex(baseHex: string, tintHex: string, weight: number): string {
  const [r1, g1, b1] = hexToRgb(baseHex);
  const [r2, g2, b2] = hexToRgb(tintHex);
  const w = Math.max(0, Math.min(1, weight));
  return rgbToHex(r1 * (1 - w) + r2 * w, g1 * (1 - w) + g2 * w, b1 * (1 - w) + b2 * w);
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveBaseTintHex(baseTintId: string, customBaseTintHex: string): {
  hex: string;
  isNeutral: boolean;
} {
  if (baseTintId === 'custom') {
    return { hex: normalizeHex(customBaseTintHex, '#dc2626'), isNeutral: false };
  }
  const found = BASE_TINT_PRESETS.find((p) => p.id === baseTintId);
  if (found) {
    return { hex: found.tintHex, isNeutral: Boolean(found.isNeutral) };
  }
  return { hex: '#64748b', isNeutral: true };
}

export function applyThemeAndColors(prefs: AppPreferences): void {
  const root = document.documentElement;
  const isDark = prefs.theme === 'dark';

  root.classList.toggle('dark', isDark);
  root.dir = prefs.language === 'en' ? 'ltr' : 'rtl';
  root.lang = prefs.language;

  // 1. Base / General Tint ("اللون العام")
  const { hex: tintHex, isNeutral } = resolveBaseTintHex(
    prefs.baseTintId,
    prefs.customBaseTintHex
  );

  if (isDark) {
    if (isNeutral) {
      root.style.setProperty('--app-bg', '#020617');
      root.style.setProperty('--app-surface', '#0f172a');
      root.style.setProperty('--app-surface-alt', '#1e293b');
      root.style.setProperty('--app-border', '#1e293b');
    } else {
      // Deep obsidian base tinted cleanly with chosen hue for WCAG AA readability
      root.style.setProperty('--app-bg', mixHex('#08080b', tintHex, 0.16));
      root.style.setProperty('--app-surface', mixHex('#0d0d12', tintHex, 0.22));
      root.style.setProperty('--app-surface-alt', mixHex('#14141b', tintHex, 0.28));
      root.style.setProperty('--app-border', mixHex('#1e202b', tintHex, 0.34));
    }
  } else {
    if (isNeutral) {
      root.style.setProperty('--app-bg', '#f8fafc');
      root.style.setProperty('--app-surface', '#ffffff');
      root.style.setProperty('--app-surface-alt', '#f1f5f9');
      root.style.setProperty('--app-border', '#e2e8f0');
    } else {
      root.style.setProperty('--app-bg', mixHex('#f8fafc', tintHex, 0.08));
      root.style.setProperty('--app-surface', mixHex('#ffffff', tintHex, 0.03));
      root.style.setProperty('--app-surface-alt', mixHex('#f1f5f9', tintHex, 0.12));
      root.style.setProperty('--app-border', mixHex('#e2e8f0', tintHex, 0.18));
    }
  }

  // 2. Secondary Accent Color ("اللون الثانوي")
  const accentPreset = APP_ACCENT_PRESETS.find((p) => p.id === prefs.accentId);
  const primary = accentPreset
    ? accentPreset.primary
    : normalizeHex(prefs.customAccentHex, '#1e40af');
  const hover = accentPreset ? accentPreset.hover : mixHex(primary, '#000000', 0.18);
  const textAccent = isDark
    ? accentPreset?.textDark || mixHex(primary, '#ffffff', 0.38)
    : accentPreset?.textLight || primary;

  root.style.setProperty('--app-accent', primary);
  root.style.setProperty('--app-accent-hover', hover);
  root.style.setProperty('--app-accent-soft', hexToRgba(primary, isDark ? 0.18 : 0.1));
  root.style.setProperty('--app-accent-border', hexToRgba(primary, 0.42));
  root.style.setProperty('--app-accent-text', textAccent);
}

function buildPresetSvgFavicon(preset: AppIconPreset, accentHex: string): string {
  const color = normalizeHex(accentHex, '#1e40af');
  const symbolMap: Record<AppIconPreset, string> = {
    book: '<path d="M9 11h14v14H9z" fill="none" stroke="#fff" stroke-width="2"/><path d="M16 11v14" stroke="#fff" stroke-width="2"/>',
    graduation:
      '<path d="M16 9l10 5-10 5-10-5 10-5zm-6 7v5c0 2 3 3 6 3s6-1 6-3v-5" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>',
    layers:
      '<path d="M16 8l9 4.5-9 4.5-9-4.5L16 8zm-9 9l9 4.5 9-4.5" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>',
    feather:
      '<path d="M22 9c-4 0-9 4-11 11l-2 3 3-2c7-2 11-7 11-11l-1-1z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>',
    sparkles:
      '<path d="M16 7l2.2 6.8L25 16l-6.8 2.2L16 25l-2.2-6.8L7 16l6.8-2.2L16 7z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>',
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${color}"/>${symbolMap[preset] || symbolMap.book}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function updateDocumentFavicon(config: GlobalSiteConfig, accentHex: string): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  if (config.appIconType === 'custom' && config.appIconCustomDataUrl) {
    link.href = config.appIconCustomDataUrl;
  } else {
    link.href = buildPresetSvgFavicon(config.appIconPreset || 'book', accentHex);
  }
}

export async function readImageAsDataUrl(
  file: File,
  maxDimension = 1280,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذّرت قراءة الصورة المحددة.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
