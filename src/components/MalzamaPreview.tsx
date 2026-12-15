import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Edit3,
  Eye,
  Loader2,
  Printer,
  Trash2,
} from 'lucide-react';
import {
  ArrangementConfig,
  MalzamaBlock,
  MalzamaDocument,
  MalzamaStyleConfig,
  MalzamaTopic,
  SubjectConfig,
} from '../types/malzama';
import { exportMalzamaToPdf } from '../utils/pdfExporter';

import { Translations } from '../data/i18n';

interface MalzamaPreviewProps {
  document: MalzamaDocument;
  subjectConfig: SubjectConfig;
  styleConfig: MalzamaStyleConfig;
  arrangementConfig: ArrangementConfig;
  onUpdateDocument: (next: MalzamaDocument) => void;
  exportTriggerRef?: React.MutableRefObject<(() => void) | null>;
  t: Translations;
}

export const MalzamaPreview: React.FC<MalzamaPreviewProps> = ({
  document: doc,
  subjectConfig,
  styleConfig,
  arrangementConfig,
  onUpdateDocument,
  exportTriggerRef,
  t,
}) => {
  const [editMode, setEditMode] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportStep, setExportStep] = useState('');
  const printContainerRef = useRef<HTMLDivElement>(null);

  const isLtr = subjectConfig.track === 'distinguished_en';
  const dir = isLtr ? 'ltr' : 'rtl';
  const { colors } = styleConfig;

  const fontClass =
    styleConfig.fontFamily === 'amiri'
      ? 'font-editorial'
      : styleConfig.fontFamily === 'cairo'
        ? 'font-cairo'
        : 'font-readex';

  const baseTextClass =
    styleConfig.fontSize === 'compact'
      ? 'text-[13.5px] leading-[1.7]'
      : styleConfig.fontSize === 'large'
        ? 'text-[16.5px] leading-[1.95]'
        : 'text-[15px] leading-[1.82]';

  const handleExportPdf = async () => {
    if (!printContainerRef.current || exporting) return;
    const wasEditing = editMode;
    if (wasEditing) setEditMode(false);

    // Let React flush view mode before capturing canvas
    await new Promise((r) => setTimeout(r, 80));

    try {
      setExporting(true);
      setExportStep('جاري تجهيز صفحات الـ PDF...');
      await exportMalzamaToPdf(
        printContainerRef.current,
        subjectConfig.malzamaTitle || subjectConfig.subjectName || 'ملزمتي',
        (curr, total) => setExportStep(`تصدير صفحة ${curr} من ${total}...`)
      );
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setExporting(false);
      setExportStep('');
    }
  };

  if (exportTriggerRef) {
    exportTriggerRef.current = handleExportPdf;
  }

  const handlePrint = () => {
    if (editMode) setEditMode(false);
    setTimeout(() => window.print(), 60);
  };

  const updateTopic = (topicId: string, updater: (t: MalzamaTopic) => MalzamaTopic) => {
    onUpdateDocument({
      ...doc,
      topics: doc.topics.map((t) => (t.id === topicId ? updater(t) : t)),
    });
  };

  const moveTopic = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= doc.topics.length) return;
    const next = [...doc.topics];
    [next[index], next[target]] = [next[target], next[index]];
    onUpdateDocument({ ...doc, topics: next });
  };

  const deleteTopic = (topicId: string) => {
    onUpdateDocument({
      ...doc,
      topics: doc.topics.filter((t) => t.id !== topicId),
    });
  };

  const updateBlock = (
    topicId: string,
    blockId: string,
    patch: Partial<MalzamaBlock>
  ) => {
    updateTopic(topicId, (t) => ({
      ...t,
      blocks: t.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    }));
  };

  const deleteBlock = (topicId: string, blockId: string) => {
    updateTopic(topicId, (t) => ({
      ...t,
      blocks: t.blocks.filter((b) => b.id !== blockId),
    }));
  };

  const getQuestionPrefix = (block: MalzamaBlock, qIndex: number) => {
    if (arrangementConfig.mode === 'numbered') {
      if (arrangementConfig.numberingStyle === 'numeric') {
        return `${qIndex}.`;
      }
      if (arrangementConfig.numberingStyle === 'bullets') {
        return `(${qIndex})`;
      }
      return isLtr ? `Q${qIndex}:` : `س${qIndex} /`;
    }
    return block.label ? `${block.label}:` : isLtr ? 'Q:' : 'س:';
  };

  const getAnswerPrefix = (qIndex: number) => {
    if (arrangementConfig.mode === 'numbered' && arrangementConfig.numberingStyle === 'arabic_qa') {
      return isLtr ? `A${qIndex}:` : `ج${qIndex} /`;
    }
    return isLtr ? 'A:' : 'ج:';
  };

  const renderBlock = (
    topicId: string,
    block: MalzamaBlock,
    blockIndex: number,
    qaCounter: number
  ) => {
    const isAcademicBox = styleConfig.frameStyle === 'academic_box';
    const isClassicLines = styleConfig.frameStyle === 'classic_lines';

    const editWrapper = (content: React.ReactNode) => (
      <div key={block.id} className="malzama-block relative group">
        {editMode && (
          <div className="no-print mb-1.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => deleteBlock(topicId, block.id)}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] text-red-700 bg-red-50 hover:bg-red-100 rounded cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>حذف الفقرة</span>
            </button>
          </div>
        )}
        {content}
      </div>
    );

    if (block.kind === 'subheading') {
      return editWrapper(
        <div
          className={`mt-5 mb-2.5 pb-1 ${
            isClassicLines ? 'border-b border-slate-300' : ''
          }`}
        >
          {editMode ? (
            <input
              type="text"
              value={block.heading || block.body || ''}
              onChange={(e) => updateBlock(topicId, block.id, { heading: e.target.value })}
              className="w-full px-2 py-1 text-base font-bold bg-slate-50 border border-slate-300 rounded"
              style={{ color: colors.subheadingColor }}
            />
          ) : (
            <h4
              className="text-[1.08em] font-bold"
              style={{ color: colors.subheadingColor }}
            >
              {arrangementConfig.mode === 'numbered' ? `${blockIndex + 1}. ` : ''}
              {block.heading || block.body}
            </h4>
          )}
        </div>
      );
    }

    if (block.kind === 'qa') {
      const qPrefix = getQuestionPrefix(block, qaCounter);
      const aPrefix = getAnswerPrefix(qaCounter);
      const isInline = arrangementConfig.mode === 'inline_spaced';

      return editWrapper(
        <div
          className={`my-3.5 ${
            isAcademicBox
              ? 'p-4 rounded-xl border border-slate-200/90'
              : isClassicLines
                ? 'pb-3.5 border-b border-slate-200'
                : 'py-1'
          }`}
          style={isAcademicBox ? { backgroundColor: colors.accentSurface } : undefined}
        >
          {editMode ? (
            <div className="space-y-2">
              <textarea
                rows={2}
                value={block.heading || ''}
                onChange={(e) => updateBlock(topicId, block.id, { heading: e.target.value })}
                className="w-full p-2 text-sm font-bold bg-white border border-slate-300 rounded"
                style={{ color: colors.questionColor }}
              />
              <textarea
                rows={3}
                value={block.body || ''}
                onChange={(e) => updateBlock(topicId, block.id, { body: e.target.value })}
                className="w-full p-2 text-sm bg-white border border-slate-300 rounded"
                style={{ color: colors.answerColor }}
              />
            </div>
          ) : isInline ? (
            arrangementConfig.inlineGap === 'split_columns' ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 items-start">
                <div
                  className="sm:col-span-5 font-bold"
                  style={{ color: colors.questionColor }}
                >
                  <span>{qPrefix} </span>
                  <span>{block.heading}</span>
                </div>
                <div
                  className="sm:col-span-7 whitespace-pre-line"
                  style={{ color: colors.answerColor }}
                >
                  <span className="font-semibold opacity-80">{aPrefix} </span>
                  <span>{block.body}</span>
                </div>
              </div>
            ) : (
              <div
                className={`flex flex-wrap items-baseline ${
                  arrangementConfig.inlineGap === 'wide' ? 'gap-x-10 gap-y-2' : 'gap-x-6 gap-y-1.5'
                }`}
              >
                <span className="font-bold" style={{ color: colors.questionColor }}>
                  {qPrefix} {block.heading}
                </span>
                <span className="text-slate-400 select-none" aria-hidden="true">
                  {isLtr ? '→' : '←'}
                </span>
                <span className="whitespace-pre-line" style={{ color: colors.answerColor }}>
                  <strong className="opacity-80">{aPrefix}</strong> {block.body}
                </span>
              </div>
            )
          ) : (
            <div className="space-y-1.5">
              <p className="font-bold" style={{ color: colors.questionColor }}>
                <span>{qPrefix} </span>
                <span>{block.heading}</span>
              </p>
              <p className="whitespace-pre-line" style={{ color: colors.answerColor }}>
                <span className="font-bold opacity-85">{aPrefix} </span>
                <span>{block.body}</span>
              </p>
            </div>
          )}
        </div>
      );
    }

    if (block.kind === 'definition') {
      const isInline = arrangementConfig.mode === 'inline_spaced';
      return editWrapper(
        <div
          className={`my-3.5 p-4 rounded-xl border ${
            isAcademicBox || styleConfig.frameStyle === 'shaded_headers'
              ? 'border-slate-200'
              : 'border-slate-200/60'
          }`}
          style={{ backgroundColor: colors.accentSurface }}
        >
          {editMode ? (
            <div className="space-y-2">
              <input
                type="text"
                value={block.heading || ''}
                onChange={(e) => updateBlock(topicId, block.id, { heading: e.target.value })}
                className="w-full px-2 py-1 text-sm font-bold bg-white border border-slate-300 rounded"
                style={{ color: colors.definitionColor }}
              />
              <textarea
                rows={3}
                value={block.body || ''}
                onChange={(e) => updateBlock(topicId, block.id, { body: e.target.value })}
                className="w-full p-2 text-sm bg-white border border-slate-300 rounded"
                style={{ color: colors.answerColor }}
              />
            </div>
          ) : isInline ? (
            <div
              className={`flex flex-wrap items-baseline ${
                arrangementConfig.inlineGap === 'wide' ? 'gap-x-8 gap-y-1.5' : 'gap-x-5 gap-y-1.5'
              }`}
            >
              <span className="font-bold" style={{ color: colors.definitionColor }}>
                {block.label ? `${block.label} — ` : ''}
                {block.heading}:
              </span>
              <span className="whitespace-pre-line" style={{ color: colors.answerColor }}>
                {block.body}
              </span>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="font-bold" style={{ color: colors.definitionColor }}>
                {block.label ? `${block.label}: ` : ''}
                {block.heading}
              </p>
              <p className="whitespace-pre-line" style={{ color: colors.answerColor }}>
                {block.body}
              </p>
            </div>
          )}
        </div>
      );
    }

    if (block.kind === 'points') {
      const items = block.items || [];
      return editWrapper(
        <div className="my-3.5 space-y-2">
          {block.heading && (
            <p className="font-bold" style={{ color: colors.subheadingColor }}>
              {block.heading}
            </p>
          )}
          {arrangementConfig.mode === 'inline_spaced' ? (
            <div
              className={`flex flex-wrap items-baseline ${
                arrangementConfig.inlineGap === 'wide' ? 'gap-x-8 gap-y-2' : 'gap-x-5 gap-y-2'
              }`}
              style={{ color: colors.answerColor }}
            >
              {items.map((item, idx) => (
                <span key={idx} className="inline-flex items-baseline gap-1.5">
                  <strong style={{ color: colors.topicColor }}>{idx + 1}.</strong>
                  <span>{item}</span>
                </span>
              ))}
            </div>
          ) : (
            <ol className="space-y-1.5 pr-1" style={{ color: colors.answerColor }}>
              {items.map((item, idx) => (
                <li key={idx} className="flex items-baseline gap-2.5">
                  <span
                    className="font-bold font-mono-tabular shrink-0"
                    style={{ color: colors.topicColor }}
                  >
                    {arrangementConfig.mode === 'numbered' ||
                    arrangementConfig.numberingStyle !== 'bullets'
                      ? `${idx + 1}.`
                      : '•'}
                  </span>
                  {editMode ? (
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => {
                        const updated = [...items];
                        updated[idx] = e.target.value;
                        updateBlock(topicId, block.id, { items: updated });
                      }}
                      className="w-full px-2 py-1 text-sm bg-slate-50 border border-slate-300 rounded"
                    />
                  ) : (
                    <span>{item}</span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      );
    }

    if (block.kind === 'note') {
      return editWrapper(
        <div
          className="my-3.5 p-3.5 rounded-xl border"
          style={{
            borderColor: `${colors.noteColor}44`,
            backgroundColor: `${colors.noteColor}0D`,
          }}
        >
          <p className="font-bold text-[0.95em]" style={{ color: colors.noteColor }}>
            {block.label || (isLtr ? 'Note' : 'ملاحظة')}
            {block.heading ? ` — ${block.heading}` : ''}
          </p>
          {editMode ? (
            <textarea
              rows={2}
              value={block.body || ''}
              onChange={(e) => updateBlock(topicId, block.id, { body: e.target.value })}
              className="mt-1.5 w-full p-2 text-sm bg-white border border-slate-300 rounded"
              style={{ color: colors.answerColor }}
            />
          ) : (
            <p
              className="mt-1 whitespace-pre-line text-[0.95em]"
              style={{ color: colors.answerColor }}
            >
              {block.body}
            </p>
          )}
        </div>
      );
    }

    if (block.kind === 'table' && block.tableHeaders && block.tableHeaders.length > 0) {
      return editWrapper(
        <div className="my-4 space-y-2 overflow-x-auto">
          {block.heading && (
            <p className="font-bold" style={{ color: colors.subheadingColor }}>
              {block.heading}
            </p>
          )}
          <table className="w-full border-collapse text-[0.92em] border border-slate-300">
            <thead>
              <tr style={{ backgroundColor: colors.accentSurface }}>
                {block.tableHeaders.map((h, i) => (
                  <th
                    key={i}
                    className="p-2.5 border border-slate-300 font-bold text-start"
                    style={{ color: colors.topicColor }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(block.tableRows || []).map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="p-2.5 border border-slate-300 align-top"
                      style={{ color: colors.answerColor }}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    // Default paragraph
    return editWrapper(
      <div className="my-2.5">
        {editMode ? (
          <textarea
            rows={3}
            value={block.body || ''}
            onChange={(e) => updateBlock(topicId, block.id, { body: e.target.value })}
            className="w-full p-2 text-sm bg-slate-50 border border-slate-300 rounded"
            style={{ color: colors.answerColor }}
          />
        ) : (
          <p className="whitespace-pre-line" style={{ color: colors.answerColor }}>
            {block.body}
          </p>
        )}
      </div>
    );
  };

  const trackLabel =
    subjectConfig.track === 'distinguished_en'
      ? 'مدارس المتميزين (English)'
      : subjectConfig.track === 'bilingual'
        ? 'ثنائية اللغة (عربي / English)'
        : 'المدارس العادية (عربي)';

  const renderTopicHeader = (topic: MalzamaTopic, idx: number) => {
    const shaded = styleConfig.frameStyle === 'shaded_headers';
    const boxed = styleConfig.frameStyle === 'academic_box';

    return (
      <div
        className={`mb-4 ${
          shaded
            ? 'px-4 py-3 rounded-xl'
            : boxed
              ? 'px-4 py-3 rounded-xl border'
              : 'pb-2.5 border-b-2'
        }`}
        style={
          shaded
            ? { backgroundColor: `${colors.topicColor}12` }
            : boxed
              ? {
                  borderColor: `${colors.topicColor}45`,
                  backgroundColor: colors.accentSurface,
                }
              : { borderColor: colors.topicColor }
        }
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {editMode ? (
              <input
                type="text"
                value={topic.title}
                onChange={(e) =>
                  updateTopic(topic.id, (t) => ({ ...t, title: e.target.value }))
                }
                className="w-full px-2 py-1 text-lg font-bold bg-white border border-slate-300 rounded"
                style={{ color: colors.topicColor }}
              />
            ) : (
              <h3
                className="text-[1.22em] font-bold leading-snug"
                style={{ color: colors.topicColor }}
              >
                {idx + 1}. {topic.title}
              </h3>
            )}
            {topic.subtitle && (
              <p className="text-[0.86em] text-slate-600 mt-0.5">{topic.subtitle}</p>
            )}
          </div>

          {editMode && (
            <div className="no-print flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => moveTopic(idx, 'up')}
                title="تقديم الموضوع"
                className="p-1 text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => moveTopic(idx, 'down')}
                title="تأخير الموضوع"
                className="p-1 text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteTopic(topic.id)}
                title="حذف الموضوع"
                className="p-1 text-red-600 hover:text-red-800 bg-white border border-red-200 rounded cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  let pageNumber = 0;

  return (
    <div className="flex flex-col h-full">
      {/* Preview Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200 dark:border-slate-700">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {doc.isSample ? t.preview.sampleTitle : t.preview.readyTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {doc.topics.length} {t.preview.topicsWord} · {trackLabel}
            {doc.isSample ? ` · ${t.preview.sampleSubtitle}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              editMode
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            {editMode ? <Eye className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
            <span>{editMode ? t.preview.doneEdit : t.preview.editText}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 rounded-lg transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.preview.printPdf}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exporting || doc.topics.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-app-accent hover:bg-app-accent-hover disabled:bg-slate-400 rounded-lg transition-colors cursor-pointer"
          >
            {exporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{exporting ? exportStep || '...' : t.preview.downloadPdf}</span>
          </button>
        </div>
      </div>

      {/* Scrollable A4 Document Sheets */}
      <div
        ref={printContainerRef}
        className={`malzama-print-container space-y-6 ${fontClass} ${baseTextClass}`}
        dir={dir}
      >
        {/* 1. Optional Cover Sheet */}
        {styleConfig.includeCover && (
          <section
            className="malzama-sheet rounded-xl border border-slate-200 shadow-xs p-8 sm:p-12 flex flex-col justify-between min-h-[540px]"
            style={{ backgroundColor: colors.pageBackground }}
          >
            <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200 pb-4">
              <span>{subjectConfig.subjectName}</span>
              <span>{trackLabel}</span>
            </div>

            <div className="my-auto py-12 text-center space-y-4">
              <p
                className="text-xs font-bold tracking-wide"
                style={{ color: colors.subheadingColor }}
              >
                {subjectConfig.gradeLevel || (isLtr ? 'Academic Study Guide' : 'ملزمة دراسية مرتبة')}
              </p>
              <h1
                className="text-3xl sm:text-4xl font-bold leading-tight"
                style={{ color: colors.topicColor, textWrap: 'balance' }}
              >
                {subjectConfig.malzamaTitle || `ملزمة ${subjectConfig.subjectName}`}
              </h1>
              <div
                className="w-20 h-1 mx-auto rounded-full"
                style={{ backgroundColor: colors.topicColor }}
              />
              {subjectConfig.authorName && (
                <p className="text-sm font-semibold pt-2" style={{ color: colors.answerColor }}>
                  {isLtr ? `Prepared by: ${subjectConfig.authorName}` : `إعداد: ${subjectConfig.authorName}`}
                </p>
              )}
              {arrangementConfig.mode === 'custom' && arrangementConfig.customInstructions.trim() && (
                <p className="text-xs text-slate-500 max-w-md mx-auto pt-3">
                  {isLtr ? 'Custom format applied' : 'تم تطبيق أسلوب الترتيب المخصص'}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-200 pt-4">
              <span>
                {isLtr
                  ? `${doc.topics.length} Organized Topics`
                  : `تحتوي على ${doc.topics.length} موضوع مقسّم ومرتب`}
              </span>
              <span>أنشئ ملزمتك بنفسك</span>
            </div>
          </section>
        )}

        {/* 2. Optional Table of Contents */}
        {styleConfig.includeToc && doc.topics.length > 0 && (
          <section
            className="malzama-sheet rounded-xl border border-slate-200 shadow-xs p-7 sm:p-10"
            style={{ backgroundColor: colors.pageBackground }}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-6">
              <h2 className="text-xl font-bold" style={{ color: colors.topicColor }}>
                {isLtr ? 'Table of Contents' : 'فهرس المواضيع'}
              </h2>
              <span className="text-xs text-slate-500">{subjectConfig.subjectName}</span>
            </div>

            <ol className="space-y-3">
              {doc.topics.map((topic, idx) => (
                <li
                  key={topic.id}
                  className="flex items-baseline justify-between gap-4 pb-2.5 border-b border-dashed border-slate-200"
                >
                  <div>
                    <a
                      href={`#topic-${topic.id}`}
                      className="font-semibold hover:underline"
                      style={{ color: colors.answerColor }}
                    >
                      <span
                        className="font-mono-tabular font-bold me-2"
                        style={{ color: colors.topicColor }}
                      >
                        {idx + 1}.
                      </span>
                      {topic.title}
                    </a>
                    {topic.subtitle && (
                      <p className="text-xs text-slate-500 mt-0.5">{topic.subtitle}</p>
                    )}
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-500 shrink-0">
                    {topic.blocks.length} {isLtr ? 'items' : 'فقرة'}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* 3. Topic Sheets (either each topic on its own sheet or flowing cleanly together) */}
        {styleConfig.topicOnNewPage ? (
          doc.topics.map((topic, tIdx) => {
            pageNumber += 1;
            let qaCounter = 0;
            return (
              <section
                key={topic.id}
                id={`topic-${topic.id}`}
                className="malzama-sheet rounded-xl border border-slate-200 shadow-xs p-7 sm:p-10 flex flex-col justify-between min-h-[580px]"
                style={{ backgroundColor: colors.pageBackground }}
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-5 pb-2 border-b border-slate-100">
                    <span>{subjectConfig.malzamaTitle || subjectConfig.subjectName}</span>
                    <span>{topic.title}</span>
                  </div>
                  {renderTopicHeader(topic, tIdx)}
                  <div>
                    {topic.blocks.map((block, bIdx) => {
                      if (block.kind === 'qa') qaCounter += 1;
                      return renderBlock(topic.id, block, bIdx, qaCounter);
                    })}
                  </div>
                </div>

                {styleConfig.includePageNumbers && (
                  <div className="mt-8 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular">
                    <span>{subjectConfig.subjectName}</span>
                    <span>{pageNumber}</span>
                  </div>
                )}
              </section>
            );
          })
        ) : (
          <section
            className="malzama-sheet rounded-xl border border-slate-200 shadow-xs p-7 sm:p-10"
            style={{ backgroundColor: colors.pageBackground }}
          >
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-6 pb-2 border-b border-slate-100">
              <span>{subjectConfig.malzamaTitle || subjectConfig.subjectName}</span>
              <span>{trackLabel}</span>
            </div>

            {doc.topics.length === 0 ? (
              <div className="py-16 text-center text-slate-500 text-sm">
                لا توجد مواضيع حالياً — ارفع ملفاتك واضغط إنشاء الملزمة.
              </div>
            ) : (
              <div className="space-y-9">
                {doc.topics.map((topic, tIdx) => {
                  let qaCounter = 0;
                  return (
                    <article key={topic.id} id={`topic-${topic.id}`}>
                      {renderTopicHeader(topic, tIdx)}
                      <div>
                        {topic.blocks.map((block, bIdx) => {
                          if (block.kind === 'qa') qaCounter += 1;
                          return renderBlock(topic.id, block, bIdx, qaCounter);
                        })}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {styleConfig.includePageNumbers && (
              <div className="mt-10 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular">
                <span>أنشئ ملزمتك بنفسك</span>
                <span>1</span>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
