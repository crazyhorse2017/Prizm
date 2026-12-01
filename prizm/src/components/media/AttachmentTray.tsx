import { FileText, X } from 'lucide-react';
import { describeFileType, formatBytes } from '../../utils/attachments.ts';
import type { AttachmentLimits } from '../../utils/attachments.ts';
import type { PendingAttachment } from '../../utils/attachmentFiles.ts';

/**
 * Pre-send preview of attachments (shared by the DM composer and the post composer).
 * Images show as thumbnails, other files as a file card. Hovering (or focusing) a preview shows
 * an X that removes just that attachment; on touch screens (no hover) the X is always visible.
 * Uploaded and pasted attachments are treated identically.
 */
export function AttachmentTray({
  attachments,
  onRemove,
  limits,
  busy = false,
  className = '',
}: {
  attachments: PendingAttachment[];
  onRemove: (id: string) => void;
  limits: AttachmentLimits;
  busy?: boolean;
  className?: string;
}) {
  if (attachments.length === 0 && !busy) return null;
  const imageCount = attachments.filter((a) => a.kind === 'image').length;
  const fileCount = attachments.filter((a) => a.kind === 'file').length;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <ul className="flex flex-wrap gap-2" aria-label="Attachments to send">
        {attachments.map((att) => (
          <li key={att.id} className="relative group">
            {att.kind === 'image' ? (
              <img
                src={att.dataUrl}
                alt={att.name}
                className="w-20 h-20 rounded-xl object-cover border border-[var(--border)] bg-[var(--background)]"
              />
            ) : (
              <div className="w-44 h-20 rounded-xl border border-[var(--border)] bg-[var(--background)] p-2.5 flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <FileText size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-[var(--text)] truncate select-text" title={att.name}>
                    {att.name}
                  </span>
                  <span className="block text-xs text-[var(--text-secondary)]">
                    {describeFileType(att.mimeType)}, {formatBytes(att.size)}
                  </span>
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => onRemove(att.id)}
              aria-label={`Remove ${att.name}`}
              title="Remove attachment"
              className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-black/75 text-white border border-white/30 flex items-center justify-center shadow-md cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <X size={13} />
            </button>
          </li>
        ))}
        {busy ? (
          <li
            aria-live="polite"
            className="w-20 h-20 rounded-xl border border-dashed border-[var(--border)] flex items-center justify-center text-xs text-[var(--text-secondary)] text-center px-1"
          >
            Processing…
          </li>
        ) : null}
      </ul>
      <div className="text-xs text-[var(--text-secondary)] prizm-ui-noselect">
        {imageCount}/{limits.maxImages} image{limits.maxImages === 1 ? '' : 's'}, {fileCount}/{limits.maxFiles} file
        {limits.maxFiles === 1 ? '' : 's'}
      </div>
    </div>
  );
}
