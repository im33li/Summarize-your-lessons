import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 40 * 1024 * 1024, // 40MB per individual PDF/image
    files: 30, // per chunked batch request
  },
});

function resolveApiKey(): string | undefined {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.API_KEY,
    process.env.GOOGLE_API_KEY,
  ];
  for (const val of candidates) {
    if (val && val.trim() && val.trim() !== 'MY_GEMINI_API_KEY') {
      return val.trim();
    }
  }
  return undefined;
}

function getGeminiClient(timeoutMs = 45000): GoogleGenAI {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const extractionResponseSchema = {
  type: Type.OBJECT,
  properties: {
    topics: {
      type: Type.ARRAY,
      description: 'Topics extracted verbatim from the uploaded pages/files in logical order.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'The exact topic, chapter, or section title as written in the source (or an accurate heading derived directly from the page header if missing).',
          },
          subtitle: {
            type: Type.STRING,
            description: 'Optional sub-title or lesson metadata if present in the source.',
          },
          blocks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                kind: {
                  type: Type.STRING,
                  enum: ['subheading', 'qa', 'definition', 'points', 'paragraph', 'note', 'table'],
                  description: 'One of: subheading, qa, definition, points, paragraph, note, table',
                },
                label: {
                  type: Type.STRING,
                  description: 'Original numbering or prefix label if present (e.g., س1, علل, تعريف, Q1, Note, 1).',
                },
                heading: {
                  type: Type.STRING,
                  description: 'Required string: question text (for qa), term/law name (for definition), heading (for subheading/points/note/table), or empty string for plain paragraph.',
                },
                body: {
                  type: Type.STRING,
                  description: 'Required string: full verbatim answer (for qa), verbatim definition (for definition), verbatim text (for paragraph/note), or empty string when using items/tableRows.',
                },
                items: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Used when kind is points: verbatim list items.',
                },
                tableHeaders: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Used when kind is table: column headers.',
                },
                tableRows: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  description: 'Used when kind is table: rows of cells.',
                },
              },
              required: ['kind', 'heading', 'body'],
            },
          },
        },
        required: ['title', 'blocks'],
      },
    },
  },
  required: ['topics'],
};

