import React from 'react';
import { motion } from 'motion/react';
import {
  AlignJustify,
  Check,
  Columns2,
  ListOrdered,
  Loader2,
  PenLine,
  Play,
  Square,
} from 'lucide-react';
import {
  ArrangementConfig,
  ArrangementMode,
  ProcessingState,
} from '../types/malzama';
import { CUSTOM_ARRANGEMENT_SUGGESTIONS } from '../data/presets';
import { Translations } from '../data/i18n';

interface ArrangementSectionProps {
  config: ArrangementConfig;
  onChange: (next: ArrangementConfig) => void;
  sourceCount: number;
  hasRawText: boolean;
  processing: ProcessingState;
  onGenerate: () => void;
  onCancelGenerate: () => void;
  t: Translations;
}

export const ArrangementSection: React.FC<ArrangementSectionProps> = ({
  config,
  onChange,
  sourceCount,
  hasRawText,
  processing,
  onGenerate,
  onCancelGenerate,
  t,
}) => {
  const isBusy = processing.status === 'compressing' || processing.status === 'processing';
  const canGenerate = sourceCount > 0 || hasRawText;
  const progressPct =
    processing.totalBatches > 0
      ? Math.min(100, Math.round((processing.currentBatch / processing.totalBatches) * 100))
      : 0;

  const arrangementModes: {
    id: ArrangementMode;
    title: string;
    desc: string;
    previewHint: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'stacked',
      title: t.arrangement.modes.stacked.title,
      desc: t.arrangement.modes.stacked.desc,
      previewHint: 'السؤال...\nالجواب تحته مباشرة',
      icon: AlignJustify,
    },
    {
      id: 'numbered',
      title: t.arrangement.modes.numbered.title,
      desc: t.arrangement.modes.numbered.desc,
      previewHint: 'س1 / 1. النقطة الأولى\nس2 / 2. النقطة الثانية',
      icon: ListOrdered,
    },
    {
      id: 'inline_spaced',
      title: t.arrangement.modes.inline_spaced.title,
      desc: t.arrangement.modes.inline_spaced.desc,
      previewHint: 'المصطلح / السؤال   ←   الشرح / الجواب',
      icon: Columns2,
    },
    {
      id: 'custom',
      title: t.arrangement.modes.custom.title,
      desc: t.arrangement.modes.custom.desc,
      previewHint: 'تنسيق حسب تعليماتك الحرفية',
      icon: PenLine,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold text-app-accent mb-1">{t.arrangement.kicker}</p>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {t.arrangement.title}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          {t.arrangement.subtitle}
        </p>
      </div>

      {/* 4 Core Arrangement Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {arrangementModes.map((mode) => {
          const Icon = mode.icon;
          const active = config.mode === mode.id;
          return (
            <motion.button
              key={mode.id}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => onChange({ ...config, mode: mode.id })}
              className={`text-start p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                active
                  ? 'border-app-accent bg-app-accent-soft'
                  : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]/60 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2">
                    <Icon
                      className={`w-4 h-4 ${
                        active ? 'text-app-accent' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {mode.title}
                    </span>
                  </div>
                  {active && <Check className="w-4 h-4 text-app-accent shrink-0" />}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {mode.desc}
                </p>
              </div>
              <pre className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 text-[11px] text-slate-500 dark:text-slate-400 font-sans whitespace-pre-wrap leading-relaxed">
                {mode.previewHint}
              </pre>
            </motion.button>
          );
        })}
      </div>

      {/* Contextual Sub-Controls */}
      {config.mode === 'numbered' && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3"
        >
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {t.arrangement.numberingLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'arabic_qa', label: 'س1 / ج1 (أسئلة وأجوبة)' },
                { id: 'numeric', label: 'ترقيم رقمي (1، 2، 3)' },
                { id: 'bullets', label: 'ترقيم هرمي مع نقاط' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...config, numberingStyle: opt.id })}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  config.numberingStyle === opt.id
                    ? 'bg-app-accent text-white border-app-accent'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {config.mode === 'inline_spaced' && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3"
        >
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {t.arrangement.inlineGapLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'normal', label: 'تباعد متوسط متزن' },
                { id: 'wide', label: 'تباعد واسع مريح للعين' },
                { id: 'split_columns', label: 'عمودان متقابلان (سؤال يمين / جواب يسار)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...config, inlineGap: opt.id })}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  config.inlineGap === opt.id
                    ? 'bg-app-accent text-white border-app-accent'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {config.mode === 'custom' && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3"
        >
          <label
            htmlFor="custom-arrangement-textarea"
            className="block text-sm font-bold text-slate-800 dark:text-slate-200"
          >
            {t.arrangement.customLabel}
          </label>
          <textarea
            id="custom-arrangement-textarea"
            rows={4}
            value={config.customInstructions}
            onChange={(e) =>
              onChange({ ...config, customInstructions: e.target.value })
            }
            placeholder={t.arrangement.customPlaceholder}
            className="w-full p-3.5 text-sm bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-app-accent leading-relaxed"
          />
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              {t.arrangement.customSuggestionsTitle}
            </p>
            <div className="flex flex-wrap gap-2">
              {CUSTOM_ARRANGEMENT_SUGGESTIONS.map((suggestion, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...config,
                      customInstructions: config.customInstructions
                        ? `${config.customInstructions}\n${suggestion}`
                        : suggestion,
                    })
                  }
                  className="text-start px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-app-accent-soft hover:text-app-accent rounded-lg transition-colors cursor-pointer"
                >
                  + {suggestion}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Generation Action Card */}
      <div className="p-5 rounded-xl bg-[var(--app-surface-alt)]/60 border border-[var(--app-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {t.arrangement.generateTitle}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {canGenerate
                ? `${t.arrangement.readyHint} (${sourceCount})`
                : t.arrangement.emptyHint}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isBusy ? (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onCancelGenerate}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{t.arrangement.stopBtn}</span>
              </motion.button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={onGenerate}
                disabled={!canGenerate}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-app-accent hover:bg-app-accent-hover disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{t.arrangement.generateBtn}</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Live Progress Indicator */}
        {isBusy && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 text-app-accent font-semibold">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{processing.currentLabel}</span>
              </span>
              <span className="font-mono-tabular text-slate-600 dark:text-slate-400 font-semibold">
                {progressPct}% ({processing.currentBatch} / {processing.totalBatches})
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-app-accent"
                initial={{ width: '8%' }}
                animate={{ width: `${Math.max(8, progressPct)}%` }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        )}

        {processing.status === 'done' && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200"
          >
            <span className="font-semibold">{t.arrangement.doneBanner}</span>
          </motion.div>
        )}

        {processing.status === 'error' && processing.errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-900 dark:text-red-200 leading-relaxed"
          >
            {processing.errorMessage}
          </motion.div>
        )}
      </div>
    </div>
  );
};
