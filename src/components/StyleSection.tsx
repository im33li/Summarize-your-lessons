import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react';
import {
  MalzamaColorPalette,
  MalzamaFontFamily,
  MalzamaFontSize,
  MalzamaFrameStyle,
  MalzamaStyleConfig,
} from '../types/malzama';
import { COLOR_STYLE_PRESETS, DEFAULT_STYLE_CONFIG } from '../data/presets';
import { Translations } from '../data/i18n';
import { AppLanguage } from '../types/settings';

interface StyleSectionProps {
  styleConfig: MalzamaStyleConfig;
  onChange: (next: MalzamaStyleConfig) => void;
  onNext: () => void;
  t: Translations;
  language: AppLanguage;
}

const COLOR_SLOTS: {
  key: keyof MalzamaColorPalette;
  label: string;
  hint: string;
  swatches: string[];
}[] = [
  {
    key: 'topicColor',
    label: 'لون اسم الموضوع الرئيسي',
    hint: 'العناوين الكبرى للفصول والمواضيع',
    swatches: ['#1E3A8A', '#065F46', '#881337', '#0C4A6E', '#4C1D95', '#0F172A'],
  },
  {
    key: 'subheadingColor',
    label: 'لون العنوان الفرعي',
    hint: 'الأقسام الداخلية داخل كل موضوع',
    swatches: ['#0F766E', '#0284C7', '#9F1239', '#1D4ED8', '#6D28D9', '#334155'],
  },
  {
    key: 'questionColor',
    label: 'لون السؤال',
    hint: 'الأسئلة والتعاليل والمسائل',
    swatches: ['#B91C1C', '#1D4ED8', '#7C2D12', '#9D174D', '#047857', '#1E293B'],
  },
  {
    key: 'answerColor',
    label: 'لون الجواب والشرح',
    hint: 'النص الأساسي والأجوبة والفقرات',
    swatches: ['#1E293B', '#0F172A', '#1F2937', '#292524', '#334155', '#1E3A5F'],
  },
  {
    key: 'definitionColor',
    label: 'لون التعاريف والقوانين',
    hint: 'المصطلحات العلمية والقوانين المهمة',
    swatches: ['#0369A1', '#6D28D9', '#047857', '#15803D', '#B45309', '#1E40AF'],
  },
  {
    key: 'noteColor',
    label: 'لون الملاحظات والتنبيهات',
    hint: 'الفوائد والملاحظات الوزارية',
    swatches: ['#B45309', '#9A3412', '#A16207', '#6B21A8', '#0F766E', '#475569'],
  },
  {
    key: 'pageBackground',
    label: 'لون خلفية الورقة',
    hint: 'أبيض ناصع أو ورق هادئ مريح للعين',
    swatches: ['#FFFFFF', '#FAF8F5', '#F8FAFC', '#FCFDFB', '#FFFDF7', '#F4F6F8'],
  },
];

const FONT_OPTIONS: { id: MalzamaFontFamily; label: string; sample: string }[] = [
  { id: 'cairo', label: 'خط القاهرة (Cairo)', sample: 'واضح ومثالي للملازم الدراسية' },
  { id: 'readex', label: 'خط ريدكس (Readex)', sample: 'هندسي حديث وسلس للقراءة' },
  { id: 'amiri', label: 'خط أميري (Amiri)', sample: 'نسخي أكاديمي كلاسيكي' },
];

const FRAME_OPTIONS: { id: MalzamaFrameStyle; label: string; desc: string }[] = [
  { id: 'shaded_headers', label: 'عناوين مظللة', desc: 'تظليل ناعم لأسماء المواضيع' },
  { id: 'academic_box', label: 'إطارات أكاديمية', desc: 'صناديق مرتبة للتعاريف والملاحظات' },
  { id: 'classic_lines', label: 'خطوط كلاسيكية', desc: 'فواصل أفقية أنيقة وواضحة' },
  { id: 'clean', label: 'بسيط ومفتوح', desc: 'مساحات بيضاء واسعة دون إطارات' },
];

