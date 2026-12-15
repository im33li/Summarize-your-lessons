import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { TopBar } from './components/TopBar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { SubjectSection } from './components/SubjectSection';
import { UploadSection } from './components/UploadSection';
import { StyleSection } from './components/StyleSection';
import { ArrangementSection } from './components/ArrangementSection';
import { MalzamaPreview } from './components/MalzamaPreview';
import { SettingsModal } from './components/SettingsModal';
import { SecretCodeModal } from './components/SecretCodeModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AnnouncementBanner } from './components/AnnouncementBanner';
import {
  ArrangementConfig,
  BlockKind,
  MalzamaBlock,
  MalzamaDocument,
  MalzamaStyleConfig,
  MalzamaTopic,
  ProcessingState,
  StudioStep,
  SubjectConfig,
  UploadedSource,
} from './types/malzama';
import {
  DEFAULT_STYLE_CONFIG,
  SAMPLE_MALZAMA_BY_TRACK,
  SUBJECTS_BY_TRACK,
} from './data/presets';
import {
  buildUploadBatches,
  compressImageForOcr,
  MAX_IMAGES_LIMIT,
  MAX_PDFS_LIMIT,
} from './utils/imageCompress';
import { iteratePdfAsImageBatches } from './utils/pdfSplitter';
import {
  AppPreferences,
  DEFAULT_APP_PREFERENCES,
  DEFAULT_GLOBAL_SITE_CONFIG,
  GlobalSiteConfig,
} from './types/settings';
import {
  applyThemeAndColors,
  updateDocumentFavicon,
} from './utils/themeColors';
import { TRANSLATIONS } from './data/i18n';

const STORAGE_STYLE_KEY = 'malzama_style_v1';
const STORAGE_ARRANGEMENT_KEY = 'malzama_arrangement_v1';
const STORAGE_PREFS_KEY = 'malzama_app_prefs_v1';
const STORAGE_GLOBAL_VER_KEY = 'malzama_global_cfg_ver_v1';
const STORAGE_DISMISSED_ANN_KEY = 'malzama_dismissed_ann_v1';

const VALID_KINDS: BlockKind[] = [
  'subheading',
  'qa',
  'definition',
  'points',
  'paragraph',
  'note',
  'table',
];

function createUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

interface RawTopicPayload {
  title?: string;
  subtitle?: string;
  blocks?: Array<{
    kind?: string;
    label?: string;
    heading?: string;
    body?: string;
    items?: string[];
    tableHeaders?: string[];
    tableRows?: string[][];
  }>;
}

function normalizeAndMergeTopics(
  existing: MalzamaTopic[],
  incoming: RawTopicPayload[]
): MalzamaTopic[] {
  const merged = [...existing];

  for (const rawTopic of incoming) {
    const cleanTitle = (rawTopic.title || 'موضوع دراسي').trim();
    const rawBlocks = Array.isArray(rawTopic.blocks) ? rawTopic.blocks : [];

    const normalizedBlocks: MalzamaBlock[] = rawBlocks
      .map((b) => {
        const kind: BlockKind = VALID_KINDS.includes(b.kind as BlockKind)
          ? (b.kind as BlockKind)
          : 'paragraph';
        return {
          id: createUid('blk'),
          kind,
          label: b.label?.trim() || undefined,
          heading: b.heading?.trim() || undefined,
          body: b.body?.trim() || undefined,
          items: Array.isArray(b.items)
            ? b.items.map((x) => String(x).trim()).filter(Boolean)
            : undefined,
          tableHeaders: Array.isArray(b.tableHeaders)
            ? b.tableHeaders.map((x) => String(x).trim())
            : undefined,
          tableRows: Array.isArray(b.tableRows)
            ? b.tableRows.map((row) =>
                Array.isArray(row) ? row.map((cell) => String(cell).trim()) : []
              )
            : undefined,
        };
      })
      .filter(
        (b) =>
          Boolean(b.heading) ||
          Boolean(b.body) ||
          (b.items && b.items.length > 0) ||
          (b.tableHeaders && b.tableHeaders.length > 0)
      );

    if (normalizedBlocks.length === 0) continue;

    const last = merged[merged.length - 1];
    if (last && last.title.toLowerCase() === cleanTitle.toLowerCase()) {
      merged[merged.length - 1] = {
        ...last,
        blocks: [...last.blocks, ...normalizedBlocks],
      };
    } else {
      merged.push({
        id: createUid('top'),
        title: cleanTitle,
        subtitle: rawTopic.subtitle?.trim() || undefined,
        blocks: normalizedBlocks,
      });
    }
  }

  return merged;
}

