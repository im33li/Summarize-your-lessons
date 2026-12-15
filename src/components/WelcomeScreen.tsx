import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileStack,
  ListOrdered,
  Palette,
} from 'lucide-react';
import { StudioStep } from '../types/malzama';
import { Translations } from '../data/i18n';
import { AppLanguage, GlobalSiteConfig } from '../types/settings';

interface WelcomeScreenProps {
  onStart: (step?: StudioStep) => void;
  t: Translations;
  language: AppLanguage;
  globalConfig?: GlobalSiteConfig;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStart,
  t,
  language,
  globalConfig,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const ForwardArrow = language === 'en' ? ArrowRight : ArrowLeft;

  const greetingText = globalConfig?.welcomeGreeting?.trim() || t.welcome.greeting;
  const subtitleText = globalConfig?.welcomeSubtitle?.trim() || t.welcome.subtitle;
  const descriptionText =
    globalConfig?.welcomeDescription?.trim() || t.welcome.description;
  const heroImageSrc =
    globalConfig?.welcomeImageDataUrl?.trim() ||
    '/src/assets/images/welcome_study_desk_1797268475037.jpg';

  useEffect(() => {
    setImgFailed(false);
  }, [heroImageSrc]);

  const workflowSteps: {
    num: string;
    step: StudioStep;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      num: '01.',
      step: 'subject',
      title: t.welcome.step1Title,
      desc: t.welcome.step1Desc,
      icon: BookOpen,
    },
    {
      num: '02.',
      step: 'upload',
      title: t.welcome.step2Title,
      desc: t.welcome.step2Desc,
      icon: FileStack,
    },
    {
      num: '03.',
      step: 'style',
      title: t.welcome.step3Title,
      desc: t.welcome.step3Desc,
      icon: Palette,
    },
    {
      num: '04.',
      step: 'arrangement',
      title: t.welcome.step4Title,
      desc: t.welcome.step4Desc,
      icon: ListOrdered,
    },
  ];

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
      {/* 2-Column Architectural Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Hero Copy Column */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex flex-col justify-center py-4 lg:py-8"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-5">
            <span>{t.welcome.kicker1}</span>
            <span aria-hidden="true">·</span>
            <span>{t.welcome.kicker2}</span>
            <span aria-hidden="true">·</span>
            <span>{t.welcome.kicker3}</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold text-slate-900 dark:text-white leading-[1.25] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            {greetingText}
          </h1>

          <p className="mt-4 text-2xl sm:text-3xl font-semibold text-app-accent leading-snug">
            {subtitleText}
          </p>

          <p className="mt-6 text-base text-slate-600 dark:text-slate-300 leading-[1.8] max-w-[60ch] whitespace-pre-line">
            {descriptionText}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => onStart('subject')}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 text-base font-semibold text-white bg-app-accent hover:bg-app-accent-hover rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t.welcome.ctaStart}</span>
              <ForwardArrow className="w-4 h-4" />
            </motion.button>

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => onStart('style')}
              className="px-5 py-3.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-slate-300 dark:hover:border-slate-600 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.welcome.ctaPreview}
            </motion.button>
          </div>

          <div className="mt-10 pt-6 border-t border-[var(--app-border)] grid grid-cols-3 gap-6">
            <div>
              <p className="text-xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                +200
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.welcome.statImages}
              </p>
            </div>
            <div>
              <p className="text-xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                +50
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.welcome.statPdfs}
              </p>
            </div>
            <div>
              <p className="text-xl font-bold text-slate-900 dark:text-white font-mono-tabular">
                100%
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.welcome.statVerbatim}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Editorial Studio Photography */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex"
        >
          <div className="relative w-full rounded-2xl overflow-hidden border border-[var(--app-border)] bg-[var(--app-surface-alt)] min-h-[320px] lg:min-h-[460px]">
            {!imgFailed ? (
              <img
                src={heroImageSrc}
                alt={t.brand}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center bg-gradient-to-br from-slate-100 to-blue-50 dark:from-slate-900 dark:to-slate-800">
                <BookOpen className="w-12 h-12 text-app-accent mb-3" />
                <p className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                  {t.brand}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {subtitleText}
                </p>
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-6 sm:p-8 text-white">
              <p className="text-xs text-slate-200 font-medium">
                {t.welcome.imageCaptionMeta}
              </p>
              <p className="text-lg sm:text-xl font-semibold mt-1.5 leading-snug">
                {t.welcome.imageCaptionTitle}
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Full-Width 4-Column Workflow Overview Strip */}
      <section className="mt-14 lg:mt-20 pt-10 border-t border-[var(--app-border)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {t.welcome.sectionsTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {t.welcome.sectionsSubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {workflowSteps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.step}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: 0.08 + idx * 0.04,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onStart(item.step)}
                className="group text-start p-6 bg-[var(--app-surface)] rounded-xl border border-[var(--app-border)] hover:border-app-accent transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-semibold text-app-accent font-mono-tabular">
                      {item.num}
                    </span>
                    <Icon className="w-5 h-5 text-slate-400 dark:text-slate-500 group-hover:text-app-accent transition-colors" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-app-accent transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-app-accent">
                  <span>{t.welcome.goToSection}</span>
                  <ForwardArrow className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>
    </main>
  );
};