export const StyleSection: React.FC<StyleSectionProps> = ({
  styleConfig,
  onChange,
  onNext,
  t,
  language,
}) => {
  const ForwardArrow = language === 'en' ? ArrowRight : ArrowLeft;

  const applyPreset = (presetId: string) => {
    const found = COLOR_STYLE_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    onChange({
      ...styleConfig,
      presetId: found.id,
      colors: { ...found.colors },
    });
  };

  const updateColor = (key: keyof MalzamaColorPalette, value: string) => {
    onChange({
      ...styleConfig,
      presetId: 'custom',
      colors: {
        ...styleConfig.colors,
        [key]: value,
      },
    });
  };

  const handleReset = () => {
    onChange({
      ...DEFAULT_STYLE_CONFIG,
      colors: { ...DEFAULT_STYLE_CONFIG.colors },
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-app-accent mb-1">{t.style.kicker}</p>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.style.title}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.style.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t.style.reset}</span>
        </button>
      </div>

      {/* Curated Color Presets */}
      <div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">
          {t.style.presetsTitle}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {COLOR_STYLE_PRESETS.map((preset) => {
            const active = styleConfig.presetId === preset.id;
            return (
              <motion.button
                key={preset.id}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`text-start p-3.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'border-app-accent bg-app-accent-soft'
                    : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]/60 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {preset.name}
                  </span>
                  {active && <Check className="w-4 h-4 text-app-accent shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {preset.subtitle}
                </p>
                <div className="mt-3 flex items-center gap-1.5">
                  {[
                    preset.colors.topicColor,
                    preset.colors.questionColor,
                    preset.colors.definitionColor,
                    preset.colors.noteColor,
                    preset.colors.answerColor,
                  ].map((hex, i) => (
                    <span
                      key={i}
                      className="w-5 h-5 rounded-md border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Individual Element Color Pickers */}
      <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
          {t.style.customColorsTitle}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          {t.style.customColorsHint}
        </p>

        <div className="space-y-3">
          {COLOR_SLOTS.map((slot) => {
            const currentHex = styleConfig.colors[slot.key];
            return (
              <div
                key={slot.key}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--app-surface-alt)]/60 border border-[var(--app-border)]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {slot.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{slot.hint}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    {slot.swatches.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateColor(slot.key, hex)}
                        aria-label={`${slot.label} ${hex}`}
                        className={`w-6 h-6 rounded-md border transition-transform cursor-pointer hover:scale-110 ${
                          currentHex.toLowerCase() === hex.toLowerCase()
                            ? 'ring-2 ring-blue-600 ring-offset-1 border-slate-400'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  <label className="relative flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 cursor-pointer hover:border-slate-300">
                    <input
                      type="color"
                      value={currentHex}
                      onChange={(e) => updateColor(slot.key, e.target.value)}
                      className="w-5 h-5 cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span className="text-[11px] font-mono-tabular text-slate-600 dark:text-slate-300 uppercase">
                      {currentHex}
                    </span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Typography, Frame & Document Structure */}
      <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">
            {t.style.fontAndSizeTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {FONT_OPTIONS.map((font) => {
              const active = styleConfig.fontFamily === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => onChange({ ...styleConfig, fontFamily: font.id })}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    active
                      ? 'border-app-accent bg-app-accent-soft'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{font.label}</p>
                  <p
                    className={`text-xs text-slate-500 dark:text-slate-400 mt-1 ${
                      font.id === 'amiri'
                        ? 'font-editorial text-sm'
                        : font.id === 'cairo'
                          ? 'font-cairo'
                          : 'font-readex'
                    }`}
                  >
                    {font.sample}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between gap-4 p-3.5 bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.style.fontSizeLabel}
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'compact', label: t.style.sizeCompact },
                  { id: 'standard', label: t.style.sizeStandard },
                  { id: 'large', label: t.style.sizeLarge },
                ] as { id: MalzamaFontSize; label: string }[]
              ).map((size) => (
                <button
                  key={size.id}
                  type="button"
                  onClick={() => onChange({ ...styleConfig, fontSize: size.id })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    styleConfig.fontSize === size.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {size.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">
            {t.style.frameTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {FRAME_OPTIONS.map((frame) => {
              const active = styleConfig.frameStyle === frame.id;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => onChange({ ...styleConfig, frameStyle: frame.id })}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    active
                      ? 'border-app-accent bg-app-accent-soft'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{frame.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{frame.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">
            {t.style.extrasTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                { key: 'includeCover', label: t.style.includeCover },
                { key: 'includeToc', label: t.style.includeToc },
                { key: 'includePageNumbers', label: t.style.includePageNumbers },
                { key: 'topicOnNewPage', label: t.style.topicOnNewPage },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-slate-300"
              >
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {opt.label}
                </span>
                <input
                  type="checkbox"
                  checked={styleConfig[opt.key]}
                  onChange={(e) =>
                    onChange({
                      ...styleConfig,
                      [opt.key]: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-blue-700 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-4 flex justify-end">
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-app-accent hover:bg-app-accent-hover rounded-lg transition-colors cursor-pointer"
        >
          <span>{t.style.nextBtn}</span>
          <ForwardArrow className="w-4 h-4" />
        </motion.button>
      </div>
    </div>
  );
};
