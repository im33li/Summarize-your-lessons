import React from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Feather,
  GraduationCap,
  Layers,
  Settings,
  Sparkles,
} from 'lucide-react';
import { StudioStep } from '../types/malzama';
import { Translations } from '../data/i18n';
import { AppIconPreset, GlobalSiteConfig } from '../types/settings';

interface TopBarProps {
  view: 'welcome' | 'studio';
  activeStep: StudioStep;
  onGoWelcome: () => void;
  onNavigateStep: (step: StudioStep) => void;
  onPrimaryAction: () => void;
  onOpenSettings: () => void;
  primaryLabel: string;
  isExporting?: boolean;
  globalConfig?: GlobalSiteConfig;
  t: Translations;
}

const PRESET_ICON_MAP: Record<AppIconPreset, React.ComponentType<{ className?: string }>> = {
  book: BookOpen,
  graduation: GraduationCap,
  layers: Layers,
  feather: Feather,
  sparkles: Sparkles,
};

export const TopBar: React.FC<TopBarProps> = ({
  view,
  activeStep,
  onGoWelcome,
  onNavigateStep,
  onPrimaryAction,
  onOpenSettings,
  primaryLabel,
  isExporting = false,
  globalConfig,
  t,
}) => {
  const navItems: { step: StudioStep; label: string }[] = [
    { step: 'subject', label: t.nav.subject },
    { step: 'upload', label: t.nav.upload },
    { step: 'style', label: t.nav.style },
    { step: 'arrangement', label: t.nav.arrangement },
  ];

  const IconComponent =
    PRESET_ICON_MAP[globalConfig?.appIconPreset || 'book'] || BookOpen;
  const hasCustomIcon =
    globalConfig?.appIconType === 'custom' && Boolean(globalConfig.appIconCustomDataUrl);

  return (
    <header className="no-print sticky top-0 z-30 bg-[var(--app-surface)]/95 backdrop-blur-sm border-b border-[var(--app-border)] transition-colors">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand icon + wordmark */}
        <button
          type="button"
          onClick={onGoWelcome}
          className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white hover:text-app-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <span className="w-8 h-8 rounded-lg bg-app-accent text-white flex items-center justify-center overflow-hidden shrink-0">
            {hasCustomIcon ? (
              <img
                src={globalConfig!.appIconCustomDataUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <IconComponent className="w-4 h-4" />
            )}
          </span>
          <span>{t.brand}</span>
        </button>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav
          aria-label={t.brand}
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {navItems.map((item) => {
            const isActive = view === 'studio' && activeStep === item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => onNavigateStep(item.step)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-app-accent font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="topbar-active-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-app-accent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Settings + Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settings}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-[var(--app-surface-alt)] hover:opacity-85 border border-[var(--app-border)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.settings}</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onPrimaryAction}
            disabled={isExporting}
            className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-app-accent hover:bg-app-accent-hover disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {primaryLabel}
          </motion.button>
        </div>
      </div>
    </header>
  );
};
