import { useRef } from 'react';
import type { MouseEvent as ReactMouseEvent, ReactNode, TouchEvent as ReactTouchEvent } from 'react';
import { Clock, CornerUpLeft, Forward, MoreHorizontal, Pencil, SmilePlus, Trash2 } from 'lucide-react';
import { MentionText } from '../ui/MentionText.tsx';
import { ImageGallery } from '../media/ImageGallery.tsx';
import type { DecryptedDmPayload, DirectMessageRecord, DmAttachment } from '../../types/prizm.ts';

export interface DmMessageView {
  record: DirectMessageRecord;
  payload: DecryptedDmPayload;
}

const LONG_PRESS_MS = 500;

/** True when the event started on an interactive element inside the bubble. */
function fromInteractive(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return Boolean(el?.closest?.('button, a, input, textarea, select, [role="button"], [contenteditable="true"]'));
}

/**
 * One direct message: reply quote, forwarded label, text, image gallery, other attachments,
 * reactions, and the hover toolbar (Reply / React / More). Double-click adds ❤️, right-click or
 * long-press opens the message menu. On touch screens the toolbar appears after a tap.
 */
export function DmMessageBubble({
  view,
  isMine,
  peerLabel,
  resolvedMentions,
  remainingEditMs,
  isEditing,
  editor,
  highlighted,
  toolbarVisible,
  onSelect,
  onReact,
  onToggleReaction,
  onReply,
  onOpenMenu,
  onOpenReactionPicker,
  onOpenImages,
  onJumpToMessage,
  onStartEdit,
  onDelete,
  renderAttachment,
}: {
  view: DmMessageView;
  isMine: boolean;
  peerLabel: string;
  resolvedMentions: string[];
  remainingEditMs: number;
  isEditing: boolean;
  editor: ReactNode;
  highlighted: boolean;
  toolbarVisible: boolean;
  onSelect: () => void;
  /** Add a reaction (used by double-click → ❤️). */
  onReact: (emoji: string) => void;
  onToggleReaction: (emoji: string) => void;
  onReply: () => void;
  onOpenMenu: (x: number, y: number) => void;
  onOpenReactionPicker: (anchor: DOMRect) => void;
  onOpenImages: (images: string[], index: number) => void;
  onJumpToMessage: (messageId: string) => void;
  onStartEdit: () => void;
  onDelete: () => void;
  renderAttachment: (attachment: DmAttachment, index: number) => ReactNode;
}) {
  const { record, payload } = view;
  const longPressRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const reactBtnRef = useRef<HTMLButtonElement>(null);

  const attachments = Array.isArray(payload.attachments) ? payload.attachments : [];
  const images = attachments
    .filter((a): a is Extract<DmAttachment, { type: 'image' }> => a.type === 'image' && typeof a.dataUrl === 'string')
    .map((a) => a.dataUrl);
  const others = attachments.filter((a) => a.type !== 'image');
  const reactions = Array.isArray(record.reactions) ? record.reactions : [];
  const canModify = isMine && remainingEditMs > 0 && !payload.decryptError;
  const interactive = !payload.decryptError && !isEditing;
  const minutesLeft = Math.ceil(remainingEditMs / 60000);

  const clearLongPress = () => {
    if (longPressRef.current !== null) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
  };

  const onTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (!interactive || fromInteractive(e.target)) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
    clearLongPress();
    longPressRef.current = window.setTimeout(() => {
      longPressRef.current = null;
      onOpenMenu(t.clientX, t.clientY);
    }, LONG_PRESS_MS);
  };
  const onTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const t = e.touches[0];
    if (start && (Math.abs(t.clientX - start.x) > 10 || Math.abs(t.clientY - start.y) > 10)) clearLongPress();
  };

  const onBubbleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    // Stop the browser from selecting a word on double-click (the double-click reacts instead).
    if (e.detail > 1 && !fromInteractive(e.target)) e.preventDefault();
  };

  const timeLabel = new Date(record.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  return (
    <div
      id={`dm-msg-${record.id}`}
      className={`group/msg relative flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
    >
      <div className={`relative max-w-[85%] sm:max-w-[75%] ${isMine ? 'items-end' : 'items-start'} flex flex-col`}>
        {/* Hover / focus / tap toolbar */}
        {interactive ? (
          <div
            role="toolbar"
            aria-label="Message actions"
            className={`absolute -top-4 ${isMine ? 'right-2' : 'left-2'} z-10 flex items-center gap-0.5 p-0.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg transition-opacity ${
              toolbarVisible
                ? 'opacity-100'
                : 'opacity-0 pointer-events-none group-hover/msg:opacity-100 group-hover/msg:pointer-events-auto group-focus-within/msg:opacity-100 group-focus-within/msg:pointer-events-auto'
            }`}
          >
            <button
              type="button"
              onClick={onReply}
              aria-label="Reply"
              title="Reply"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <CornerUpLeft size={14} />
            </button>
            <button
              ref={reactBtnRef}
              type="button"
              onClick={() => reactBtnRef.current && onOpenReactionPicker(reactBtnRef.current.getBoundingClientRect())}
              aria-label="Add reaction"
              title="Add reaction"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <SmilePlus size={14} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                const r = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                onOpenMenu(r.left, r.bottom + 4);
              }}
              aria-label="More actions"
              title="More actions"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <MoreHorizontal size={14} />
            </button>
          </div>
        ) : null}

        <div
          onMouseDown={onBubbleMouseDown}
          onDoubleClick={(e) => {
            if (!interactive || fromInteractive(e.target)) return;
            e.preventDefault();
            window.getSelection?.()?.removeAllRanges?.();
            onReact('❤️');
          }}
          onContextMenu={(e) => {
            if (!interactive) return;
            e.preventDefault();
            onOpenMenu(e.clientX, e.clientY);
          }}
          onClick={(e) => {
            if (!fromInteractive(e.target)) onSelect();
          }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={clearLongPress}
          onTouchCancel={clearLongPress}
          className={`rounded-2xl px-4 py-2.5 border transition-shadow ${
            isMine
              ? 'bg-[var(--accent-soft)] border-[var(--accent)]/45 text-[var(--text)]'
              : 'bg-[var(--panel)] border-[var(--border)] text-[var(--text)]'
          } ${highlighted ? 'ring-2 ring-[var(--accent)]' : ''}`}
        >
          {payload.forwarded ? (
            <div className="flex items-center gap-1 text-xs font-medium italic text-[var(--text-secondary)] mb-1 prizm-ui-noselect">
              <Forward size={11} />
              <span>
                Forwarded, originally sent{' '}
                {new Date(payload.forwarded.originalCreatedAt).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </span>
            </div>
          ) : null}

          {payload.replyTo ? (
            <button
              type="button"
              onClick={() => onJumpToMessage(payload.replyTo!.messageId)}
              className="w-full text-left mb-1.5 px-2.5 py-1.5 rounded-lg border-l-2 border-[var(--accent)] bg-[var(--background)]/60 hover:bg-[var(--background)] cursor-pointer min-h-10"
              title="Go to the original message"
            >
              <span className="block text-xs font-medium text-[var(--accent)]">
                {/* fromSelf is relative to whoever wrote this reply. */}
                {(isMine ? payload.replyTo.fromSelf : !payload.replyTo.fromSelf) ? 'You' : peerLabel}
              </span>
              <span className="block text-xs text-[var(--text-secondary)] truncate">
                {payload.replyTo.preview || 'Attachment'}
              </span>
            </button>
          ) : null}

          {isEditing ? (
            editor
          ) : payload.text ? (
            <p
              className={`text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed select-text ${
                payload.decryptError ? 'italic text-[var(--text-secondary)]' : ''
              }`}
            >
              {payload.decryptError ? payload.text : <MentionText text={payload.text} mentionedUsernames={resolvedMentions} />}
            </p>
          ) : null}

          {images.length > 0 ? (
            <ImageGallery
              images={images}
              onOpen={(i) => onOpenImages(images, i)}
              className={`${payload.text ? 'mt-2' : ''} w-64 sm:w-72 max-w-full`}
              maxHeightClass="max-h-72"
            />
          ) : null}

          {others.map((att, idx) => (
            <div key={idx}>{renderAttachment(att, idx)}</div>
          ))}

          <div className="mt-1.5 flex flex-wrap items-center justify-end gap-2 text-xs text-[var(--text-secondary)]">
            {canModify && !isEditing ? (
              <span className="inline-flex items-center gap-1.5 mr-auto prizm-ui-noselect">
                <button
                  type="button"
                  onClick={onStartEdit}
                  title="Edit message"
                  aria-label="Edit message"
                  className="inline-flex items-center gap-0.5 hover:text-[var(--text)] cursor-pointer"
                >
                  <Pencil size={10} /> Edit
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  title="Delete message"
                  aria-label="Delete message"
                  className="inline-flex items-center gap-0.5 hover:text-[var(--danger)] cursor-pointer"
                >
                  <Trash2 size={10} /> Delete
                </button>
                <span
                  className="inline-flex items-center gap-0.5 opacity-75"
                  title="Messages can be edited or deleted for 15 minutes after sending"
                >
                  <Clock size={10} /> {minutesLeft}m
                </span>
              </span>
            ) : null}
            {record.editedAt ? <span className="italic">edited</span> : null}
            {record.requestStatus === 'pending' ? (
              <span className="text-amber-300 font-medium">Pending request</span>
            ) : null}
            <span>{timeLabel}</span>
          </div>
        </div>

        {reactions.length > 0 ? (
          <div className={`-mt-1.5 flex flex-wrap gap-1 px-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
            {reactions.map((r) => (
              <button
                key={r.emoji}
                type="button"
                onClick={() => onToggleReaction(r.emoji)}
                aria-pressed={r.reactedByMe}
                aria-label={`${r.emoji} ${r.count} reaction${r.count === 1 ? '' : 's'}${
                  r.reactedByMe ? ', including yours. Click to remove yours' : '. Click to add yours'
                }`}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-xs leading-none shadow-sm cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10 ${
                  r.reactedByMe
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text)]'
                    : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)]/50'
                }`}>
                <span className="text-sm leading-none">{r.emoji}</span>
                {r.count > 1 ? <span className="text-xs font-medium">{r.count}</span> : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