function buildSystemInstruction(params: {
  track: string;
  subjectName: string;
  arrangementMode: string;
  customArrangement: string;
}): string {
  const trackDesc =
    params.track === 'distinguished_en'
      ? 'مدارس المتميزين (المادة باللغة الإنكليزية مع إمكانية وجود مصطلحات علمية ومعادلات).'
      : params.track === 'bilingual'
        ? 'مدارس ثنائية اللغة (مزيج من العربية والإنكليزية — حافظ على كل لغة كما هي تماماً دون ترجمة إضافية).'
        : 'مدارس عادية (المادة باللغة العربية، مع الحفاظ على أي رموز أو معادلات أو مصطلحات إنكليزية كما وردت).';

  const arrangementDesc =
    params.arrangementMode === 'stacked'
      ? 'رتّب المحتوى بأسلوب سطر تحت سطر واضح ومنفصل (السؤال في سطر والجواب أو الشرح تحته مباشرة).'
      : params.arrangementMode === 'numbered'
        ? 'استخدم ترقيماً مرتباً ومنظماً للأسئلة والنقاط والفقرات (مثل س1، س2 أو 1، 2، 3) مع الحفاظ على النص الأصلي.'
        : params.arrangementMode === 'inline_spaced'
          ? 'افصل بين المصطلح/السؤال وبين شرحه/جوابه بشكل واضح ومنظم ليُعرض على نفس السطر بتباعد مريح.'
          : `اتبع طريقة الترتيب التي كتبها المستخدم حرفياً: "${params.customArrangement || 'تنظيم واضح ومرتب حسب المواضيع'}".`;

  return `أنت خبير متخصص في رقمنة وتنسيق الملازم الدراسية (منصة "أنشئ ملزمتك بنفسك").
مهمتك الأساسية والمقدسة:
1. استخراج النص الموجود في الصور (بما فيها خط اليد، دفاتر الطلاب، السبورة، صفحات الكتب) وملفات الـ PDF **حرفياً وبنفس المادة الأصلية تماماً بدون أي تعديل أو حذف أو اختصار مخل أو إعادة صياغة**.
2. دورك هو "الترتيب والتنظيم البصري وتصنيف العناصر" فقط (فصل المواضيع، تمييز الأسئلة عن الأجوبة، تمييز التعاريف والقوانين، تمييز الملاحظات، استخراج النقاط والجداول) لتبدو الملزمة مرتبة ومريحة للعين أكثر من خط اليد.
3. السياق الدراسي:
   - نوع المسار: ${trackDesc}
   - المادة الدراسية: ${params.subjectName || 'مادة دراسية'}
   - أسلوب الترتيب المطلوب: ${arrangementDesc}
4. قواعد صارمة:
   - لا تُضف معلومات من خارج الملفات المرفقة، ولا تحذف أي جملة أو مثال أو مسألة أو تعليل من الملفات المرفقة.
   - حافظ على المعادلات الرياضية والكيميائية والفيزيائية والأرقام والوحدات بدقة تامة.
   - إذا كان هناك سؤال وجواب (أو تعليل وجوابه، أو مسألة وحلها) ضعها في block نوعه "qa" حيث heading هو نص السؤال و body هو نص الجواب الكامل.
   - إذا كان هناك تعريف أو قانون أو قاعدة ضعها في block نوعه "definition" حيث heading هو اسم المصطلح/القانون و body هو نصه الحرفي.
   - إذا كانت هناك نقاط أو تعداد أو خطوات ضعها في block نوعه "points" مع items.
   - إذا كانت هناك مقارنة أو جدول ضعها في block نوعه "table" مع tableHeaders و tableRows.
   - إذا كانت هناك ملاحظة أو تنبيه مهم ضعها في block نوعه "note".
   - إذا كان هناك عنوان فرعي داخل الموضوع ضعها في block نوعه "subheading".
   - أي نص سردي أو شرح عام ضعه في block نوعه "paragraph".
   - قسّم المحتوى بذكاء إلى topics حسب عناوين المواضيع/الفصول الموجودة في الصفحات المرفقة.
   - أعد النتيجة حصراً بصيغة JSON مطابقة للـ schema المطلوب.`;
}

let hydrogenCooldownUntil = 0;

function isTransientError(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    status === 504 ||
    msg.includes('aborted') ||
    msg.includes('timeout') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      if (isTransientError(err) && attempt < maxRetries - 1) {
        await new Promise((r) => setTimeout(r, 700 * Math.pow(2, attempt)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function generateStructuredWithFallback(
  contents: unknown,
  systemInstruction: string
) {
  const now = Date.now();
  const tryHydrogenFirst = now >= hydrogenCooldownUntil;

  if (tryHydrogenFirst) {
    try {
      const primaryAi = getGeminiClient(9000);
      return await primaryAi.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contents as Parameters<typeof primaryAi.models.generateContent>[0]['contents'],
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: extractionResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch (err: unknown) {
      if (!isTransientError(err)) {
        throw err;
      }
      // Temporarily route batches to gemini-3.5-flash-lite for 5 minutes
      hydrogenCooldownUntil = Date.now() + 5 * 60 * 1000;
    }
  }

  const fallbackAi = getGeminiClient(45000);
  return await callGeminiWithRetry(
    () =>
      fallbackAi.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: contents as Parameters<typeof fallbackAi.models.generateContent>[0]['contents'],
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: extractionResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      }),
    3
  );
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === 'MISSING_API_KEY') {
    return {
      status: 500,
      message: 'مفتاح الذكاء الاصطناعي غير مضبوط على الخادم. يرجى التأكد من حفظ التطبيق أو تفعيله في Settings > Secrets.',
    };
  }
  const status = (err as { status?: number })?.status;
  if (status === 403 || status === 400 || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'تعذّر التحقق من صلاحية مفتاح API. يرجى التحقق منه من قائمة Settings > Secrets.',
    };
  }
  if (status === 503 || msg.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message: 'يواجه الخادم ضغطاً مؤقتاً الآن، يرجى الانتظار بضع ثوانٍ والمحاولة مجدداً.',
    };
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'تم الوصول إلى حد الطلبات المؤقت، يرجى الانتظار قليلاً والمحاولة مجدداً.',
    };
  }
  return {
    status: 500,
    message: `حدث خطأ أثناء قراءة وتنظيم الملفات: ${msg}`,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(resolveApiKey()) });
});