export default function App() {
  const [view, setView] = useState<'welcome' | 'studio'>('welcome');
  const [activeStep, setActiveStep] = useState<StudioStep>('subject');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [secretPromptOpen, setSecretPromptOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [verifiedAdminCode, setVerifiedAdminCode] = useState('');
  const [globalConfig, setGlobalConfig] = useState<GlobalSiteConfig>(DEFAULT_GLOBAL_SITE_CONFIG);
  const [dismissedAnnouncementAt, setDismissedAnnouncementAt] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(STORAGE_DISMISSED_ANN_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const [appPrefs, setAppPrefs] = useState<AppPreferences>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PREFS_KEY);
      if (saved) {
        return { ...DEFAULT_APP_PREFERENCES, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_APP_PREFERENCES;
  });

  const t = TRANSLATIONS[appPrefs.language] || TRANSLATIONS.ar;

  const [subjectConfig, setSubjectConfig] = useState<SubjectConfig>(() => {
    const first = SUBJECTS_BY_TRACK.arabic[0];
    return {
      track: 'arabic',
      subjectId: first.id,
      subjectName: first.labelAr,
      customSubjectName: '',
      gradeLevel: 'السادس العلمي',
      malzamaTitle: `ملزمة ${first.labelAr}`,
      authorName: '',
    };
  });

  const [sources, setSources] = useState<UploadedSource[]>([]);
  const [rawNotesText, setRawNotesText] = useState('');
  const [uploadWarning, setUploadWarning] = useState<string | null>(null);

  const [styleConfig, setStyleConfig] = useState<MalzamaStyleConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_STYLE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_STYLE_CONFIG,
          ...parsed,
          colors: { ...DEFAULT_STYLE_CONFIG.colors, ...(parsed.colors || {}) },
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STYLE_CONFIG;
  });

  const [arrangementConfig, setArrangementConfig] = useState<ArrangementConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ARRANGEMENT_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return {
      mode: 'stacked',
      customInstructions: '',
      inlineGap: 'normal',
      numberingStyle: 'arabic_qa',
    };
  });

  const [generatedDoc, setGeneratedDoc] = useState<MalzamaDocument | null>(null);
  const [processing, setProcessing] = useState<ProcessingState>({
    status: 'idle',
    currentBatch: 0,
    totalBatches: 0,
    processedFiles: 0,
    totalFiles: 0,
    currentLabel: '',
  });

  const abortRef = useRef<AbortController | null>(null);
  const exportTriggerRef = useRef<(() => void) | null>(null);
  const sourcesRef = useRef<UploadedSource[]>(sources);
  sourcesRef.current = sources;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STYLE_KEY, JSON.stringify(styleConfig));
    } catch {
      // ignore
    }
  }, [styleConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ARRANGEMENT_KEY, JSON.stringify(arrangementConfig));
    } catch {
      // ignore
    }
  }, [arrangementConfig]);

  useEffect(() => {
    return () => {
      for (const s of sourcesRef.current) {
        if (s.previewUrl) URL.revokeObjectURL(s.previewUrl);
      }
    };
  }, []);

  // Load global developer configuration on mount
  useEffect(() => {
    let active = true;
    fetch('/api/admin/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.config) return;
        const cfg = {
          ...DEFAULT_GLOBAL_SITE_CONFIG,
          ...data.config,
          announcement: {
            ...DEFAULT_GLOBAL_SITE_CONFIG.announcement,
            ...(data.config.announcement || {}),
          },
        } as GlobalSiteConfig;
        setGlobalConfig(cfg);

        const appliedVer = Number(localStorage.getItem(STORAGE_GLOBAL_VER_KEY) || 0);
        const hasLocalPrefs = Boolean(localStorage.getItem(STORAGE_PREFS_KEY));
        if (!hasLocalPrefs || appliedVer < cfg.configVersion) {
          setAppPrefs({
            theme: cfg.defaultTheme,
            language: cfg.defaultLanguage,
            baseTintId: cfg.defaultBaseTintId,
            customBaseTintHex: cfg.defaultCustomBaseTintHex,
            accentId: cfg.defaultAccentId,
            customAccentHex: cfg.defaultCustomAccentHex,
          });
          localStorage.setItem(STORAGE_GLOBAL_VER_KEY, String(cfg.configVersion));
        }
      })
      .catch(() => {
        // fallback cleanly to defaults
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(appPrefs));
    } catch {
      // ignore
    }
    applyThemeAndColors(appPrefs);
  }, [appPrefs]);

  useEffect(() => {
    const accent =
      appPrefs.customAccentHex || globalConfig.defaultCustomAccentHex || '#1e40af';
    updateDocumentFavicon(globalConfig, accent);
  }, [globalConfig, appPrefs.customAccentHex]);

  const activeDocument = useMemo<MalzamaDocument>(() => {
    if (generatedDoc) return generatedDoc;
    return SAMPLE_MALZAMA_BY_TRACK[subjectConfig.track];
  }, [generatedDoc, subjectConfig.track]);

  const scrollToStart = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const timer = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 230);
    return () => window.clearTimeout(timer);
  }, [view, activeStep]);

  const handleGoWelcome = () => {
    setView('welcome');
    scrollToStart();
  };

  const handleEnterStudio = (step: StudioStep = 'subject') => {
    setActiveStep(step);
    setView('studio');
    scrollToStart();
  };

  const handleSelectStep = (step: StudioStep) => {
    setActiveStep(step);
    scrollToStart();
  };

  const handleAddFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setUploadWarning(null);
    let currentImages = sources.filter((s) => s.kind === 'image').length;
    let currentPdfs = sources.filter((s) => s.kind === 'pdf').length;
    const warnings: string[] = [];
    const accepted: UploadedSource[] = [];

    for (const file of incoming) {
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImage =
        file.type.startsWith('image/') ||
        /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(file.name);

      if (!isPdf && !isImage) {
        warnings.push(`تم تجاهل "${file.name}" لأنه ليس صورة أو ملف PDF.`);
        continue;
      }

      if (isImage) {
        if (currentImages >= MAX_IMAGES_LIMIT) {
          warnings.push(`وصلت للحد الأقصى للصور (${MAX_IMAGES_LIMIT} صورة).`);
          continue;
        }
        currentImages++;
        accepted.push({
          id: createUid('img'),
          file,
          name: file.name,
          size: file.size,
          kind: 'image',
          previewUrl: URL.createObjectURL(file),
          addedAt: Date.now(),
        });
      } else {
        if (currentPdfs >= MAX_PDFS_LIMIT) {
          warnings.push(`وصلت للحد الأقصى لملفات PDF (${MAX_PDFS_LIMIT} ملف).`);
          continue;
        }
        currentPdfs++;
        accepted.push({
          id: createUid('pdf'),
          file,
          name: file.name,
          size: file.size,
          kind: 'pdf',
          addedAt: Date.now(),
        });
      }
    }

    if (warnings.length > 0) {
      setUploadWarning(warnings.slice(0, 2).join(' '));
    }

    if (accepted.length > 0) {
      setSources((prev) => [...prev, ...accepted]);
    }
  };

  const handleRemoveSource = (id: string) => {
    setSources((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((s) => s.id !== id);
    });
  };

  const handleMoveSource = (id: string, direction: 'up' | 'down') => {
    setSources((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const nextIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const handleClearSources = () => {
    for (const s of sources) {
      if (s.previewUrl) URL.revokeObjectURL(s.previewUrl);
    }
    setSources([]);
    setUploadWarning(null);
  };

  const handleCancelGenerate = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setProcessing({
      status: 'idle',
      currentBatch: 0,
      totalBatches: 0,
      processedFiles: 0,
      totalFiles: 0,
      currentLabel: '',
    });
  };

  const handleGenerateMalzama = async () => {
    const hasFiles = sources.length > 0;
    const hasText = rawNotesText.trim().length > 0;
    if (!hasFiles && !hasText) return;

    const controller = new AbortController();
    abortRef.current = controller;

    const batches = buildUploadBatches(sources);
    const totalSteps = batches.length + (hasText ? 1 : 0);
    let accumulatedTopics: MalzamaTopic[] = [];
    let processedFileCount = 0;

    const postJsonOrForm = async (
      url: string,
      init: RequestInit
    ): Promise<{ topics?: RawTopicPayload[] }> => {
      let lastError: Error = new Error('تعذّر إتمام الطلب.');
      for (let attempt = 0; attempt < 2; attempt++) {
        if (controller.signal.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        try {
          const res = await fetch(url, { ...init, signal: controller.signal });
          const rawBody = await res.text();
          let payload: { topics?: RawTopicPayload[]; error?: string } = {};
          try {
            payload = rawBody ? JSON.parse(rawBody) : {};
          } catch {
            if (res.status === 413) {
              throw new Error('حجم هذه الدفعة كبير جداً على الخادم. يرجى تقسيم الملفات الكبيرة.');
            }
            if (res.status === 502 || res.status === 503 || res.status === 504 || res.status === 500) {
              lastError = new Error(
                `استغرق الخادم وقتاً أطول من المعتاد (رمز ${res.status}). أعد المحاولة الآن.`
              );
              await new Promise((r) => setTimeout(r, 1200));
              continue;
            }
            throw new Error(`استجابة غير متوقعة من الخادم (رمز ${res.status}).`);
          }

          if (!res.ok) {
            if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt === 0) {
              lastError = new Error(payload?.error || `ضغط مؤقت على الخادم (${res.status}).`);
              await new Promise((r) => setTimeout(r, 1200));
              continue;
            }
            throw new Error(payload?.error || `تعذّرت معالجة الدفعة (رمز ${res.status}).`);
          }

          return payload;
        } catch (err: unknown) {
          if ((err as { name?: string })?.name === 'AbortError') throw err;
          if (err instanceof TypeError) {
            lastError = new Error('انقطع الاتصال المؤقت بالخادم أثناء إرسال الدفعة.');
            if (attempt === 0) {
              await new Promise((r) => setTimeout(r, 1200));
              continue;
            }
          }
          throw err instanceof Error ? err : lastError;
        }
      }
      throw lastError;
    };

    const sendFilesChunk = async (
      chunkFiles: File[],
      batchLabel: string,
      batchNum: number,
      totalBatchCount: number
    ) => {
      const formData = new FormData();
      formData.append('track', subjectConfig.track);
      formData.append('subjectName', subjectConfig.subjectName);
      formData.append('arrangementMode', arrangementConfig.mode);
      formData.append('customArrangement', arrangementConfig.customInstructions);
      formData.append('batchIndex', String(batchNum));
      formData.append('totalBatches', String(totalBatchCount));
      if (accumulatedTopics.length > 0) {
        formData.append(
          'previousTopicTitle',
          accumulatedTopics[accumulatedTopics.length - 1].title
        );
      }

      for (const f of chunkFiles) {
        formData.append('files', f, f.name);
      }

      setProcessing((prev) => ({
        ...prev,
        status: 'processing',
        currentLabel: batchLabel,
      }));

      const payload = await postJsonOrForm('/api/malzama/extract-batch', {
        method: 'POST',
        body: formData,
      });

      accumulatedTopics = normalizeAndMergeTopics(accumulatedTopics, payload.topics || []);

      if (accumulatedTopics.length > 0) {
        setGeneratedDoc({
          id: createUid('doc'),
          isSample: false,
          generatedAt: new Date().toLocaleTimeString('ar-IQ'),
          sourceFileCount: processedFileCount,
          topics: accumulatedTopics,
        });
      }
    };

    try {
      setProcessing({
        status: 'compressing',
        currentBatch: 0,
        totalBatches: totalSteps,
        processedFiles: 0,
        totalFiles: sources.length,
        currentLabel: 'جاري تجهيز الملفات وتحسين وضوح الصور للقراءة الحرفية...',
      });

      for (let i = 0; i < batches.length; i++) {
        if (controller.signal.aborted) return;
        const batch = batches[i];
        const firstItem = batch[0];

        setProcessing({
          status: 'processing',
          currentBatch: i + 1,
          totalBatches: totalSteps,
          processedFiles: processedFileCount,
          totalFiles: sources.length,
          currentLabel: `تجهيز الدفعة ${i + 1} من ${batches.length} (${firstItem.name})...`,
        });

        if (firstItem.kind === 'pdf') {
          let splitSucceeded = false;
          try {
            let chunkNum = 0;
            for await (const pageBatch of iteratePdfAsImageBatches(
              firstItem.file,
              3,
              controller.signal
            )) {
              if (controller.signal.aborted) return;
              chunkNum += 1;
              const firstPage = pageBatch[0]?.pageNumber ?? 1;
              const lastPage = pageBatch[pageBatch.length - 1]?.pageNumber ?? firstPage;
              const totalPages = pageBatch[0]?.totalPages ?? lastPage;
              await sendFilesChunk(
                pageBatch.map((p) => p.file),
                `قراءة ملف ${firstItem.name} — الصفحات ${firstPage} إلى ${lastPage} من أصل ${totalPages}...`,
                chunkNum,
                Math.max(1, Math.ceil(totalPages / 3))
              );
              splitSucceeded = true;
            }
          } catch (pdfErr) {
            if ((pdfErr as { name?: string })?.name === 'AbortError') throw pdfErr;
            // Fallback to raw PDF upload only if reasonably sized (< 18MB)
            if (firstItem.size <= 18 * 1024 * 1024) {
              await sendFilesChunk(
                [firstItem.file],
                `قراءة ملف PDF (${firstItem.name})...`,
                i + 1,
                batches.length
              );
              splitSucceeded = true;
            } else {
              throw new Error(
                `تعذّرت قراءة ملف PDF الكبير (${firstItem.name}). تأكد أنه غير محمي بكلمة مرور.`
              );
            }
          }
          if (!splitSucceeded && !controller.signal.aborted) {
            await sendFilesChunk(
              [firstItem.file],
              `قراءة ملف PDF (${firstItem.name})...`,
              i + 1,
              batches.length
            );
          }
        } else {
          const compressedImages: File[] = [];
          for (const item of batch) {
            compressedImages.push(await compressImageForOcr(item.file));
          }
          await sendFilesChunk(
            compressedImages,
            `قراءة وتنظيم الدفعة ${i + 1} من ${batches.length} (${firstItem.name}${batch.length > 1 ? ` + ${batch.length - 1}` : ''})...`,
            i + 1,
            batches.length
          );
        }

        processedFileCount += batch.length;
        if (accumulatedTopics.length > 0) {
          setGeneratedDoc({
            id: createUid('doc'),
            isSample: false,
            generatedAt: new Date().toLocaleTimeString('ar-IQ'),
            sourceFileCount: processedFileCount,
            topics: accumulatedTopics,
          });
        }
      }

      if (hasText && !controller.signal.aborted) {
        setProcessing({
          status: 'processing',
          currentBatch: totalSteps,
          totalBatches: totalSteps,
          processedFiles: processedFileCount,
          totalFiles: sources.length,
          currentLabel: 'جاري تنسيق وتقسيم النص الإضافي حسب المواضيع...',
        });

        const payload = await postJsonOrForm('/api/malzama/organize-text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: rawNotesText,
            track: subjectConfig.track,
            subjectName: subjectConfig.subjectName,
            arrangementMode: arrangementConfig.mode,
            customArrangement: arrangementConfig.customInstructions,
          }),
        });

        accumulatedTopics = normalizeAndMergeTopics(accumulatedTopics, payload.topics || []);
      }

      if (accumulatedTopics.length === 0) {
        throw new Error(
          'لم يتم العثور على نص واضح داخل الملفات المرفقة. تأكد من وضوح الصور أو سلامة ملفات PDF.'
        );
      }

      setGeneratedDoc({
        id: createUid('doc'),
        isSample: false,
        generatedAt: new Date().toLocaleTimeString('ar-IQ'),
        sourceFileCount: sources.length,
        topics: accumulatedTopics,
      });

      setProcessing({
        status: 'done',
        currentBatch: totalSteps,
        totalBatches: totalSteps,
        processedFiles: sources.length,
        totalFiles: sources.length,
        currentLabel: 'تم إعداد الملزمة بنجاح!',
      });
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setProcessing({
        status: 'error',
        currentBatch: 0,
        totalBatches: totalSteps,
        processedFiles: processedFileCount,
        totalFiles: sources.length,
        currentLabel: '',
        errorMessage:
          err instanceof Error
            ? err.message
            : 'حدث خطأ غير متوقع أثناء إنشاء الملزمة. يرجى المحاولة مجدداً.',
      });
    } finally {
      abortRef.current = null;
    }
  };

  const handlePrimaryTopBarAction = () => {
    if (view === 'welcome') {
      handleEnterStudio('subject');
    } else {
      exportTriggerRef.current?.();
    }
  };

  const studioSteps: { id: StudioStep; num: string; label: string }[] = [
    { id: 'subject', num: '1', label: t.stepsShort.subject },
    { id: 'upload', num: '2', label: t.stepsShort.upload },
    { id: 'style', num: '3', label: t.stepsShort.style },
    { id: 'arrangement', num: '4', label: t.stepsShort.arrangement },
  ];

  const handleResetToGlobal = () => {
    setAppPrefs({
      theme: globalConfig.defaultTheme,
      language: globalConfig.defaultLanguage,
      baseTintId: globalConfig.defaultBaseTintId,
      customBaseTintHex: globalConfig.defaultCustomBaseTintHex,
      accentId: globalConfig.defaultAccentId,
      customAccentHex: globalConfig.defaultCustomAccentHex,
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[var(--app-bg)] text-slate-900 dark:text-slate-100 transition-colors">
        <TopBar
          view={view}
          activeStep={activeStep}
          onGoWelcome={handleGoWelcome}
          onNavigateStep={handleEnterStudio}
          onPrimaryAction={handlePrimaryTopBarAction}
          onOpenSettings={() => setSettingsOpen(true)}
          primaryLabel={view === 'welcome' ? t.startNow : t.downloadPdf}
          globalConfig={globalConfig}
          t={t}
        />

        <AnnouncementBanner
          announcement={globalConfig.announcement}
          dismissedAt={dismissedAnnouncementAt}
          onDismiss={(updatedAt) => {
            setDismissedAnnouncementAt(updatedAt);
            try {
              localStorage.setItem(STORAGE_DISMISSED_ANN_KEY, String(updatedAt));
            } catch {
              // ignore
            }
          }}
        />

        <AnimatePresence mode="wait">
          {view === 'welcome' ? (
            <motion.div
              key="welcome-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1"
            >
              <WelcomeScreen
                onStart={handleEnterStudio}
                t={t}
                language={appPrefs.language}
                globalConfig={globalConfig}
              />
            </motion.div>
          ) : (
            <motion.main
              key="studio-view"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8"
            >
              {/* Studio Two-Zone Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                {/* Configuration Deck */}
                <aside className="no-print lg:col-span-5 bg-[var(--app-surface)] rounded-2xl border border-[var(--app-border)] p-5 sm:p-6 transition-colors">
                  {/* Step Selector Strip */}
                  <div className="grid grid-cols-4 gap-1 p-1 bg-[var(--app-surface-alt)] rounded-xl mb-6">
                    {studioSteps.map((st) => {
                      const isActive = activeStep === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleSelectStep(st.id)}
                          className={`relative px-2 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer ${
                            isActive
                              ? 'text-app-accent'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="studio-step-pill"
                              transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                              className="absolute inset-0 bg-white dark:bg-slate-900 rounded-lg shadow-xs"
                            />
                          )}
                          <span className="relative z-10">
                            <span className="font-mono-tabular me-1">{st.num}.</span>
                            <span>{st.label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeStep}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {activeStep === 'subject' && (
                        <SubjectSection
                          config={subjectConfig}
                          onChange={setSubjectConfig}
                          onNext={() => handleSelectStep('upload')}
                          t={t}
                          language={appPrefs.language}
                        />
                      )}

                      {activeStep === 'upload' && (
                        <UploadSection
                          sources={sources}
                          rawNotesText={rawNotesText}
                          onAddFiles={handleAddFiles}
                          onRemoveSource={handleRemoveSource}
                          onMoveSource={handleMoveSource}
                          onClearAll={handleClearSources}
                          onRawNotesChange={setRawNotesText}
                          onNext={() => handleSelectStep('style')}
                          uploadWarning={uploadWarning}
                          t={t}
                          language={appPrefs.language}
                        />
                      )}

                      {activeStep === 'style' && (
                        <StyleSection
                          styleConfig={styleConfig}
                          onChange={setStyleConfig}
                          onNext={() => handleSelectStep('arrangement')}
                          t={t}
                          language={appPrefs.language}
                        />
                      )}

                      {activeStep === 'arrangement' && (
                        <ArrangementSection
                          config={arrangementConfig}
                          onChange={setArrangementConfig}
                          sourceCount={sources.length}
                          hasRawText={rawNotesText.trim().length > 0}
                          processing={processing}
                          onGenerate={handleGenerateMalzama}
                          onCancelGenerate={handleCancelGenerate}
                          t={t}
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </aside>

                {/* Live A4 Malzama Preview & Export Stage */}
                <section className="lg:col-span-7 bg-[var(--app-surface-alt)]/70 rounded-2xl border border-[var(--app-border)] p-4 sm:p-6 transition-colors">
                  <MalzamaPreview
                    document={activeDocument}
                    subjectConfig={subjectConfig}
                    styleConfig={styleConfig}
                    arrangementConfig={arrangementConfig}
                    onUpdateDocument={(updated) => setGeneratedDoc(updated)}
                    exportTriggerRef={exportTriggerRef}
                    t={t}
                  />
                </section>
              </div>
            </motion.main>
          )}
        </AnimatePresence>

        <footer className="no-print mt-auto border-t border-[var(--app-border)] bg-[var(--app-surface)] transition-colors">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{t.footer.left}</span>
            <span>{t.footer.right}</span>
          </div>
        </footer>

        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          preferences={appPrefs}
          onChange={setAppPrefs}
          onResetToGlobal={handleResetToGlobal}
          onTriggerDeveloperGate={() => {
            setSettingsOpen(false);
            setSecretPromptOpen(true);
          }}
          t={t}
        />

        <SecretCodeModal
          open={secretPromptOpen}
          onClose={() => setSecretPromptOpen(false)}
          onUnlocked={(code) => {
            setVerifiedAdminCode(code);
            setSecretPromptOpen(false);
            setAdminPanelOpen(true);
          }}
          t={t}
        />

        <AdminPanelModal
          open={adminPanelOpen}
          onClose={() => setAdminPanelOpen(false)}
          secretCode={verifiedAdminCode}
          onSecretCodeUpdated={(newCode) => setVerifiedAdminCode(newCode)}
          globalConfig={globalConfig}
          onGlobalConfigSaved={(nextCfg) => {
            setGlobalConfig(nextCfg);
            setAppPrefs({
              theme: nextCfg.defaultTheme,
              language: nextCfg.defaultLanguage,
              baseTintId: nextCfg.defaultBaseTintId,
              customBaseTintHex: nextCfg.defaultCustomBaseTintHex,
              accentId: nextCfg.defaultAccentId,
              customAccentHex: nextCfg.defaultCustomAccentHex,
            });
            try {
              localStorage.setItem(STORAGE_GLOBAL_VER_KEY, String(nextCfg.configVersion));
            } catch {
              // ignore
            }
          }}
          t={t}
        />
      </div>
    </MotionConfig>
  );
}
