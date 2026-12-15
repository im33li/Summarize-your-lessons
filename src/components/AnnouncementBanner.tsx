import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, Megaphone, X } from 'lucide-react';
import { AnnouncementConfig } from '../types/settings';

interface AnnouncementBannerProps {
  announcement: AnnouncementConfig;
  dismissedAt: number;
  onDismiss: (updatedAt: number) => void;
}

export const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({
  announcement,
  dismissedAt,
  onDismiss,
}) => {
  const hasContent = Boolean(
    announcement.title.trim() ||
      announcement.message.trim() ||
      announcement.imageDataUrl
  );
  const visible =
    announcement.enabled &&
    hasContent &&
    dismissedAt !== announcement.updatedAt;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="no-print max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4"
        >
          <div
            className="relative rounded-2xl bg-[var(--app-surface)] border p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{
              borderColor: `${announcement.accentHex || '#1e40af'}55`,
              backgroundColor: `${announcement.accentHex || '#1e40af'}0D`,
            }}
          >
            <div className="flex items-start gap-3.5 min-w-0">
              {announcement.imageDataUrl ? (
                <img
                  src={announcement.imageDataUrl}
                  alt={announcement.title || 'Announcement'}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-[var(--app-border)] shrink-0"
                />
              ) : (
                <div
                  className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 mt-0.5"
                  style={{ backgroundColor: announcement.accentHex || '#1e40af' }}
                >
                  <Megaphone className="w-5 h-5" />
                </div>
              )}

              <div className="min-w-0 space-y-1">
                {announcement.title.trim() && (
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {announcement.title}
                  </h3>
                )}
                {announcement.message.trim() && (
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {announcement.message}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              {announcement.linkUrl.trim() && (
                <a
                  href={announcement.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
                  style={{ backgroundColor: announcement.accentHex || '#1e40af' }}
                >
                  <span>{announcement.linkLabel.trim() || 'عرض التفاصيل'}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              )}

              <button
                type="button"
                onClick={() => onDismiss(announcement.updatedAt)}
                aria-label="إغلاق الإعلان"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-[var(--app-surface)]/80 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