// ---------------------------------------------------------------------------
// Developer Admin Config & Secret Code Persistence
// ---------------------------------------------------------------------------
const DATA_DIR = path.resolve(__dirname, 'data');
const SECRET_FILE = path.join(DATA_DIR, 'admin-secret.json');
const CONFIG_FILE = path.join(DATA_DIR, 'admin-config.json');
const INITIAL_ADMIN_SECRET = (process.env.ADMIN_SECRET_CODE || 'alikarrar07751444802').trim();

interface StoredSecretRecord {
  salt: string;
  hash: string;
  updatedAt: number;
}

export interface ServerGlobalSiteConfig {
  configVersion: number;
  defaultTheme: 'light' | 'dark';
  defaultLanguage: 'ar' | 'ku' | 'en';
  defaultBaseTintId: string;
  defaultCustomBaseTintHex: string;
  defaultAccentId: string;
  defaultCustomAccentHex: string;
  welcomeGreeting: string;
  welcomeSubtitle: string;
  welcomeDescription: string;
  welcomeImageDataUrl: string;
  appIconType: 'preset' | 'custom';
  appIconPreset: 'book' | 'graduation' | 'layers' | 'feather' | 'sparkles';
  appIconCustomDataUrl: string;
  announcement: {
    enabled: boolean;
    title: string;
    message: string;
    imageDataUrl: string;
    linkUrl: string;
    linkLabel: string;
    accentHex: string;
    updatedAt: number;
  };
}

const DEFAULT_SERVER_SITE_CONFIG: ServerGlobalSiteConfig = {
  configVersion: 1,
  defaultTheme: 'light',
  defaultLanguage: 'ar',
  defaultBaseTintId: 'neutral',
  defaultCustomBaseTintHex: '#dc2626',
  defaultAccentId: 'royal_blue',
  defaultCustomAccentHex: '#1e40af',
  welcomeGreeting: '',
  welcomeSubtitle: '',
  welcomeDescription: '',
  welcomeImageDataUrl: '',
  appIconType: 'preset',
  appIconPreset: 'book',
  appIconCustomDataUrl: '',
  announcement: {
    enabled: false,
    title: '',
    message: '',
    imageDataUrl: '',
    linkUrl: '',
    linkLabel: '',
    accentHex: '#1e40af',
    updatedAt: 0,
  },
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function hashSecret(plain: string, salt?: string): StoredSecretRecord {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived, updatedAt: Date.now() };
}

function readOrInitSecret(): StoredSecretRecord {
  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(SECRET_FILE, 'utf-8')) as StoredSecretRecord;
      if (parsed?.salt && parsed?.hash) {
        return parsed;
      }
    } catch {
      // fall through to re-init
    }
  }
  const initial = hashSecret(INITIAL_ADMIN_SECRET);
  fs.writeFileSync(SECRET_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  return initial;
}

function verifySecretCode(candidate: unknown): boolean {
  if (typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  const stored = readOrInitSecret();
  const derivedBuf = crypto.scryptSync(trimmed, stored.salt, 64);
  const storedBuf = Buffer.from(stored.hash, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

function sanitizeImageDataUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const s = val.trim();
  if (!s) return '';
  if (s.startsWith('data:image/') && s.length <= 4 * 1024 * 1024) {
    return s;
  }
  return '';
}

function sanitizeHexColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

function sanitizeLinkUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, 500);
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || /^tel:/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function readOrInitSiteConfig(): ServerGlobalSiteConfig {
  ensureDataDir();
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      return {
        ...DEFAULT_SERVER_SITE_CONFIG,
        ...raw,
        announcement: {
          ...DEFAULT_SERVER_SITE_CONFIG.announcement,
          ...(raw?.announcement || {}),
        },
      };
    } catch {
      // fall through
    }
  }
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_SERVER_SITE_CONFIG, null, 2), 'utf-8');
  return DEFAULT_SERVER_SITE_CONFIG;
}

