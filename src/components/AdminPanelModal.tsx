import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Check,
  Feather,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Megaphone,
  Moon,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  APP_ACCENT_PRESETS,
  AppIconPreset,
  AppLanguage,
  BASE_TINT_PRESETS,
  GlobalSiteConfig,
} from '../types/settings';
import { Translations } from '../data/i18n';
import { readImageAsDataUrl } from '../utils/themeColors';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  secretCode: string;
  onSecretCodeUpdated: (newCode: string) => void;
  globalConfig: GlobalSiteConfig;
  onGlobalConfigSaved: (next: GlobalSiteConfig) => void;
  t: Translations;
}

type AdminTab = 'theme' | 'welcome' | 'announcement' | 'icon' | 'security';

const ICON_PRESET_OPTIONS: {
  id: AppIconPreset;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'book', label: 'كتاب', icon: BookOpen },
  { id: 'graduation', label: 'قبعة تخرج', icon: GraduationCap },
  { id: 'layers', label: 'ملزمة طبقات', icon: Layers },
  { id: 'feather', label: 'ريشة قلم', icon: Feather },
  { id: 'sparkles', label: 'نجمة', icon: Sparkles },
];

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  onClose,
  secretCode,
  onSecretCodeUpdated,
  globalConfig,
  onGlobalConfigSaved,
  t,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('theme');
  const [draft, setDraft] = useState<GlobalSiteConfig>(globalConfig);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Secret code change form
  const [oldCodeInput, setOldCodeInput] = useState('');
  const [newCodeInput, setNewCodeInput] = useState('');
  const [confirmCodeInput, setConfirmCodeInput] = useState('');
  const [changingCode, setChangingCode] = useState(false);
  const [codeStatus, setCodeStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const welcomeImgInputRef = useRef<HTMLInputElement>(null);
  const announcementImgInputRef = useRef<HTMLInputElement>(null);
  const customIconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setDraft(globalConfig);
      setStatusMsg(null);
      setCodeStatus(null);
      setOldCodeInput('');
      setNewCodeInput('');
      setConfirmCodeInput('');
    }
  }, [open, globalConfig]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSaveGlobalConfig = async () => {
    if (saving) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: secretCode, config: draft }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setStatusMsg({ type: 'err', text: data?.error || 'تعذّر حفظ الإعدادات.' });
        return;
      }
      onGlobalConfigSaved(data.config);
      setStatusMsg({ type: 'ok', text: t.adminPanel.savedSuccess });
    } catch {
      setStatusMsg({ type: 'err', text: 'تعذّر الاتصال بالخادم.' });
    } finally {
      setSaving(false);
    }
  };

  const handleChangeSecretCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changingCode) return;
    setCodeStatus(null);

    if (newCodeInput.trim() !== confirmCodeInput.trim()) {
      setCodeStatus({ type: 'err', text: t.adminPanel.codeMismatchError });
      return;
    }

    setChangingCode(true);
    try {
      const res = await fetch('/api/admin/change-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oldCode: oldCodeInput.trim(),
          newCode: newCodeInput.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setCodeStatus({ type: 'err', text: data?.error || 'تعذّر تغيير الكود السري.' });
        return;
      }
      onSecretCodeUpdated(newCodeInput.trim());
      setOldCodeInput('');
      setNewCodeInput('');
      setConfirmCodeInput('');
      setCodeStatus({ type: 'ok', text: t.adminPanel.codeChangedSuccess });
    } catch {
      setCodeStatus({ type: 'err', text: 'تعذّر الاتصال بالخادم.' });
    } finally {
      setChangingCode(false);
    }
  };

  const handleImagePick = async (
    file: File | undefined,
    maxDim: number,
    onDone: (dataUrl: string) => void
  ) => {
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file, maxDim, 0.86);
      onDone(dataUrl);
    } catch {
      setStatusMsg({ type: 'err', text: 'تعذّرت قراءة الصورة المحددة.' });
    }
  };

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'theme', label: t.adminPanel.tabTheme, icon: Palette },
    { id: 'welcome', label: t.adminPanel.tabWelcome, icon: ImageIcon },
    { id: 'announcement', label: t.adminPanel.tabAnnouncement, icon: Megaphone },
    { id: 'icon', label: t.adminPanel.tabIcon, icon: Sparkles },
    { id: 'security', label: t.adminPanel.tabSecurity, icon: Lock },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div className="no-print fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-panel-title"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-2xl text-slate-900 dark:text-slate-100 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--app-border)] bg-[var(--app-surface)]">
              <div>
                <h2 id="admin-panel-title" className="text-lg font-bold">
                  {t.adminPanel.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.adminPanel.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-[var(--app-surface-alt)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs Strip */}
            <div className="px-6 py-2.5 border-b border-[var(--app-border)] bg-[var(--app-surface-alt)]/60 flex items-center gap-1.5 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setStatusMsg(null);
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-app-accent text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-[var(--app-surface)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <AnimatePresence mode="wait">
                {activeTab === 'theme' && (
                  <motion.div
                    key="tab-theme"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-6"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.adminPanel.themeSectionHint}
                    </p>

                    {/* Default Light / Dark */}
                    <div>
                      <p className="text-sm font-bold mb-2.5">{t.settingsModal.themeLabel}</p>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setDraft({ ...draft, defaultTheme: 'light' })}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                            draft.defaultTheme === 'light'
                              ? 'border-app-accent bg-app-accent-soft text-app-accent font-bold'
                              : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 text-sm">
                            <Sun className="w-4 h-4" />
                            <span>{t.settingsModal.themeLight}</span>
                          </span>
                          {draft.defaultTheme === 'light' && <Check className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraft({ ...draft, defaultTheme: 'dark' })}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                            draft.defaultTheme === 'dark'
                              ? 'border-app-accent bg-app-accent-soft text-app-accent font-bold'
                              : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 text-sm">
                            <Moon className="w-4 h-4" />
                            <span>{t.settingsModal.themeDark}</span>
                          </span>
                          {draft.defaultTheme === 'dark' && <Check className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Global Base Color ("اللون العام") */}
                    <div>
                      <p className="text-sm font-bold mb-2.5">{t.settingsModal.baseColorLabel}</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {BASE_TINT_PRESETS.map((preset) => {
                          const active = draft.defaultBaseTintId === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  defaultBaseTintId: preset.id,
                                  defaultCustomBaseTintHex: preset.tintHex,
                                })
                              }
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                                active
                                  ? 'border-app-accent bg-app-accent-soft'
                                  : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <span
                                  className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: preset.tintHex }}
                                />
                                <span className="truncate">{preset.labelAr}</span>
                              </span>
                              {active && <Check className="w-3.5 h-3.5 text-app-accent shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between p-2.5 rounded-xl bg-[var(--app-surface-alt)] border border-[var(--app-border)]">
                        <span className="text-xs font-semibold">
                          {t.settingsModal.customBaseColorLabel}
                        </span>
                        <label className="flex items-center gap-2 px-2 py-1 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] cursor-pointer">
                          <input
                            type="color"
                            value={draft.defaultCustomBaseTintHex}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                defaultBaseTintId: 'custom',
                                defaultCustomBaseTintHex: e.target.value,
                              })
                            }
                            className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
                          />
                          <span className="text-xs font-mono-tabular uppercase">
                            {draft.defaultCustomBaseTintHex}
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* Global Secondary Color ("اللون الثانوي") */}
                    <div>
                      <p className="text-sm font-bold mb-2.5">{t.settingsModal.accentLabel}</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {APP_ACCENT_PRESETS.map((preset) => {
                          const active = draft.defaultAccentId === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  defaultAccentId: preset.id,
                                  defaultCustomAccentHex: preset.primary,
                                })
                              }
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                                active
                                  ? 'border-app-accent bg-app-accent-soft'
                                  : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <span
                                  className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: preset.primary }}
                                />
                                <span className="truncate">{preset.labelAr}</span>
                              </span>
                              {active && <Check className="w-3.5 h-3.5 text-app-accent shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between p-2.5 rounded-xl bg-[var(--app-surface-alt)] border border-[var(--app-border)]">
                        <span className="text-xs font-semibold">
                          {t.settingsModal.customAccentLabel}
                        </span>
                        <label className="flex items-center gap-2 px-2 py-1 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] cursor-pointer">
                          <input
                            type="color"
                            value={draft.defaultCustomAccentHex}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                defaultAccentId: 'custom',
                                defaultCustomAccentHex: e.target.value,
                              })
                            }
                            className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
                          />
                          <span className="text-xs font-mono-tabular uppercase">
                            {draft.defaultCustomAccentHex}
                          </span>
                        </label>
                      </div>
                    </div>

                    {/* Global Default Language */}
                    <div>
                      <p className="text-sm font-bold mb-2.5">{t.settingsModal.languageLabel}</p>
                      <div className="grid grid-cols-3 gap-2.5">
                        {(
                          [
                            { id: 'ar', label: 'العربية' },
                            { id: 'ku', label: 'کوردی' },
                            { id: 'en', label: 'English' },
                          ] as { id: AppLanguage; label: string }[]
                        ).map((lang) => (
                          <button
                            key={lang.id}
                            type="button"
                            onClick={() => setDraft({ ...draft, defaultLanguage: lang.id })}
                            className={`py-2.5 rounded-xl border text-sm font-bold cursor-pointer ${
                              draft.defaultLanguage === lang.id
                                ? 'border-app-accent bg-app-accent-soft text-app-accent'
                                : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]'
                            }`}
                          >
                            {lang.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'welcome' && (
                  <motion.div
                    key="tab-welcome"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        {t.adminPanel.welcomeGreetingLabel}
                      </label>
                      <input
                        type="text"
                        value={draft.welcomeGreeting}
                        onChange={(e) => setDraft({ ...draft, welcomeGreeting: e.target.value })}
                        placeholder={t.welcome.greeting}
                        className="w-full px-3.5 py-2.5 text-sm bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        {t.adminPanel.welcomeSubtitleLabel}
                      </label>
                      <input
                        type="text"
                        value={draft.welcomeSubtitle}
                        onChange={(e) => setDraft({ ...draft, welcomeSubtitle: e.target.value })}
                        placeholder={t.welcome.subtitle}
                        className="w-full px-3.5 py-2.5 text-sm bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        {t.adminPanel.welcomeDescLabel}
                      </label>
                      <textarea
                        rows={4}
                        value={draft.welcomeDescription}
                        onChange={(e) => setDraft({ ...draft, welcomeDescription: e.target.value })}
                        placeholder={t.welcome.description}
                        className="w-full px-3.5 py-2.5 text-sm bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent leading-relaxed"
                      />
                    </div>

                    <div className="pt-2">
                      <label className="block text-xs font-bold mb-2">
                        {t.adminPanel.welcomeImageLabel}
                      </label>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-[var(--app-surface-alt)] border border-[var(--app-border)]">
                        <img
                          src={
                            draft.welcomeImageDataUrl ||
                            '/src/assets/images/welcome_study_desk_1797268475037.jpg'
                          }
                          alt="Welcome Preview"
                          className="w-32 h-24 rounded-lg object-cover border border-[var(--app-border)] shrink-0"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => welcomeImgInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-app-accent hover:bg-app-accent-hover rounded-lg cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{t.adminPanel.uploadImageBtn}</span>
                          </button>
                          {draft.welcomeImageDataUrl && (
                            <button
                              type="button"
                              onClick={() => setDraft({ ...draft, welcomeImageDataUrl: '' })}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{t.adminPanel.resetImageBtn}</span>
                            </button>
                          )}
                        </div>
                        <input
                          ref={welcomeImgInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            handleImagePick(e.target.files?.[0], 1400, (url) =>
                              setDraft({ ...draft, welcomeImageDataUrl: url })
                            );
                            e.target.value = '';
                          }}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'announcement' && (
                  <motion.div
                    key="tab-announcement"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-4"
                  >
                    <label className="flex items-center justify-between p-4 rounded-xl bg-[var(--app-surface-alt)] border border-[var(--app-border)] cursor-pointer">
                      <span className="text-sm font-bold">
                        {t.adminPanel.announcementEnabledLabel}
                      </span>
                      <input
                        type="checkbox"
                        checked={draft.announcement.enabled}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            announcement: {
                              ...draft.announcement,
                              enabled: e.target.checked,
                            },
                          })
                        }
                        className="w-5 h-5 accent-blue-700 cursor-pointer"
                      />
                    </label>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        {t.adminPanel.announcementTitleLabel}
                      </label>
                      <input
                        type="text"
                        value={draft.announcement.title}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            announcement: { ...draft.announcement, title: e.target.value },
                          })
                        }
                        placeholder="مثلاً: إعلان هام للطلبة، دورة مجانية، تحديث جديد..."
                        className="w-full px-3.5 py-2.5 text-sm bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        {t.adminPanel.announcementMessageLabel}
                      </label>
                      <textarea
                        rows={4}
                        value={draft.announcement.message}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            announcement: { ...draft.announcement, message: e.target.value },
                          })
                        }
                        placeholder="اكتب أي إعلان أو رسالة تريد عرضها للمستخدمين..."
                        className="w-full px-3.5 py-2.5 text-sm bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent leading-relaxed"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1.5">
                          {t.adminPanel.announcementLinkLabel}
                        </label>
                        <input
                          type="url"
                          dir="ltr"
                          value={draft.announcement.linkUrl}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              announcement: { ...draft.announcement, linkUrl: e.target.value },
                            })
                          }
                          placeholder="https://t.me/..."
                          className="w-full px-3.5 py-2 text-xs bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1.5">
                          {t.adminPanel.announcementLinkTextLabel}
                        </label>
                        <input
                          type="text"
                          value={draft.announcement.linkLabel}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              announcement: { ...draft.announcement, linkLabel: e.target.value },
                            })
                          }
                          placeholder="اضغط هنا للمشاهدة"
                          className="w-full px-3.5 py-2 text-xs bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-[var(--app-surface-alt)] border border-[var(--app-border)]">
                      <div className="space-y-2">
                        <span className="block text-xs font-bold">
                          {t.adminPanel.announcementImageLabel}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => announcementImgInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-app-accent hover:bg-app-accent-hover rounded-lg cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{t.adminPanel.uploadImageBtn}</span>
                          </button>
                          {draft.announcement.imageDataUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  announcement: { ...draft.announcement, imageDataUrl: '' },
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-600 dark:text-red-400 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <input
                          ref={announcementImgInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            handleImagePick(e.target.files?.[0], 900, (url) =>
                              setDraft({
                                ...draft,
                                announcement: { ...draft.announcement, imageDataUrl: url },
                              })
                            );
                            e.target.value = '';
                          }}
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        {draft.announcement.imageDataUrl && (
                          <img
                            src={draft.announcement.imageDataUrl}
                            alt="Announcement"
                            className="w-16 h-16 rounded-lg object-cover border border-[var(--app-border)]"
                          />
                        )}
                        <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] cursor-pointer">
                          <span className="text-xs font-semibold">
                            {t.adminPanel.announcementColorLabel}
                          </span>
                          <input
                            type="color"
                            value={draft.announcement.accentHex}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                announcement: { ...draft.announcement, accentHex: e.target.value },
                              })
                            }
                            className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'icon' && (
                  <motion.div
                    key="tab-icon"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="space-y-5"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.adminPanel.iconSectionHint}
                    </p>

                    <div>
                      <p className="text-xs font-bold mb-2.5">{t.adminPanel.iconPresetsLabel}</p>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {ICON_PRESET_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          const active =
                            draft.appIconType === 'preset' && draft.appIconPreset === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  appIconType: 'preset',
                                  appIconPreset: opt.id,
                                })
                              }
                              className={`flex flex-col items-center justify-center gap-2 p-3.5 rounded-xl border transition-all cursor-pointer ${
                                active
                                  ? 'border-app-accent bg-app-accent-soft text-app-accent font-bold'
                                  : 'border-[var(--app-border)] bg-[var(--app-surface-alt)]'
                              }`}
                            >
                              <Icon className="w-6 h-6" />
                              <span className="text-xs">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-[var(--app-surface-alt)] border border-[var(--app-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-app-accent text-white flex items-center justify-center overflow-hidden border border-[var(--app-border)] shrink-0">
                          {draft.appIconType === 'custom' && draft.appIconCustomDataUrl ? (
                            <img
                              src={draft.appIconCustomDataUrl}
                              alt="App Icon"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (() => {
                              const found =
                                ICON_PRESET_OPTIONS.find((x) => x.id === draft.appIconPreset) ||
                                ICON_PRESET_OPTIONS[0];
                              const Icon = found.icon;
                              return <Icon className="w-6 h-6" />;
                            })()
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold">{t.adminPanel.iconUploadLabel}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            PNG / JPG / SVG / WebP
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => customIconInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-app-accent hover:bg-app-accent-hover rounded-lg cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{t.adminPanel.uploadImageBtn}</span>
                        </button>
                        {draft.appIconType === 'custom' && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                appIconType: 'preset',
                                appIconCustomDataUrl: '',
                              })
                            }
                            className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-[var(--app-surface)] border border-[var(--app-border)] rounded-lg cursor-pointer"
                          >
                            {t.adminPanel.resetImageBtn}
                          </button>
                        )}
                      </div>

                      <input
                        ref={customIconInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handleImagePick(e.target.files?.[0], 256, (url) =>
                            setDraft({
                              ...draft,
                              appIconType: 'custom',
                              appIconCustomDataUrl: url,
                            })
                          );
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </motion.div>
                )}

                {activeTab === 'security' && (
                  <motion.form
                    key="tab-security"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    onSubmit={handleChangeSecretCode}
                    className="space-y-4 max-w-md"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {t.adminPanel.securitySectionHint}
                    </p>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        {t.adminPanel.oldCodeLabel}
                      </label>
                      <input
                        type="password"
                        required
                        dir="ltr"
                        value={oldCodeInput}
                        onChange={(e) => setOldCodeInput(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        {t.adminPanel.newCodeLabel}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={4}
                        dir="ltr"
                        value={newCodeInput}
                        onChange={(e) => setNewCodeInput(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        {t.adminPanel.confirmCodeLabel}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={4}
                        dir="ltr"
                        value={confirmCodeInput}
                        onChange={(e) => setConfirmCodeInput(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-[var(--app-surface-alt)] border border-[var(--app-border)] rounded-xl focus:outline-none focus:border-app-accent"
                      />
                    </div>

                    {codeStatus && (
                      <div
                        role="alert"
                        className={`p-3 rounded-xl text-xs font-medium border ${
                          codeStatus.type === 'ok'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                            : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
                        }`}
                      >
                        {codeStatus.text}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={
                        changingCode ||
                        !oldCodeInput.trim() ||
                        !newCodeInput.trim() ||
                        !confirmCodeInput.trim()
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-app-accent hover:bg-app-accent-hover disabled:bg-slate-400 rounded-xl transition-colors cursor-pointer"
                    >
                      {changingCode ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      <span>{t.adminPanel.changeCodeBtn}</span>
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Save Bar (hidden on security tab since security has its own dedicated submit) */}
            {activeTab !== 'security' && (
              <div className="px-6 py-4 border-t border-[var(--app-border)] bg-[var(--app-surface-alt)]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  {statusMsg && (
                    <span
                      className={
                        statusMsg.type === 'ok'
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : 'text-red-700 dark:text-red-400 font-semibold'
                      }
                    >
                      {statusMsg.text}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-[var(--app-surface)] rounded-xl cursor-pointer"
                  >
                    {t.close}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveGlobalConfig}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-app-accent hover:bg-app-accent-hover disabled:bg-slate-400 rounded-xl transition-colors cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>{saving ? t.adminPanel.saving : t.adminPanel.saveAllBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
