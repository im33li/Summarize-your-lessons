import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  FileText,
  Image as ImageIcon,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { UploadedSource } from '../types/malzama';
import {
  formatFileSize,
  MAX_IMAGES_LIMIT,
  MAX_PDFS_LIMIT,
} from '../utils/imageCompress';
import { Translations } from '../data/i18n';
import { AppLanguage } from '../types/settings';

interface UploadSectionProps {
  sources: UploadedSource[];
  rawNotesText: string;
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveSource: (id: string) => void;
  onMoveSource: (id: string, direction: 'up' | 'down') => void;
  onClearAll: () => void;
  onRawNotesChange: (value: string) => void;
  onNext: () => void;
  uploadWarning?: string | null;
  t: Translations;
  language: AppLanguage;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  sources,
  rawNotesText,
  onAddFiles,
  onRemoveSource,
  onMoveSource,
  onClearAll,
  onRawNotesChange,
  onNext,
  uploadWarning,
  t,
  language,
}) => {
  const [activeInputTab, setActiveInputTab] = useState<'files' | 'text'>('files');
  const [filterKind, setFilterKind] = useState<'all' | 'image' | 'pdf'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const mixedInputRef = useRef<HTMLInputElement>(null);
  const ForwardArrow = language === 'en' ? ArrowRight : ArrowLeft;

  const stats = useMemo(() => {
    let imageCount = 0;
    let pdfCount = 0;
    let totalBytes = 0;
    for (const s of sources) {
      if (s.kind === 'image') imageCount++;
      else pdfCount++;
      totalBytes += s.size;
    }
    return { imageCount, pdfCount, totalBytes };
  }, [sources]);

  const filteredSources = useMemo(() => {
    return sources.filter((item) => {
      if (filterKind !== 'all' && item.kind !== filterKind) return false;
      if (searchQuery.trim() && !item.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [sources, filterKind, searchQuery]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold text-app-accent mb-1">{t.upload.kicker}</p>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.upload.title}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{t.upload.subtitle}</p>
      </div>

      {/* Mode Switch */}
      <div className="inline-flex items-center gap-1 p-1 bg-[var(--app-surface-alt)] rounded-lg border border-[var(--app-border)]">
        <button
          type="button"
          onClick={() => setActiveInputTab('files')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeInputTab === 'files'
              ? 'bg-[var(--app-surface)] text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t.upload.tabFiles} ({sources.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveInputTab('text')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            activeInputTab === 'text'
              ? 'bg-[var(--app-surface)] text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t.upload.tabText}
        </button>
      </div>

      {activeInputTab === 'files' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 bg-[var(--app-surface-alt)]/70 border border-[var(--app-border)] rounded-xl text-xs text-slate-600 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                {t.upload.imagesCount}{' '}
                <strong className="text-slate-900 dark:text-white font-mono-tabular">
                  {stats.imageCount} / {MAX_IMAGES_LIMIT}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span>
                {t.upload.pdfsCount}{' '}
                <strong className="text-slate-900 dark:text-white font-mono-tabular">
                  {stats.pdfCount} / {MAX_PDFS_LIMIT}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span>
                {t.upload.totalSize}{' '}
                <strong className="text-slate-900 dark:text-white font-mono-tabular">
                  {formatFileSize(stats.totalBytes)}
                </strong>
              </span>
            </div>
            {sources.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-red-700 dark:text-red-400 hover:text-red-800 font-semibold cursor-pointer"
              >
                {t.upload.clearAll}
              </button>
            )}
          </div>

          {uploadWarning && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed"
            >
              {uploadWarning}
            </div>
          )}

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-7 text-center transition-colors ${
              isDragging
                ? 'border-app-accent bg-app-accent-soft'
                : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]/40 hover:border-slate-400 dark:hover:border-slate-500'
            }`}
          >
            <Upload className="w-8 h-8 text-app-accent mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {t.upload.dropTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t.upload.dropSubtitle}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-app-accent hover:bg-app-accent-hover rounded-lg transition-colors cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                <span>{t.upload.pickImages}</span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:border-app-accent hover:text-app-accent rounded-lg transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>{t.upload.pickPdfs}</span>
              </motion.button>

              <button
                type="button"
                onClick={() => mixedInputRef.current?.click()}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                {t.upload.pickMixed}
              </button>
            </div>

            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) onAddFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) onAddFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={mixedInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) onAddFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          {sources.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
                  {(
                    [
                      { id: 'all', label: `${t.upload.filterAll} (${sources.length})` },
                      { id: 'image', label: `${t.upload.filterImages} (${stats.imageCount})` },
                      { id: 'pdf', label: `${t.upload.filterPdfs} (${stats.pdfCount})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterKind(tab.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        filterKind === tab.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {sources.length > 4 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.upload.searchPlaceholder}
                      className="w-full sm:w-52 ps-8 pe-3 py-1.5 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-app-accent"
                    />
                  </div>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto border border-[var(--app-border)] rounded-xl divide-y divide-[var(--app-border)] bg-[var(--app-surface)]">
                {filteredSources.map((src, idx) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    key={src.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono-tabular text-slate-400 w-6 shrink-0">
                        {idx + 1}.
                      </span>
                      {src.kind === 'image' && src.previewUrl ? (
                        <img
                          src={src.previewUrl}
                          alt={src.name}
                          className="w-9 h-9 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded bg-red-50 dark:bg-red-950/60 border border-red-100 dark:border-red-900 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4 text-red-700 dark:text-red-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {src.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                          {src.kind === 'pdf' ? t.upload.pdfLabel : t.upload.imageLabel} ·{' '}
                          {formatFileSize(src.size)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveSource(src.id, 'up')}
                        className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveSource(src.id, 'down')}
                        className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveSource(src.id)}
                        className="p-1.5 text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-2.5">
          <label
            htmlFor="raw-notes-area"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {t.upload.rawNotesLabel}
          </label>
          <textarea
            id="raw-notes-area"
            rows={9}
            value={rawNotesText}
            onChange={(e) => onRawNotesChange(e.target.value)}
            className="w-full p-4 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl leading-relaxed focus:outline-none focus:border-app-accent"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.upload.rawNotesHint}</p>
        </div>
      )}

      <div className="pt-4 flex justify-end">
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-app-accent hover:bg-app-accent-hover rounded-lg transition-colors cursor-pointer"
        >
          <span>{t.upload.nextBtn}</span>
          <ForwardArrow className="w-4 h-4" />
        </motion.button>
      </div>
    </div>
  );
};