app.get('/api/admin/config', (_req, res) => {
  const config = readOrInitSiteConfig();
  res.json({ config });
});

app.post('/api/admin/verify-code', (req, res) => {
  const code = req.body?.code;
  if (!verifySecretCode(code)) {
    res.status(401).json({ ok: false, error: 'الكود السري غير صحيح.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/admin/config', (req, res) => {
  const { code, config: incoming } = req.body || {};
  if (!verifySecretCode(code)) {
    res.status(401).json({ ok: false, error: 'الكود السري غير صحيح.' });
    return;
  }
  if (!incoming || typeof incoming !== 'object') {
    res.status(400).json({ ok: false, error: 'بيانات الإعدادات غير صالحة.' });
    return;
  }

  const current = readOrInitSiteConfig();
  const validLang = ['ar', 'ku', 'en'].includes(incoming.defaultLanguage)
    ? incoming.defaultLanguage
    : current.defaultLanguage;
  const validTheme = incoming.defaultTheme === 'dark' ? 'dark' : 'light';
  const validIconPreset = ['book', 'graduation', 'layers', 'feather', 'sparkles'].includes(
    incoming.appIconPreset
  )
    ? incoming.appIconPreset
    : current.appIconPreset;
  const validIconType = incoming.appIconType === 'custom' ? 'custom' : 'preset';

  const nextConfig: ServerGlobalSiteConfig = {
    configVersion: (current.configVersion || 1) + 1,
    defaultTheme: validTheme,
    defaultLanguage: validLang,
    defaultBaseTintId:
      typeof incoming.defaultBaseTintId === 'string' && incoming.defaultBaseTintId.trim()
        ? incoming.defaultBaseTintId.trim().slice(0, 40)
        : current.defaultBaseTintId,
    defaultCustomBaseTintHex: sanitizeHexColor(
      incoming.defaultCustomBaseTintHex,
      current.defaultCustomBaseTintHex
    ),
    defaultAccentId:
      typeof incoming.defaultAccentId === 'string' && incoming.defaultAccentId.trim()
        ? incoming.defaultAccentId.trim().slice(0, 40)
        : current.defaultAccentId,
    defaultCustomAccentHex: sanitizeHexColor(
      incoming.defaultCustomAccentHex,
      current.defaultCustomAccentHex
    ),
    welcomeGreeting:
      typeof incoming.welcomeGreeting === 'string'
        ? incoming.welcomeGreeting.slice(0, 200)
        : '',
    welcomeSubtitle:
      typeof incoming.welcomeSubtitle === 'string'
        ? incoming.welcomeSubtitle.slice(0, 200)
        : '',
    welcomeDescription:
      typeof incoming.welcomeDescription === 'string'
        ? incoming.welcomeDescription.slice(0, 1500)
        : '',
    welcomeImageDataUrl: sanitizeImageDataUrl(incoming.welcomeImageDataUrl),
    appIconType: validIconType,
    appIconPreset: validIconPreset,
    appIconCustomDataUrl: sanitizeImageDataUrl(incoming.appIconCustomDataUrl),
    announcement: {
      enabled: Boolean(incoming.announcement?.enabled),
      title:
        typeof incoming.announcement?.title === 'string'
          ? incoming.announcement.title.slice(0, 200)
          : '',
      message:
        typeof incoming.announcement?.message === 'string'
          ? incoming.announcement.message.slice(0, 1500)
          : '',
      imageDataUrl: sanitizeImageDataUrl(incoming.announcement?.imageDataUrl),
      linkUrl: sanitizeLinkUrl(incoming.announcement?.linkUrl),
      linkLabel:
        typeof incoming.announcement?.linkLabel === 'string'
          ? incoming.announcement.linkLabel.slice(0, 80)
          : '',
      accentHex: sanitizeHexColor(incoming.announcement?.accentHex, '#1e40af'),
      updatedAt: Date.now(),
    },
  };

  ensureDataDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(nextConfig, null, 2), 'utf-8');
  res.json({ ok: true, config: nextConfig });
});

app.post('/api/admin/change-code', (req, res) => {
  const { oldCode, newCode } = req.body || {};
  if (!verifySecretCode(oldCode)) {
    res.status(401).json({ ok: false, error: 'الكود السري القديم غير صحيح.' });
    return;
  }
  if (typeof newCode !== 'string' || newCode.trim().length < 4) {
    res.status(400).json({
      ok: false,
      error: 'يجب أن يتكون الكود السري الجديد من 4 أحرف أو أرقام على الأقل.',
    });
    return;
  }
  const updated = hashSecret(newCode.trim());
  ensureDataDir();
  fs.writeFileSync(SECRET_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  res.json({ ok: true });
});

function parseTopicsResponse(raw: string | undefined): unknown[] {
  const cleaned = (raw ?? '{"topics":[]}')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned);
  return Array.isArray(parsed?.topics) ? parsed.topics : [];
}

function handleBatchUpload(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  upload.array('files', 30)(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    const code = (err as { code?: string })?.code;
    if (code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        error: 'حجم أحد الملفات المرفوعة كبير جداً للطلب الواحد. سيتم تقسيمه تلقائياً أو يمكنك تقليل حجمه.',
      });
      return;
    }
    res.status(400).json({
      error: `تعذّر استلام الملفات: ${err instanceof Error ? err.message : 'خطأ في الرفع'}`,
    });
  });
}

