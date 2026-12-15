import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { CurriculumTrack, SubjectConfig } from '../types/malzama';
import { SUBJECTS_BY_TRACK } from '../data/presets';
import { Translations } from '../data/i18n';
import { AppLanguage } from '../types/settings';

interface SubjectSectionProps {
  config: SubjectConfig;
  onChange: (next: SubjectConfig) => void;
  onNext: () => void;
  t: Translations;
  language: AppLanguage;
}

export const SubjectSection: React.FC<SubjectSectionProps> = ({
  config,
  onChange,
  onNext,
  t,
  language,
}) => {
  const subjects = SUBJECTS_BY_TRACK[config.track];
  const ForwardArrow = language === 'en' ? ArrowRight : ArrowLeft;

  const trackOptions: {
    id: CurriculumTrack;
    title: string;
    subtitle: string;
  }[] = [
    {
      id: 'arabic',
      title: t.subject.tracks.arabic.title,
      subtitle: t.subject.tracks.arabic.subtitle,
    },
    {
      id: 'distinguished_en',
      title: t.subject.tracks.distinguished_en.title,
      subtitle: t.subject.tracks.distinguished_en.subtitle,
    },
    {
      id: 'bilingual',
      title: t.subject.tracks.bilingual.title,
      subtitle: t.subject.tracks.bilingual.subtitle,
    },
  ];

  const handleTrackChange = (track: CurriculumTrack) => {
    const firstSubject = SUBJECTS_BY_TRACK[track][0];
    onChange({
      ...config,
      track,
      subjectId: firstSubject.id,
      subjectName: firstSubject.labelAr,
      malzamaTitle:
        track === 'distinguished_en'
          ? `${firstSubject.labelEn} Study Guide`
          : `ملزمة ${firstSubject.labelAr}`,
    });
  };

  const handleSubjectSelect = (subjectId: string, labelAr: string, labelEn: string) => {
    const isCustom = subjectId === 'custom';
    const resolvedName = isCustom ? config.customSubjectName || 'مادة مخصصة' : labelAr;
    onChange({
      ...config,
      subjectId,
      subjectName: resolvedName,
      malzamaTitle: isCustom
        ? config.malzamaTitle
        : config.track === 'distinguished_en'
          ? `${labelEn} Study Guide`
          : `ملزمة ${labelAr}`,
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold text-app-accent mb-1">{t.subject.kicker}</p>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.subject.title}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.subject.subtitle}</p>
      </div>

      {/* Track Selection */}
      <div>
        <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">
          {t.subject.trackLabel}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {trackOptions.map((track) => {
            const active = config.track === track.id;
            return (
              <motion.button
                key={track.id}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => handleTrackChange(track.id)}
                className={`text-start p-4 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-app-accent-soft border-app-accent text-slate-900 dark:text-white'
                    : 'bg-[var(--app-surface-alt)]/70 border-[var(--app-border)] hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold">{track.title}</span>
                  {active && <Check className="w-4 h-4 text-app-accent shrink-0" />}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {track.subtitle}
                </p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Subject Grid */}
      <div>
        <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">
          {t.subject.subjectLabel}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {subjects.map((subj) => {
            const active = config.subjectId === subj.id;
            return (
              <motion.button
                key={subj.id}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => handleSubjectSelect(subj.id, subj.labelAr, subj.labelEn)}
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-start transition-colors cursor-pointer ${
                  active
                    ? 'bg-app-accent text-white border-app-accent font-semibold'
                    : 'bg-[var(--app-surface-alt)]/60 text-slate-800 dark:text-slate-200 border-[var(--app-border)] hover:border-app-accent-soft hover:bg-[var(--app-surface-alt)]'
                }`}
              >
                <span className="text-sm truncate">
                  {language === 'en' ? subj.labelEn : subj.labelAr}
                </span>
                <span
                  className={`text-xs shrink-0 ${
                    active ? 'text-white/80' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {subj.category}
                </span>
              </motion.button>
            );
          })}
        </div>

        {config.subjectId === 'custom' && (
          <div className="mt-4">
            <label
              htmlFor="custom-subject-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {t.subject.customSubjectLabel}
            </label>
            <input
              id="custom-subject-input"
              type="text"
              value={config.customSubjectName}
              onChange={(e) =>
                onChange({
                  ...config,
                  customSubjectName: e.target.value,
                  subjectName: e.target.value || 'مادة مخصصة',
                })
              }
              placeholder={t.subject.customSubjectPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--app-surface-alt)]/60 text-slate-900 dark:text-slate-100 border border-[var(--app-border)] rounded-lg focus:outline-none focus:border-app-accent"
            />
          </div>
        )}
      </div>

      {/* Malzama Cover Details */}
      <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
          {t.subject.coverDetailsTitle}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="malzama-title"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              {t.subject.malzamaTitleLabel}
            </label>
            <input
              id="malzama-title"
              type="text"
              value={config.malzamaTitle}
              onChange={(e) => onChange({ ...config, malzamaTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--app-surface-alt)]/60 text-slate-900 dark:text-slate-100 border border-[var(--app-border)] rounded-lg focus:outline-none focus:border-app-accent"
            />
          </div>

          <div>
            <label
              htmlFor="grade-level"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              {t.subject.gradeLabel}
            </label>
            <input
              id="grade-level"
              type="text"
              value={config.gradeLevel}
              onChange={(e) => onChange({ ...config, gradeLevel: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--app-surface-alt)]/60 text-slate-900 dark:text-slate-100 border border-[var(--app-border)] rounded-lg focus:outline-none focus:border-app-accent"
            />
          </div>

          <div>
            <label
              htmlFor="author-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              {t.subject.authorLabel}
            </label>
            <input
              id="author-name"
              type="text"
              value={config.authorName}
              onChange={(e) => onChange({ ...config, authorName: e.target.value })}
              placeholder={t.subject.authorPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--app-surface-alt)]/60 text-slate-900 dark:text-slate-100 border border-[var(--app-border)] rounded-lg focus:outline-none focus:border-app-accent"
            />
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
          <span>{t.subject.nextBtn}</span>
          <ForwardArrow className="w-4 h-4" />
        </motion.button>
      </div>
    </div>
  );
};
