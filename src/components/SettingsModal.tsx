import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Moon, Phone, RotateCcw, Sun, User, X } from 'lucide-react';
import {
  APP_ACCENT_PRESETS,
  APP_VERSION,
  AppLanguage,
  AppPreferences,
  BASE_TINT_PRESETS,
  DEFAULT_APP_PREFERENCES,
} from '../types/settings';
import { Translations } from '../data/i18n';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  preferences: AppPreferences;
  onChange: (next: AppPreferences) => void;
  onResetToGlobal?: () => void;
  onTriggerDeveloperGate: () => void;
  t: Translations;
}

const LANGUAGE_OPTIONS: { id: AppLanguage; label: string; native: string }[] = [
  { id: 'ar', label: 'العربية', native: 'RTL · العربية' },
  { id: 'ku', label: 'کوردی', native: 'RTL · سۆرانی' },
  { id: 'en', label: 'English', native: 'LTR · English' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  preferences,
  onChange,
  onResetToGlobal,
  onTriggerDeveloperGate,
  t,
}) => {
  const tapCountRef = useRef(0);
  const lastTapAtRef = useRef(0);

  useEffect(() => {
    if (!open) {
      tapCountRef.current = 0;
      lastTapAtRef.current = 0;
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleVersionTap = () => {
    const now = Date.now();
    if (now - lastTapAtRef.current > 2800) {
      tapCountRef.current = 1;
    } else {
      tapCountRef.current += 1;
    }
    lastTapAtRef.current = now;

    if (tapCountRef.current >= 6) {
      tapCountRef.current = 0;
      lastTapAtRef.current = 0;
      onTriggerDeveloperGate();
    }
  };

  const isLtr = preferences.language === 'en';

  return (
    <AnimatePresence>
      {open && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]"
          />

          {/* Modal Panel */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-2xl text-slate-900 dark:text-slate-100"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-[var(--app-surface)]/95 backdrop-blur-sm border-b border-[var(--app-border)]">
              <div>
                <h2 id="settings-modal-title" className="text-lg font-bold">
                  {t.settingsModal.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.settingsModal.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-[var(--app-surface-alt)] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-6">
              {/* 1. Theme Mode (Light / Dark) */}
              <div>
                <p className="text-sm font-bold mb-3">{t.settingsModal.themeLabel}</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onChange({ ...preferences, theme: 'light' })}
                    className={`flex items-center justify-between gap-2 p-3.5 rounded-xl border transition-all cursor-pointer ${
                      preferences.theme === 'light'
                        ? 'border-app-accent bg-app-accent-soft text-app-accent font-bold'
                        : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 text-sm">
                      <Sun className="w-4 h-4" />
                      <span>{t.settingsModal.themeLight}</span>
                    </span>
                    {preferences.theme === 'light' && <Check className="w-4 h-4 shrink-0" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => onChange({ ...preferences, theme: 'dark' })}
                    className={`flex items-center justify-between gap-2 p-3.5 rounded-xl border transition-all cursor-pointer ${
                      preferences.theme === 'dark'
                        ? 'border-app-accent bg-app-accent-soft text-app-accent font-bold'
                        : 'border-[var(--app-border)] bg-[var(--app-surface-alt)] hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 text-sm">
                      <Moon className="w-4 h-4" />
                      <span>{t.settingsModal.themeDark}</span>
                    </span>
                    {preferences.theme === 'dark' && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                </div>
              </div>

              {/* 2A. Base / General Color ("اللون العام") */}
              <div className="pt-5 border-t border-[var(--app-border)]">
                <p className="text-sm font-bold mb-3">{t.settingsModal.baseColorLabel}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {BASE_TINT_PRESETS.map((preset) => {
                    const active = preferences.baseTintId === preset.id;
                    const label =
                      preferences.language === 'ku'
                        ? preset.labelKu
                        : preferences.language === 'en'
                          ? preset.labelEn
                          : preset.labelAr;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...preferences,
                            baseTintId: preset.id,
                            customBaseTintHex: preset.tintHex,
                          })
                        }
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'border-app-accent bg-app-accent-soft text-slate-900 dark:text-white'
                            : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]/70 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: preset.tintHex }}
                          />
                          <span className="truncate">{label}</span>
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-app-accent shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--app-surface-alt)] border border-[var(--app-border)]">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.settingsModal.customBaseColorLabel}
                  </span>
                  <label className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] cursor-pointer">
                    <input
                      type="color"
                      value={preferences.customBaseTintHex}
                      onChange={(e) =>
                        onChange({
                          ...preferences,
                          baseTintId: 'custom',
                          customBaseTintHex: e.target.value,
                        })
                      }
                      aria-label={t.settingsModal.customBaseColorLabel}
                      className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
                    />
                    <span className="text-xs font-mono-tabular uppercase text-slate-600 dark:text-slate-300">
                      {preferences.customBaseTintHex}
                    </span>
                  </label>
                </div>
              </div>

              {/* 2B. Secondary Accent Color ("اللون الثانوي" - Preserved explicitly) */}
              <div className="pt-5 border-t border-[var(--app-border)]">
                <p className="text-sm font-bold mb-3">{t.settingsModal.accentLabel}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {APP_ACCENT_PRESETS.map((preset) => {
                    const active = preferences.accentId === preset.id;
                    const label =
                      preferences.language === 'ku'
                        ? preset.labelKu
                        : preferences.language === 'en'
                          ? preset.labelEn
                          : preset.labelAr;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...preferences,
                            accentId: preset.id,
                            customAccentHex: preset.primary,
                          })
                        }
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'border-app-accent bg-app-accent-soft text-slate-900 dark:text-white'
                            : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]/70 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: preset.primary }}
                          />
                          <span className="truncate">{label}</span>
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-app-accent shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--app-surface-alt)] border border-[var(--app-border)]">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.settingsModal.customAccentLabel}
                  </span>
                  <label className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] cursor-pointer">
                    <input
                      type="color"
                      value={preferences.customAccentHex}
                      onChange={(e) =>
                        onChange({
                          ...preferences,
                          accentId: 'custom',
                          customAccentHex: e.target.value,
                        })
                      }
                      aria-label={t.settingsModal.customAccentLabel}
                      className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
                    />
                    <span className="text-xs font-mono-tabular uppercase text-slate-600 dark:text-slate-300">
                      {preferences.customAccentHex}
                    </span>
                  </label>
                </div>
              </div>

              {/* 3. Language (Arabic / Kurdish / English) */}
              <div className="pt-5 border-t border-[var(--app-border)]">
                <p className="text-sm font-bold mb-3">{t.settingsModal.languageLabel}</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const active = preferences.language === lang.id;
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => onChange({ ...preferences, language: lang.id })}
                        className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                          active
                            ? 'border-app-accent bg-app-accent-soft text-app-accent font-bold'
                            : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]/60 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <p className="text-sm font-bold">{lang.label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {lang.native}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reset Button */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onResetToGlobal ? onResetToGlobal() : onChange(DEFAULT_APP_PREFERENCES)
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.settingsModal.resetDefaults}</span>
                </button>
              </div>
            </div>

            {/* Developer Info + Version Tap Trigger Footer */}
            <div
              className="px-6 py-4 bg-[var(--app-surface-alt)]/80 border-t border-[var(--app-border)] space-y-2.5 text-xs"
              dir={isLtr ? 'ltr' : 'rtl'}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-semibold">
                  <User className="w-4 h-4 text-app-accent shrink-0" />
                  <span>
                    {t.settingsModal.developerLabel}: {t.settingsModal.developerName}
                  </span>
                </div>

                <a
                  href="tel:07751444802"
                  className="inline-flex items-center gap-2 text-app-accent font-bold hover:underline"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.settingsModal.phoneLabel}:</span>
                  <span dir="ltr" className="font-mono-tabular">
                    {t.settingsModal.phoneNumber}
                  </span>
                </a>
              </div>

              <div className="pt-2 border-t border-[var(--app-border)] flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleVersionTap}
                  className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 select-none cursor-pointer transition-colors"
                >
                  <span>{t.settingsModal.versionLabel}:</span>
                  <span dir="ltr" className="font-mono-tabular font-semibold">
                    {APP_VERSION}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