app.post('/api/malzama/extract-batch', handleBatchUpload, async (req, res) => {
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      res.status(400).json({ error: 'لم يتم إرفاق أي ملفات في هذه الدفعة.' });
      return;
    }

    const track = String(req.body.track || 'arabic');
    const subjectName = String(req.body.subjectName || '');
    const arrangementMode = String(req.body.arrangementMode || 'stacked');
    const customArrangement = String(req.body.customArrangement || '');
    const batchIndex = Number(req.body.batchIndex || 1);
    const totalBatches = Number(req.body.totalBatches || 1);
    const previousTopicTitle = String(req.body.previousTopicTitle || '');

    getGeminiClient();

    const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];

    for (const file of files) {
      const mimeType =
        file.mimetype ||
        (file.originalname.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
      parts.push({
        inlineData: {
          mimeType,
          data: file.buffer.toString('base64'),
        },
      });
    }

    const continuationHint = previousTopicTitle
      ? `ملاحظة: آخر موضوع في الدفعة السابقة كان بعنوان "${previousTopicTitle}". إذا كانت الصفحة الأولى هنا تكملة لنفس الموضوع دون عنوان جديد، استخدم نفس العنوان "${previousTopicTitle}" لدمجهما بسلاسة.`
      : '';

    parts.push({
      text: `هذه الدفعة رقم ${batchIndex} من أصل ${totalBatches} (تحتوي على ${files.length} ملف/صفحة بالترتيب: ${files.map((f) => f.originalname).join('، ')}).
${continuationHint}
قم باستخراج كل المحتوى الموجود في هذه الملفات حرفياً دون أي تعديل أو حذف، وقسّمه حسب المواضيع والعناصر (أسئلة، أجوبة، تعاريف، نقاط، ملاحظات، جداول، فقرات) وفق التعليمات.`,
    });

    const systemInstruction = buildSystemInstruction({
      track,
      subjectName,
      arrangementMode,
      customArrangement,
    });

    const response = await generateStructuredWithFallback({ parts }, systemInstruction);
    const topics = parseTopicsResponse(response.text);
    res.json({ topics });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/malzama/organize-text', async (req, res) => {
  try {
    const { text, track, subjectName, arrangementMode, customArrangement } = req.body || {};
    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'يرجى إدخال النص المراد ترتيبه في الملزمة.' });
      return;
    }

    getGeminiClient();

    const systemInstruction = buildSystemInstruction({
      track: String(track || 'arabic'),
      subjectName: String(subjectName || ''),
      arrangementMode: String(arrangementMode || 'stacked'),
      customArrangement: String(customArrangement || ''),
    });

    const response = await generateStructuredWithFallback(
      `رتّب وصنّف هذا النص الدراسي حرفياً بدون أي تعديل أو حذف إلى مواضيع وعناصر ملزمة:\n\n${text}`,
      systemInstruction
    );

    const topics = parseTopicsResponse(response.text);
    res.json({ topics });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.use(
  '/api',
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Malzama Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
