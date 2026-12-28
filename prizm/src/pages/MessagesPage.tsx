import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCheck,
  Clock,
  Copy,
  CornerUpLeft,
  Download,
  Eraser,
  FileText,
  Forward,
  Heart,
  KeyRound,
  Smile,
  SmilePlus,
  Layers,
  Lock,
  MessageSquare,
  MoreHorizontal,
  Palette,
  Paperclip,
  Pencil,
  Pipette,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User as UserIcon,
  UserPlus,
  X,
} from 'lucide-react';
import { HIDDEN_STUDIO_PAGES, usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import {
  decryptDirectMessageEnvelope,
  encryptDirectMessageEnvelope,
  ensureUserE2EEKeys,
  isValidEcPublicJwk,
  rekeyE2EEWithPassword,
  unlockE2EEKeysWithPassword,
} from '../utils/e2ee.ts';
import { extractMentionHandles } from '../utils/mentions.ts';
import { MentionText } from '../components/ui/MentionText.tsx';
import type {
  DecryptedDmPayload,
  DirectMessageRecord,
  DirectMessageThreadSummary,
  DmAttachment,
  FeedPost,
} from '../types/prizm.ts';
import { UserIdentityBadges } from '../components/ui/UserIdentityBadges.tsx';
import { CustomSelect } from '../components/ui/CustomSelect.tsx';
import { normalizeHex } from '../utils/colorMath.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import {
  DM_ATTACHMENT_LIMITS,
  DM_PLAINTEXT_PAYLOAD_MAX_CHARS,
  FILE_INPUT_ACCEPT,
  describeFileType,
  formatBytes,
} from '../utils/attachments.ts';
import {
  fitAttachmentsToBudget,
  getPastedFiles,
  processIncomingFiles,
  downloadDataUrl,
  rasterDataUrlType,
  saveMessageImage,
} from '../utils/attachmentFiles.ts';
import type { PendingAttachment } from '../utils/attachmentFiles.ts';
import { DEFAULT_REACTION_EMOJI } from '../utils/emoji.ts';
import { APPEAL_EMAIL, buildGmailComposeUrl } from '../utils/contactEmails.ts';
import {
  applyEmojiShortcodes,
  findShortcodeQuery,
  suggestShortcodes,
} from '../utils/emojiCatalog.ts';
import type { EmojiEntry } from '../utils/emojiCatalog.ts';
import { AttachmentTray } from '../components/media/AttachmentTray.tsx';
import { ImageViewer } from '../components/media/ImageViewer.tsx';
import { EmojiPicker } from '../components/media/EmojiPicker.tsx';
import { DmMessageBubble } from '../components/messages/DmMessageBubble.tsx';
import { MessageContextMenu } from '../components/messages/MessageContextMenu.tsx';
import type { ContextMenuItem } from '../components/messages/MessageContextMenu.tsx';
import { ForwardMessageModal } from '../components/messages/ForwardMessageModal.tsx';
import type { ForwardTarget } from '../components/messages/ForwardMessageModal.tsx';
import type { DmReactionSummary } from '../types/prizm.ts';

/** Per-image budget while composing (images are re-fit to the whole-message budget on send). */
const DM_IMAGE_BUDGET_CHARS = 450_000;
/** Plain-text preview used for reply quotes and forward previews. */
function messagePreview(payload: DecryptedDmPayload): string {
  const text = String(payload.text || '').replace(/\s+/g, ' ').trim();
  if (text) return text.slice(0, 140);
  const atts = Array.isArray(payload.attachments) ? payload.attachments : [];
  const images = atts.filter((a) => a.type === 'image').length;
  if (images) return images === 1 ? 'Photo' : `${images} photos`;
  if (atts.length) return `Attachment: ${atts[0].type === 'file' ? (atts[0] as any).name : atts[0].type}`;
  return 'Message';
}

/** Senders may edit or delete a message for 15 minutes after sending (enforced server-side too). */
const DM_EDIT_WINDOW_MS = 15 * 60 * 1000;

type DmRetention = 'never' | '24h' | 'after_viewing';

function editWindowRemainingMs(createdAt: string, nowMs: number): number {
  const created = Date.parse(String(createdAt || ''));
  if (!Number.isFinite(created)) return 0;
  return Math.max(0, created + DM_EDIT_WINDOW_MS - nowMs);
}

interface DecryptedMessageView {
  record: DirectMessageRecord;
  payload: DecryptedDmPayload;
}

/** Compact time for the inbox list: "now", "5m", "3:41 PM" today, "Mon" this week, else "Nov 3". */
function formatThreadTime(iso: string | null | undefined, nowMs: number): string {
  if (!iso) return '';
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const diffMin = Math.floor((nowMs - t) / 60000);
  if (diffMin < 1) return 'now';
  if (diffMin < 60) return `${diffMin}m`;
  const d = new Date(t);
  const now = new Date(nowMs);
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  if (nowMs - t < 6 * 24 * 60 * 60 * 1000) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

/** Read receipt text: "Seen just now", "Seen 5m ago", "Seen 3:41 PM", "Seen Mon". */
function formatSeenLabel(iso: string, nowMs: number): string {
  const short = formatThreadTime(iso, nowMs);
  if (short === 'now') return 'Seen just now';
  if (/^\d+m$/.test(short)) return `Seen ${short} ago`;
  return `Seen ${short}`;
}

/** Day separator label inside a conversation: "Today", "Yesterday", or a full date. */
function formatDayLabel(iso: string, nowMs: number): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date(nowMs);
  const yesterday = new Date(nowMs - 24 * 60 * 60 * 1000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(d.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
  });
}

function AvatarBox({
  src,
  name,
  sizeClass = 'w-10 h-10',
}: {
  src?: string;
  name: string;
  sizeClass?: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} rounded-[20%] object-cover border border-[var(--border)] shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${sizeClass} rounded-[20%] bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-[var(--accent)] font-bold flex items-center justify-center shrink-0`}
    >
      {(name || '?').slice(0, 1)}
    </div>
  );
}

async function resizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxDim = 960;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const out = canvas.toDataURL('image/webp', 0.82);
        if (out.length > 260000) {
          resolve(canvas.toDataURL('image/jpeg', 0.72));
        } else {
          resolve(out);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function AttachmentCard({
  attachment,
  onApplyColor,
  onLoadPalette,
  onOpenFeed,
  onMessageUser,
  onCopyCss,
}: {
  attachment: DmAttachment;
  onApplyColor: (hex: string) => void;
  onLoadPalette: (colors: string[]) => void;
  onOpenFeed: () => void;
  onMessageUser: (username: string) => void;
  onCopyCss: (text: string) => void;
}) {
  if (attachment.type === 'color') {
    return (
      <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--background)]/80 p-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 rounded-lg border border-white/20 shrink-0 shadow-inner"
            style={{ backgroundColor: attachment.hex }}
          />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--text)] truncate">
              {attachment.name || attachment.hex}
            </div>
            <div className="text-xs font-mono text-[var(--text-secondary)]">
              {attachment.hex}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onApplyColor(attachment.hex)}
          className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium hover:opacity-90 cursor-pointer shrink-0 min-h-10"
        >
          Use color
        </button>
      </div>
    );
  }

  if (attachment.type === 'palette') {
    return (
      <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--background)]/80 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-[var(--text)] truncate">
            {attachment.name || 'Shared Palette'}
          </div>
          <button
            type="button"
            onClick={() => onLoadPalette(attachment.colors)}
            className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium hover:opacity-90 cursor-pointer shrink-0 min-h-10"
          >
            Load palette
          </button>
        </div>
        <div className="flex h-7 rounded-lg overflow-hidden border border-white/10">
          {(attachment.colors || []).map((hex, i) => (
            <button
              key={`${hex}-${i}`}
              type="button"
              onClick={() => onApplyColor(hex)}
              title={`${hex}: Apply`}
              className="flex-1 h-full cursor-pointer"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (attachment.type === 'gradient') {
    return (
      <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--background)]/80 p-2.5 space-y-2">
        <div
          className="h-14 rounded-lg border border-white/15"
          style={{ background: attachment.css }}
        />
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-mono text-[var(--text-secondary)] truncate">
            {attachment.name || attachment.css}
          </div>
          <button
            type="button"
            onClick={() => onCopyCss(attachment.css)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer shrink-0 min-h-10"
          >
            <Copy size={11} />
            <span>CSS</span>
          </button>
        </div>
      </div>
    );
  }

  if (attachment.type === 'file') {
    return (
      <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--background)]/80 p-2.5 flex items-center justify-between gap-3 w-64 max-w-full">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <FileText size={17} />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--text)] truncate select-text" title={attachment.name}>
              {attachment.name}
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {describeFileType(attachment.mimeType)}, {formatBytes(attachment.size)}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => downloadDataUrl(attachment.dataUrl, attachment.name)}
          aria-label={`Download ${attachment.name}`}
          title="Download"
          className="p-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] hover:opacity-90 cursor-pointer shrink-0 min-w-10 min-h-10 inline-flex items-center justify-center"
        >
          <Download size={14} />
        </button>
      </div>
    );
  }

  if (attachment.type === 'image') {
    return (
      <div className="mt-2 rounded-xl overflow-hidden border border-[var(--border)] bg-black/20">
        <img
          src={attachment.dataUrl}
          alt={attachment.alt || 'Encrypted image'}
          className="max-h-60 w-full object-contain bg-black/20"
        />
      </div>
    );
  }

  if (attachment.type === 'post') {
    return (
      <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--background)]/85 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--accent)]">
            Shared community post
          </span>
          {!HIDDEN_STUDIO_PAGES.has('feed') ? (
            <button
              type="button"
              onClick={onOpenFeed}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              View feed
            </button>
          ) : null}
        </div>
        <div className="text-xs font-bold text-[var(--text)]">{attachment.title}</div>
        {attachment.caption ? (
          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
            {attachment.caption}
          </p>
        ) : null}
        {Array.isArray(attachment.colors) && attachment.colors.length > 0 ? (
          <div className="flex h-5 rounded-md overflow-hidden border border-white/10">
            {attachment.colors.map((c, idx) => (
              <div key={`${c}-${idx}`} className="flex-1" style={{ backgroundColor: c }} />
            ))}
          </div>
        ) : null}
        <div className="text-xs text-[var(--text-secondary)]">
          By @{attachment.authorUsername}
        </div>
      </div>
    );
  }

  if (attachment.type === 'profile') {
    return (
      <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--background)]/85 p-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <AvatarBox
            src={attachment.avatarDataUrl}
            name={attachment.displayName || attachment.username}
            sizeClass="w-9 h-9"
          />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--text)] truncate">
              {attachment.displayName}
            </div>
            <div className="text-xs font-mono text-[var(--text-secondary)] truncate">
              @{attachment.username}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onMessageUser(attachment.username)}
          className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium cursor-pointer shrink-0 min-h-10"
        >
          Message
        </button>
      </div>
    );
  }

  return null;
}

export interface MessagesPageProps {
  /**
   * 'page' is the full Messages route. 'compact' is the same inbox (same encryption, polling and
   * sending) laid out to fill the topbar's quick Messages modal.
   */
  variant?: 'page' | 'compact';
  /** Compact only: "Open Messages" footer button; receives the open conversation's @username. */
  onOpenFullPage?: (peerUsername: string | null) => void;
}

export function MessagesPage({ variant = 'page', onOpenFullPage }: MessagesPageProps = {}) {
  const compact = variant === 'compact';
  const {
    user,
    setUser,
    friends,
    savedColors,
    savedPalettes,
    activeColor,
    activePalette,
    setActiveColor,
    setActivePalette,
    navigate,
    openColorPicker,
    showToast,
    setAuthModal,
    sendFriendRequest,
    dmShareDraft,
    setDmShareDraft,
    setUnreadMessagesCount,
    setPendingMessageRequestsCount,
    dmOpenPeerUsername,
    setDmOpenPeerUsername,
    badgeRevision,
    openConfirm,
    openUserProfile,
  } = usePrizm();

  const [myPrivateJwk, setMyPrivateJwk] = useState<JsonWebKey | null>(null);
  const [myPublicJwk, setMyPublicJwk] = useState<JsonWebKey | null>(null);
  const [keysLocked, setKeysLocked] = useState<boolean>(false);
  const [unlockPassword, setUnlockPassword] = useState<string>('');
  const [unlocking, setUnlocking] = useState<boolean>(false);
  const [keyEpoch, setKeyEpoch] = useState<number>(0);
  const [resolvedMentions, setResolvedMentions] = useState<string[]>([]);
  const [threadRetention, setThreadRetention] = useState<DmRetention>('never');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Attachments (picked or pasted — handled identically) awaiting send
  const [pendingFiles, setPendingFiles] = useState<PendingAttachment[]>([]);
  const [processingFiles, setProcessingFiles] = useState<boolean>(false);
  // Message interactions
  const [replyingTo, setReplyingTo] = useState<DecryptedMessageView | null>(null);
  const [contextMenu, setContextMenu] = useState<{ view: DecryptedMessageView; x: number; y: number } | null>(null);
  const [reactionPicker, setReactionPicker] = useState<{ view: DecryptedMessageView; anchor: DOMRect } | null>(null);
  const [composerEmojiAnchor, setComposerEmojiAnchor] = useState<DOMRect | null>(null);
  const [forwardingView, setForwardingView] = useState<DecryptedMessageView | null>(null);
  const [forwardSending, setForwardSending] = useState<boolean>(false);
  const [viewer, setViewer] = useState<{ images: string[]; index: number } | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [shortcodeSuggest, setShortcodeSuggest] = useState<{
    start: number;
    end: number;
    items: EmojiEntry[];
    index: number;
  } | null>(null);
  const reactionInflightRef = useRef<Set<string>>(new Set());
  const draftInputRef = useRef<HTMLTextAreaElement | null>(null);
  const emojiButtonRef = useRef<HTMLButtonElement | null>(null);
  const threadScrollRef = useRef<HTMLDivElement | null>(null);

  const [threads, setThreads] = useState<DirectMessageThreadSummary[]>([]);
  const [threadPreviews, setThreadPreviews] = useState<Record<string, string>>({});
  const [threadTab, setThreadTab] = useState<'all' | 'friends' | 'requests'>('all');
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const chatMenuRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!chatMenuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (chatMenuRef.current && !chatMenuRef.current.contains(e.target as Node)) setChatMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChatMenuOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [chatMenuOpen]);
  const [loadingThreads, setLoadingThreads] = useState<boolean>(false);

  const [usernameSearch, setUsernameSearch] = useState<string>('');
  const [userSearchResults, setUserSearchResults] = useState<any[]>([]);
  const [searchingUsers, setSearchingUsers] = useState<boolean>(false);

  const [activePeerUsername, setActivePeerUsername] = useState<string | null>(null);
  const [activePeerInfo, setActivePeerInfo] = useState<any | null>(null);
  const [isFriendWithPeer, setIsFriendWithPeer] = useState<boolean>(false);
  const [pendingFriendDirection, setPendingFriendDirection] = useState<'none' | 'incoming' | 'outgoing'>('none');
  const [messages, setMessages] = useState<DecryptedMessageView[]>([]);
  const [loadingThread, setLoadingThread] = useState<boolean>(false);

  const [draftText, setDraftText] = useState<string>('');
  const syncDraftHeight = useCallback(() => {
    const el = draftInputRef.current;
    if (!el) return;
    if (!el.value) {
      el.style.height = '';
      el.style.overflowY = 'hidden';
      return;
    }
    el.style.overflowY = 'hidden';
    el.style.height = 'auto';
    const cs = window.getComputedStyle(el);
    const borderY = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    const needed = Math.ceil(el.scrollHeight + borderY);
    const maxHeight = Math.max(compact ? 260 : 320, Math.floor(window.innerHeight * (compact ? 0.42 : 0.48)));
    if (needed > maxHeight) {
      el.style.height = `${maxHeight}px`;
      el.style.overflowY = 'auto';
    } else {
      el.style.height = `${needed}px`;
      el.style.overflowY = 'hidden';
    }
  }, [compact]);

  useLayoutEffect(() => {
    syncDraftHeight();
  }, [draftText, activePeerUsername, syncDraftHeight]);

  useEffect(() => {
    const el = draftInputRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let lastWidth = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        syncDraftHeight();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [activePeerUsername, syncDraftHeight]);
  const [stagedAttachments, setStagedAttachments] = useState<DmAttachment[]>([]);
  const [attachMenuTab, setAttachMenuTab] = useState<
    null | 'color' | 'palette' | 'gradient' | 'image' | 'post' | 'profile'
  >(null);
  const [feedPostsForAttach, setFeedPostsForAttach] = useState<FeedPost[]>([]);
  const [profileSearchQuery, setProfileSearchQuery] = useState<string>('');
  const [profileSearchResults, setProfileSearchResults] = useState<any[]>([]);
  const [gradColorA, setGradColorA] = useState<string>('#8B75C9');
  const [gradColorB, setGradColorB] = useState<string>('#4ECDC4');
  const [gradAngle, setGradAngle] = useState<string>('135');
  const [gradType, setGradType] = useState<string>('linear');
  const [sending, setSending] = useState<boolean>(false);

  // Non-friend warning modal state (Task #4 b & c)
  const [nonFriendWarning, setNonFriendWarning] = useState<{
    open: boolean;
    recipientUsername: string;
    recipientDisplayName: string;
  } | null>(null);
  const [sendingFriendFromPopup, setSendingFriendFromPopup] = useState<boolean>(false);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const threadBottomRef = useRef<HTMLDivElement | null>(null);

  const isFrozenAccount = user?.accountStatus === 'frozen';

  // Ensure client Web Crypto E2EE keys exist and are synced
  useEffect(() => {
    if (!user?.id) {
      setMyPrivateJwk(null);
      setMyPublicJwk(null);
      return;
    }
    let cancelled = false;
    void ensureUserE2EEKeys(user.id, user.e2eePublicKey || null)
      .then(async ({ bundle, needsServerSync, locked }) => {
        if (cancelled) return;
        if (locked || !bundle) {
          // This browser does not hold the account's key: ask for the password instead of
          // replacing the key (which would make messages unreadable on the other browsers).
          setKeysLocked(true);
          setMyPrivateJwk(null);
          setMyPublicJwk(null);
          return;
        }
        setKeysLocked(false);
        setMyPrivateJwk(bundle.privateJwk);
        setMyPublicJwk(bundle.publicJwk);
        if (needsServerSync) {
          const res = await apiClient.updateE2EEKey(bundle.publicJwk);
          if (res.ok && !cancelled) {
            setUser((prev) =>
              prev && prev.id === user.id ? { ...prev, e2eePublicKey: bundle.publicJwk } : prev
            );
          }
        }
      })
      .catch(() => {
        // Web Crypto unavailable (non-secure origin)
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.e2eePublicKey, setUser, keyEpoch]);

  const handleUnlockKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !unlockPassword) return;
    setUnlocking(true);
    try {
      const restored = await unlockE2EEKeysWithPassword(user.id, unlockPassword, user.e2eeKeyBackup);
      if (!restored) {
        showToast(
          user.e2eeKeyBackup
            ? 'That password did not unlock your message key. Use your current account password.'
            : 'No key backup exists for this account yet. Use "Start fresh" below.',
          'error'
        );
        return;
      }
      if (!isValidEcPublicJwk(user.e2eePublicKey) || restored.publicJwk.x !== user.e2eePublicKey?.x) {
        const res = await apiClient.updateE2EEKey(restored.publicJwk);
        if (res.ok) {
          setUser((prev) => (prev ? { ...prev, e2eePublicKey: restored.publicJwk } : prev));
        }
      }
      setUnlockPassword('');
      setKeyEpoch((n) => n + 1);
      showToast('Messages unlocked on this browser', 'success');
    } finally {
      setUnlocking(false);
    }
  };

  const handleRekey = async () => {
    if (!user?.id || !unlockPassword) {
      showToast('Enter your account password first so the new key can be backed up.', 'error');
      return;
    }
    const ok = await openConfirm({
      title: 'Start a fresh encryption key?',
      message:
        'Messages sent to your old key will stay unreadable everywhere. New messages will work on every browser where you sign in with your password.',
      confirmLabel: 'Start Fresh',
      destructive: true,
    });
    if (!ok) return;
    setUnlocking(true);
    try {
      const { bundle, e2eeKeyBackup } = await rekeyE2EEWithPassword(user.id, unlockPassword);
      const res = await apiClient.updateE2EEKey(bundle.publicJwk, e2eeKeyBackup ?? undefined);
      if (!res.ok) {
        showToast(res.data?.error || 'Could not publish the new key.', 'error');
        return;
      }
      setUser((prev) =>
        prev
          ? { ...prev, e2eePublicKey: bundle.publicJwk, ...(e2eeKeyBackup ? { e2eeKeyBackup } : {}) }
          : prev
      );
      setUnlockPassword('');
      setKeyEpoch((n) => n + 1);
      showToast('New encryption key ready', 'success');
    } finally {
      setUnlocking(false);
    }
  };

  // Accept incoming DM share draft (e.g. from Feed, Color Explorer, Palette Maker, Gradient, Profile)
  useEffect(() => {
    if (dmShareDraft) {
      setStagedAttachments((prev) => [...prev, dmShareDraft]);
      setDmShareDraft(null);
      showToast('Item attached to DM composer. Choose a @username recipient', 'info');
    }
  }, [dmShareDraft, setDmShareDraft, showToast]);

  const loadThreads = useCallback(async () => {
    if (!user?.id) return;
    setLoadingThreads(true);
    try {
      const res = await apiClient.getMessageThreads();
      if (res.ok && Array.isArray(res.data?.threads)) {
        const list: DirectMessageThreadSummary[] = res.data.threads;
        setThreads(list);
        const totalUnread = list.reduce((sum, t) => sum + (t.unreadCount || 0), 0);
        const totalReqs = list.filter((t) => t.isIncomingRequest).length;
        setUnreadMessagesCount(totalUnread);
        setPendingMessageRequestsCount(totalReqs);
      }
    } finally {
      setLoadingThreads(false);
    }
  }, [user?.id, setUnreadMessagesCount, setPendingMessageRequestsCount]);

  useEffect(() => {
    void loadThreads();
  }, [loadThreads]);

  // Decrypt thread previews whenever threads or myPrivateJwk update
  useEffect(() => {
    if (!user?.id || !myPrivateJwk || threads.length === 0) return;
    let cancelled = false;
    void Promise.all(
      threads.map(async (t) => {
        if (!t.latestMessage) return [t.peer.username, ''] as const;
        const dec = await decryptDirectMessageEnvelope(myPrivateJwk, user.id, t.latestMessage);
        const summary =
          dec.text.trim() ||
          (dec.attachments && dec.attachments.length > 0
            ? `[${dec.attachments[0].type}]`
            : 'Encrypted message');
        return [t.peer.username, summary] as const;
      })
    ).then((pairs) => {
      if (cancelled) return;
      const map: Record<string, string> = {};
      for (const [uname, preview] of pairs) {
        map[uname] = preview;
      }
      setThreadPreviews(map);
    });
    return () => {
      cancelled = true;
    };
  }, [threads, user?.id, myPrivateJwk]);

  const openThreadByUsername = useCallback(
    async (rawUsername: string, opts?: { silent?: boolean }) => {
      const clean = rawUsername.trim().replace(/^@/, '');
      if (!clean || !user?.id) return;
      const silent = Boolean(opts?.silent);
      if (!silent) {
        setActivePeerUsername(clean);
        setLoadingThread(true);
        setEditingMessageId(null);
        setReplyingTo(null);
        setSelectedMessageId(null);
        setContextMenu(null);
        setReactionPicker(null);
      }
      try {
        const threadRes = await apiClient.getMessageThread(clean);
        if (!threadRes.ok) {
          if (!silent) showToast(threadRes.data?.error || 'Could not load conversation.', 'error');
          return;
        }
        setActivePeerInfo(threadRes.data.peer);
        setIsFriendWithPeer(Boolean(threadRes.data.isFriend));
        setPendingFriendDirection(threadRes.data.pendingFriendRequest || 'none');
        const retention = String(threadRes.data.retentionMode || 'never');
        setThreadRetention(
          retention === '24h' || retention === 'after_viewing' ? retention : 'never'
        );

        const rawMsgs: DirectMessageRecord[] = Array.isArray(threadRes.data.messages)
          ? threadRes.data.messages
          : [];
        let views: DecryptedMessageView[];
        if (myPrivateJwk) {
          views = await Promise.all(
            rawMsgs.map(async (rec) => ({
              record: rec,
              payload: await decryptDirectMessageEnvelope(myPrivateJwk, user.id, rec),
            }))
          );
        } else {
          views = rawMsgs.map((rec) => ({
            record: rec,
            payload: {
              v: 1,
              text: keysLocked ? '[Locked. Unlock messages above]' : '[Unlocking E2EE key...]',
            },
          }));
        }
        setMessages(views);

        // Messages are end-to-end encrypted, so @mentions are resolved client-side after decrypting.
        const handles = Array.from(
          new Set(views.flatMap((v) => extractMentionHandles(v.payload.text || '')))
        ).slice(0, 30);
        if (handles.length > 0) {
          const mentionRes = await apiClient.resolveMentions(handles);
          if (mentionRes.ok && Array.isArray(mentionRes.data?.resolved)) {
            setResolvedMentions(mentionRes.data.resolved);
          }
        } else {
          setResolvedMentions([]);
        }
        if (!silent) void loadThreads();
      } finally {
        if (!silent) setLoadingThread(false);
      }
    },
    [user?.id, myPrivateJwk, keysLocked, loadThreads, showToast]
  );

  // Open a conversation requested from elsewhere (e.g. a profile's "Message" button).
  useEffect(() => {
    if (!user?.id || !dmOpenPeerUsername) return;
    const target = dmOpenPeerUsername;
    setDmOpenPeerUsername(null);
    void openThreadByUsername(target);
  }, [user?.id, dmOpenPeerUsername, setDmOpenPeerUsername, openThreadByUsername]);

  // Live refresh: new messages, edits/deletes, peer key changes, and badge/ranking updates.
  const activePeerRef = useRef<string | null>(null);
  activePeerRef.current = activePeerUsername;
  useEffect(() => {
    setChatMenuOpen(false);
  }, [activePeerUsername]);
  const editingRef = useRef<string | null>(null);
  editingRef.current = editingMessageId;
  // Cadence: every 4s while a conversation is open (so replies and "Seen" show up quickly),
  // every 12s when only the inbox is visible, never while the tab is hidden, and immediately
  // when the user comes back to the tab.
  useEffect(() => {
    if (!user?.id) return;
    let timer: number | null = null;
    let inFlight = false;
    const tick = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (inFlight) return;
      inFlight = true;
      try {
        await Promise.all([
          loadThreads(),
          activePeerRef.current && !editingRef.current
            ? openThreadByUsername(activePeerRef.current, { silent: true })
            : Promise.resolve(),
        ]);
      } finally {
        inFlight = false;
      }
    };
    const schedule = () => {
      timer = window.setTimeout(async () => {
        await tick();
        schedule();
      }, activePeerRef.current ? 4000 : 12000);
    };
    const onReturn = () => {
      if (document.visibilityState === 'visible') void tick();
    };
    schedule();
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('focus', onReturn);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
    };
  }, [user?.id, loadThreads, openThreadByUsername]);

  useEffect(() => {
    if (badgeRevision === 0 || !user?.id) return;
    void loadThreads();
    if (activePeerRef.current) {
      void openThreadByUsername(activePeerRef.current, { silent: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [badgeRevision]);

  // 1-second clock for the 15-minute edit/delete countdown.
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // "After viewing" retention: clear the conversation once the user leaves it.
  const retentionRef = useRef<DmRetention>('never');
  retentionRef.current = threadRetention;
  useEffect(() => {
    const viewed = activePeerUsername;
    return () => {
      if (viewed && retentionRef.current === 'after_viewing') {
        void apiClient.ackDmThreadView(viewed);
      }
    };
  }, [activePeerUsername]);

  // Re-decrypt messages if key finishes loading after thread opened
  useEffect(() => {
    if (!user?.id || !myPrivateJwk || messages.length === 0) return;
    if (
      messages.some(
        (m) =>
          m.payload.text === '[Unlocking E2EE key...]' ||
          m.payload.text === '[Locked. Unlock messages above]' ||
          m.payload.decryptError === 'key_mismatch'
      )
    ) {
      void openThreadByUsername(activePeerUsername || '', { silent: true });
    }
  }, [myPrivateJwk, user?.id]);

  // Scroll only the message list (scrollIntoView would also scroll the page). Opening a thread jumps
  // to the newest message; afterwards new messages / receipts follow only if you're near the bottom,
  // so reading older history is never interrupted by the live refresh.
  const lastScrolledPeerRef = useRef<string | null>(null);
  useEffect(() => {
    const el = threadScrollRef.current;
    if (!el) return;
    const peerChanged = lastScrolledPeerRef.current !== activePeerUsername;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (!peerChanged && !nearBottom) return;
    // Only mark this conversation as "positioned" once its messages are actually on screen.
    if (!loadingThread && messages.length > 0) lastScrolledPeerRef.current = activePeerUsername;
    // The DOM is already committed here; no rAF (it never fires in background tabs).
    el.scrollTo({ top: el.scrollHeight, behavior: peerChanged ? 'auto' : 'smooth' });
  }, [messages, activePeerUsername, loadingThread]);

  const handleUsernameSearch = async (q: string) => {
    setUsernameSearch(q);
    const trimmed = q.trim().replace(/^@/, '');
    if (!trimmed) {
      setUserSearchResults([]);
      return;
    }
    setSearchingUsers(true);
    try {
      const res = await apiClient.searchUsersForDm(trimmed);
      if (res.ok && Array.isArray(res.data?.users)) {
        setUserSearchResults(res.data.users.filter((u: any) => u.id !== user?.id));
      }
    } finally {
      setSearchingUsers(false);
    }
  };

  const handleLookupOrOpenHandle = async (e: React.FormEvent) => {
    e.preventDefault();
    const handle = usernameSearch.trim().replace(/^@/, '');
    if (!handle) return;
    await openThreadByUsername(handle);
    setUserSearchResults([]);
  };

  const openAttachTab = async (tab: NonNullable<typeof attachMenuTab>) => {
    if (attachMenuTab === tab) {
      setAttachMenuTab(null);
      return;
    }
    setAttachMenuTab(tab);
    if (tab === 'post' && feedPostsForAttach.length === 0) {
      const res = await apiClient.getPosts('all', '', { limit: 15 });
      if (res.ok && Array.isArray(res.data?.posts)) {
        setFeedPostsForAttach(res.data.posts.slice(0, 15));
      }
    }
    if (tab === 'profile') {
      setProfileSearchQuery('');
      setProfileSearchResults(shareableFriends(''));
    }
  };

  // Only accepted friends' profiles can be shared — never your own, never strangers.
  const shareableFriends = (q: string) => {
    const needle = q.trim().replace(/^@/, '').toLowerCase();
    return friends.filter(
      (f) =>
        f.id !== user?.id &&
        (!needle ||
          f.username.toLowerCase().includes(needle) ||
          String(f.displayName || '').toLowerCase().includes(needle))
    );
  };

  const handleProfileAttachSearch = (q: string) => {
    setProfileSearchQuery(q);
    setProfileSearchResults(shareableFriends(q));
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activePeerInfo) return;
    if (isFrozenAccount) {
      showToast(`Frozen accounts cannot send direct messages. Appeal to ${APPEAL_EMAIL}.`, 'error');
      return;
    }
    if (sending || processingFiles) return;
    const cleanText = applyEmojiShortcodes(draftText).trim();
    if (!cleanText && stagedAttachments.length === 0 && pendingFiles.length === 0) return;
    if (!myPrivateJwk || !myPublicJwk) {
      showToast(
        keysLocked
          ? 'Unlock messages on this browser first (enter your password above).'
          : 'E2EE encryption keys are still initializing.',
        'error'
      );
      return;
    }

    const sharedProfileIds = stagedAttachments
      .filter((a) => a.type === 'profile')
      .map((a) => String((a as any).userId || ''))
      .filter(Boolean);
    if (sharedProfileIds.some((id) => id === user.id || !friends.some((f) => f.id === id))) {
      showToast('You can only share profiles of your friends (not your own).', 'error');
      return;
    }

    setSending(true);
    try {
      // Always encrypt to the peer's CURRENT published key (it changes when they unlock or
      // re-key on another browser), so the recipient can actually decrypt this message.
      let peerKey = activePeerInfo.e2eePublicKey;
      const freshPeer = await apiClient.getMessageRecipient(activePeerInfo.username);
      if (freshPeer.ok && freshPeer.data?.recipient) {
        peerKey = freshPeer.data.recipient.e2eePublicKey;
        setActivePeerInfo((prev: any) =>
          prev ? { ...prev, ...freshPeer.data.recipient } : freshPeer.data.recipient
        );
      }
      if (!isValidEcPublicJwk(peerKey)) {
        showToast(
          `@${activePeerInfo.username} has no message encryption key yet. It's created the next time they sign in to Prizm. Then you can message them.`,
          'error'
        );
        return;
      }

      // Fit images (picked + pasted) into the per-message size budget, re-compressing if needed.
      const reserved = cleanText.length + JSON.stringify(stagedAttachments).length + 20_000;
      const fitted = await fitAttachmentsToBudget(pendingFiles, DM_PLAINTEXT_PAYLOAD_MAX_CHARS - reserved);
      if (!fitted) {
        showToast(
          'These attachments are too large to send together. Remove some or use smaller files.',
          'error'
        );
        return;
      }
      if (fitted !== pendingFiles) setPendingFiles(fitted);
      const fileAttachments: DmAttachment[] = fitted.map((a) =>
        a.kind === 'image'
          ? { type: 'image', dataUrl: a.dataUrl, alt: a.name, originalType: a.originalMimeType || a.mimeType }
          : { type: 'file', name: a.name, mimeType: a.mimeType, size: a.size, dataUrl: a.dataUrl }
      );
      const replyRef = replyingTo
        ? {
            messageId: replyingTo.record.id,
            preview: messagePreview(replyingTo.payload),
            fromSelf: replyingTo.record.senderId === user.id,
          }
        : null;
      const payload = {
        v: 1,
        text: cleanText,
        attachments: [...stagedAttachments, ...fileAttachments],
        ...(replyRef ? { replyTo: replyRef } : {}),
      };
      if (JSON.stringify(payload).length > DM_PLAINTEXT_PAYLOAD_MAX_CHARS) {
        showToast('This message is too large to send. Remove some attachments or shorten it.', 'error');
        return;
      }

      const envelope = await encryptDirectMessageEnvelope({
        senderPrivateJwk: myPrivateJwk,
        senderPublicJwk: myPublicJwk,
        recipientPublicJwk: peerKey,
        payload,
      });

      const res = await apiClient.sendDirectMessage({
        recipientUsername: activePeerInfo.username,
        encryptedPayloadJson: envelope.encryptedPayloadJson,
        senderPubJwk: envelope.senderPubJwk,
        recipientPubJwk: envelope.recipientPubJwk,
        iv: envelope.iv,
        ...(sharedProfileIds.length > 0 ? { sharedProfileIds } : {}),
      });

      if (!res.ok) {
        showToast(res.data?.error || 'Failed to send message.', 'error');
        return;
      }

      setDraftText('');
      setStagedAttachments([]);
      setPendingFiles([]);
      setReplyingTo(null);
      setShortcodeSuggest(null);
      setAttachMenuTab(null);

      // Show required non-friend warning popup when sent as message request (Task #4 b & c)
      if (res.data?.isRequest) {
        setNonFriendWarning({
          open: true,
          recipientUsername: activePeerInfo.username,
          recipientDisplayName:
            res.data.recipientDisplayName ||
            activePeerInfo.displayName ||
            activePeerInfo.username,
        });
      }

      await openThreadByUsername(activePeerInfo.username);
    } finally {
      setSending(false);
    }
  };

  const startEditMessage = (view: DecryptedMessageView) => {
    setEditingMessageId(view.record.id);
    setEditDraft(view.payload.text || '');
  };

  const handleSaveEdit = async (view: DecryptedMessageView) => {
    if (!user || !activePeerInfo || !myPrivateJwk || !myPublicJwk) return;
    const nextText = editDraft.trim();
    const attachments = Array.isArray(view.payload.attachments) ? view.payload.attachments : [];
    if (!nextText && attachments.length === 0) {
      showToast('A message cannot be empty. Delete it instead.', 'error');
      return;
    }
    if (editWindowRemainingMs(view.record.createdAt, Date.now()) <= 0) {
      showToast('Messages can only be edited within 15 minutes of sending.', 'error');
      setEditingMessageId(null);
      return;
    }
    // Re-encrypt to the same recipient key the original message used so the peer can read it.
    let recipientKey: any = null;
    try {
      recipientKey = JSON.parse(view.record.recipientPubJwk || 'null');
    } catch {
      recipientKey = null;
    }
    if (!isValidEcPublicJwk(recipientKey)) recipientKey = activePeerInfo.e2eePublicKey;
    if (!isValidEcPublicJwk(recipientKey)) {
      showToast('Could not find the recipient key for this message.', 'error');
      return;
    }
    const envelope = await encryptDirectMessageEnvelope({
      senderPrivateJwk: myPrivateJwk,
      senderPublicJwk: myPublicJwk,
      recipientPublicJwk: recipientKey,
      // Keep reply / forwarded context when the text is edited.
      payload: {
        v: 1,
        text: applyEmojiShortcodes(nextText),
        attachments,
        ...(view.payload.replyTo ? { replyTo: view.payload.replyTo } : {}),
        ...(view.payload.forwarded ? { forwarded: view.payload.forwarded } : {}),
      },
    });
    const res = await apiClient.editDirectMessage(view.record.id, {
      encryptedPayloadJson: envelope.encryptedPayloadJson,
      senderPubJwk: envelope.senderPubJwk,
      recipientPubJwk: envelope.recipientPubJwk,
      iv: envelope.iv,
    });
    if (!res.ok) {
      showToast(res.data?.error || 'Could not edit message.', 'error');
      return;
    }
    setEditingMessageId(null);
    setEditDraft('');
    await openThreadByUsername(activePeerInfo.username, { silent: true });
  };

  const handleDeleteMessage = async (view: DecryptedMessageView) => {
    if (!activePeerInfo) return;
    const ok = await openConfirm({
      title: 'Delete message?',
      message: 'This removes the message for both of you. This cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.deleteDirectMessage(view.record.id);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete message.', 'error');
      return;
    }
    setMessages((prev) => prev.filter((m) => m.record.id !== view.record.id));
    void loadThreads();
  };

  // ---------- Reactions ----------
  const applyReactionSummary = (messageId: string, reactions: DmReactionSummary[]) => {
    setMessages((prev) =>
      prev.map((m) => (m.record.id === messageId ? { ...m, record: { ...m.record, reactions } } : m))
    );
  };

  /** Toggle (or only add, for double-click) a reaction. Optimistic, de-duplicated, reverted on error. */
  const reactToMessage = async (view: DecryptedMessageView, emoji: string, mode: 'toggle' | 'add' = 'toggle') => {
    if (!user) return;
    const current: DmReactionSummary[] = Array.isArray(view.record.reactions) ? view.record.reactions : [];
    const live = messages.find((m) => m.record.id === view.record.id)?.record.reactions || current;
    const mine = live.some((r) => r.emoji === emoji && r.reactedByMe);
    if (mode === 'add' && mine) return;
    const removing = mine;
    const key = `${view.record.id}|${emoji}`;
    if (reactionInflightRef.current.has(key)) return;
    reactionInflightRef.current.add(key);

    const optimistic = removing
      ? live
          .map((r) => (r.emoji === emoji ? { ...r, count: r.count - 1, reactedByMe: false } : r))
          .filter((r) => r.count > 0)
      : live.some((r) => r.emoji === emoji)
        ? live.map((r) => (r.emoji === emoji ? { ...r, count: r.count + 1, reactedByMe: true } : r))
        : [...live, { emoji, count: 1, reactedByMe: true }];
    applyReactionSummary(view.record.id, optimistic);
    try {
      const res = removing
        ? await apiClient.removeDmReaction(view.record.id, emoji)
        : await apiClient.addDmReaction(view.record.id, emoji);
      if (res.ok && Array.isArray(res.data?.reactions)) {
        applyReactionSummary(view.record.id, res.data.reactions);
      } else {
        applyReactionSummary(view.record.id, live);
        showToast(res.data?.error || 'Could not update reaction.', 'error');
      }
    } catch {
      applyReactionSummary(view.record.id, live);
      showToast('Network error. Reaction not saved.', 'error');
    } finally {
      reactionInflightRef.current.delete(key);
    }
  };

  // ---------- Reply / copy / jump ----------
  const startReply = (view: DecryptedMessageView) => {
    setReplyingTo(view);
    setContextMenu(null);
    requestAnimationFrame(() => draftInputRef.current?.focus());
  };

  const copyMessageText = async (view: DecryptedMessageView) => {
    const text = String(view.payload.text || '');
    if (!text) {
      showToast('This message has no text to copy.', 'info');
      return;
    }
    await copyTextToClipboard(text);
    showToast('Message text copied', 'success');
  };

  const jumpToMessage = (messageId: string) => {
    const el = typeof document !== 'undefined' ? document.getElementById(`dm-msg-${messageId}`) : null;
    if (!el) {
      showToast('The original message is no longer in this chat.', 'info');
      return;
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedId(messageId);
    window.setTimeout(() => setHighlightedId((cur) => (cur === messageId ? null : cur)), 1600);
  };

  // ---------- Forward ----------
  const forwardTargets: ForwardTarget[] = useMemo(() => {
    const map = new Map<string, ForwardTarget>();
    for (const t of threads) {
      if (t.peer?.username && t.peer.id !== user?.id) {
        map.set(t.peer.username.toLowerCase(), {
          username: t.peer.username,
          displayName: t.peer.displayName || t.peer.username,
          avatarDataUrl: t.peer.avatarDataUrl,
        });
      }
    }
    for (const f of friends) {
      if (f.id !== user?.id && !map.has(f.username.toLowerCase())) {
        map.set(f.username.toLowerCase(), {
          username: f.username,
          displayName: f.displayName || f.username,
          avatarDataUrl: f.avatarDataUrl,
        });
      }
    }
    return Array.from(map.values());
  }, [threads, friends, user?.id]);

  /** Forward = re-encrypt the content for the new recipient with ONLY the original timestamp. */
  const handleForward = async (targetUsername: string) => {
    const view = forwardingView;
    if (!view || !user || !myPrivateJwk || !myPublicJwk || forwardSending) return;
    if (isFrozenAccount) {
      showToast('Frozen accounts cannot send direct messages.', 'error');
      return;
    }
    setForwardSending(true);
    try {
      const recipientRes = await apiClient.getMessageRecipient(targetUsername);
      const peerKey = recipientRes.ok ? recipientRes.data?.recipient?.e2eePublicKey : null;
      if (!recipientRes.ok) {
        showToast(recipientRes.data?.error || 'Could not find that person.', 'error');
        return;
      }
      if (!isValidEcPublicJwk(peerKey)) {
        showToast(`@${targetUsername} has no message encryption key yet.`, 'error');
        return;
      }
      const attachments = Array.isArray(view.payload.attachments) ? view.payload.attachments : [];
      const sharedProfileIds = attachments
        .filter((a) => a.type === 'profile')
        .map((a) => String((a as any).userId || ''))
        .filter(Boolean);
      const payload = {
        v: 1,
        text: String(view.payload.text || ''),
        attachments,
        forwarded: {
          originalCreatedAt: view.payload.forwarded?.originalCreatedAt || view.record.createdAt,
        },
      };
      const envelope = await encryptDirectMessageEnvelope({
        senderPrivateJwk: myPrivateJwk,
        senderPublicJwk: myPublicJwk,
        recipientPublicJwk: peerKey,
        payload,
      });
      const res = await apiClient.sendDirectMessage({
        recipientUsername: targetUsername,
        encryptedPayloadJson: envelope.encryptedPayloadJson,
        senderPubJwk: envelope.senderPubJwk,
        recipientPubJwk: envelope.recipientPubJwk,
        iv: envelope.iv,
        ...(sharedProfileIds.length > 0 ? { sharedProfileIds } : {}),
      });
      if (!res.ok) {
        showToast(res.data?.error || 'Could not forward the message.', 'error');
        return;
      }
      showToast(
        res.data?.isRequest
          ? `Forwarded to @${targetUsername} as a message request`
          : `Forwarded to @${targetUsername}`,
        'success'
      );
      setForwardingView(null);
      void loadThreads();
      if (activePeerUsername && activePeerUsername.toLowerCase() === targetUsername.toLowerCase()) {
        await openThreadByUsername(targetUsername, { silent: true });
      }
    } catch {
      showToast('Network error. Message not forwarded.', 'error');
    } finally {
      setForwardSending(false);
    }
  };

  // ---------- Attachments (picker + paste share one path) ----------
  const addIncomingFiles = async (files: File[], origin: 'picker' | 'paste') => {
    if (files.length === 0) return;
    if (isFrozenAccount) {
      showToast('Frozen accounts cannot send attachments.', 'error');
      return;
    }
    setProcessingFiles(true);
    try {
      const { added, messages: notes } = await processIncomingFiles({
        files,
        current: pendingFiles,
        limits: DM_ATTACHMENT_LIMITS,
        contextLabel: 'A message',
        imageBudget: DM_IMAGE_BUDGET_CHARS,
        origin,
      });
      if (added.length) setPendingFiles((prev) => [...prev, ...added]);
      for (const note of notes) showToast(note, 'error');
    } finally {
      setProcessingFiles(false);
    }
  };

  // ---------- Composer: emoji + :shortcode: ----------
  const insertAtCaret = (text: string) => {
    const el = draftInputRef.current;
    const start = el?.selectionStart ?? draftText.length;
    const end = el?.selectionEnd ?? draftText.length;
    const next = draftText.slice(0, start) + text + draftText.slice(end);
    setDraftText(next);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const caret = start + text.length;
      el.selectionStart = caret;
      el.selectionEnd = caret;
    });
  };

  const handleDraftChange = (el: HTMLTextAreaElement) => {
    const raw = el.value;
    const caret = el.selectionStart ?? raw.length;
    // Convert completed :shortcodes: before the caret (":sob:" -> 😭) as the user types.
    const before = applyEmojiShortcodes(raw.slice(0, caret));
    const next = before + raw.slice(caret);
    setDraftText(next);
    if (next !== raw) {
      requestAnimationFrame(() => {
        el.selectionStart = before.length;
        el.selectionEnd = before.length;
      });
    }
    const q = findShortcodeQuery(next, before.length);
    const items = q ? suggestShortcodes(q.query) : [];
    setShortcodeSuggest(q && items.length ? { start: q.start, end: q.end, items, index: 0 } : null);
  };

  const pickShortcodeSuggestion = (entry: EmojiEntry) => {
    if (!shortcodeSuggest) return;
    const next =
      draftText.slice(0, shortcodeSuggest.start) + entry.emoji + draftText.slice(shortcodeSuggest.end);
    const caret = shortcodeSuggest.start + entry.emoji.length;
    setDraftText(next);
    setShortcodeSuggest(null);
    requestAnimationFrame(() => {
      const el = draftInputRef.current;
      if (!el) return;
      el.focus();
      el.selectionStart = caret;
      el.selectionEnd = caret;
    });
  };

  const messageMenuItems = (view: DecryptedMessageView): ContextMenuItem[] => {
    const isMine = view.record.senderId === user?.id;
    const canModify = isMine && editWindowRemainingMs(view.record.createdAt, Date.now()) > 0;
    const liked = (view.record.reactions || []).some(
      (r) => r.emoji === DEFAULT_REACTION_EMOJI && r.reactedByMe
    );
    const items: ContextMenuItem[] = [
      {
        id: 'like',
        label: liked ? 'Unlike' : 'Like',
        icon: <Heart size={14} fill={liked ? 'currentColor' : 'none'} />,
        onSelect: () => void reactToMessage(view, DEFAULT_REACTION_EMOJI),
      },
      {
        id: 'react',
        label: 'Add reaction…',
        icon: <SmilePlus size={14} />,
        onSelect: () => {
          const el = document.getElementById(`dm-msg-${view.record.id}`);
          const rect = el?.getBoundingClientRect() || new DOMRect(window.innerWidth / 2, window.innerHeight / 2, 0, 0);
          setReactionPicker({ view, anchor: rect });
        },
      },
      { id: 'reply', label: 'Reply', icon: <CornerUpLeft size={14} />, onSelect: () => startReply(view) },
      { id: 'forward', label: 'Forward', icon: <Forward size={14} />, onSelect: () => setForwardingView(view) },
      {
        id: 'copy',
        label: 'Copy text',
        icon: <Copy size={14} />,
        disabled: !view.payload.text,
        onSelect: () => void copyMessageText(view),
      },
    ];
    // "Save image" for messages that carry images: each one is saved as the type it was uploaded as.
    const savable = (view.payload.attachments || []).filter(
      (a): a is Extract<DmAttachment, { type: 'image' }> =>
        a.type === 'image' && typeof a.dataUrl === 'string' && Boolean(rasterDataUrlType(a.dataUrl))
    );
    if (savable.length > 0) {
      items.push({
        id: 'save-image',
        label: savable.length > 1 ? `Save ${savable.length} images` : 'Save image',
        icon: <Download size={14} />,
        onSelect: () => {
          void (async () => {
            let saved = 0;
            for (let i = 0; i < savable.length; i++) {
              if (await saveMessageImage(savable[i], view.record.createdAt, i, savable.length)) saved += 1;
              // Small gaps so browsers don't drop back-to-back downloads.
              if (i < savable.length - 1) await new Promise((r) => window.setTimeout(r, 250));
            }
            if (saved) showToast(saved > 1 ? `Saved ${saved} images` : 'Image saved', 'success');
            else showToast('This image could not be saved.', 'error');
          })();
        },
      });
    }
    if (canModify) {
      items.push(
        { id: 'edit', label: 'Edit', icon: <Pencil size={14} />, onSelect: () => startEditMessage(view) },
        {
          id: 'delete',
          label: 'Delete',
          icon: <Trash2 size={14} />,
          danger: true,
          onSelect: () => void handleDeleteMessage(view),
        }
      );
    }
    return items;
  };

  const handleClearChat = async () => {
    if (!activePeerInfo) return;
    const ok = await openConfirm({
      title: 'Clear chat?',
      message: `Clear your copy of the conversation with @${activePeerInfo.username}? The conversation stays in your inbox and new messages still arrive. @${activePeerInfo.username} keeps their copy.`,
      confirmLabel: 'Clear Chat',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.clearDmThread(activePeerInfo.username);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not clear chat.', 'error');
      return;
    }
    setMessages([]);
    showToast('Chat cleared', 'success');
    void loadThreads();
  };

  const handleDeleteChat = async () => {
    if (!activePeerInfo) return;
    const ok = await openConfirm({
      title: 'Delete chat?',
      message: `Delete the conversation with @${activePeerInfo.username} from your inbox? It reappears only if a new message arrives. @${activePeerInfo.username} keeps their copy.`,
      confirmLabel: 'Delete Chat',
      destructive: true,
    });
    if (!ok) return;
    const res = await apiClient.deleteDmThread(activePeerInfo.username);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not delete chat.', 'error');
      return;
    }
    setActivePeerInfo(null);
    setActivePeerUsername(null);
    setMessages([]);
    showToast('Chat deleted', 'success');
    void loadThreads();
  };

  const handleRetentionChange = async (next: string) => {
    if (!activePeerInfo) return;
    const mode: DmRetention = next === '24h' || next === 'after_viewing' ? next : 'never';
    const res = await apiClient.setDmThreadRetention(activePeerInfo.username, mode);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not update message history setting.', 'error');
      return;
    }
    setThreadRetention(mode);
    showToast(
      mode === 'never'
        ? 'Messages in this chat are kept until you clear them'
        : mode === '24h'
          ? 'Messages in this chat clear after 24 hours'
          : 'Messages in this chat clear after you view them',
      'success'
    );
  };

  const handleAddFriendFromWarning = async () => {
    if (!nonFriendWarning) return;
    setSendingFriendFromPopup(true);
    try {
      const res = await sendFriendRequest(nonFriendWarning.recipientUsername);
      if (res.ok) {
        setPendingFriendDirection('outgoing');
        showToast(`Friend request sent to @${nonFriendWarning.recipientUsername}`, 'success');
      } else {
        showToast(res.data?.error || 'Could not send friend request.', 'error');
      }
      setNonFriendWarning(null);
    } finally {
      setSendingFriendFromPopup(false);
    }
  };

  const handleAcceptDmRequest = async (peerId: string) => {
    const res = await apiClient.acceptMessageRequest(peerId);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not accept message request.', 'error');
      return;
    }
    showToast('Message request accepted', 'success');
    await loadThreads();
    if (activePeerUsername) {
      await openThreadByUsername(activePeerUsername);
    }
  };

  const handleDeclineDmRequest = async (peerId: string) => {
    const res = await apiClient.declineMessageRequest(peerId);
    if (!res.ok) {
      showToast(res.data?.error || 'Could not decline message request.', 'error');
      return;
    }
    showToast('Message request declined', 'info');
    if (activePeerInfo?.id === peerId) {
      setActivePeerInfo(null);
      setActivePeerUsername(null);
      setMessages([]);
    }
    await loadThreads();
  };

  const filteredThreads = useMemo(() => {
    if (threadTab === 'friends') return threads.filter((t) => t.isFriend);
    if (threadTab === 'requests') return threads.filter((t) => t.isIncomingRequest);
    return threads;
  }, [threads, threadTab]);

  const requestCount = useMemo(
    () => threads.filter((t) => t.isIncomingRequest).length,
    [threads]
  );

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-[20%] bg-[var(--accent-soft)] border border-[var(--accent)]/40 text-[var(--accent)] flex items-center justify-center mx-auto">
          <Lock size={22} />
        </div>
        <h1 className="text-2xl font-bold text-[var(--text)]">
          Messages
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Sign in to message people by @username. Messages, and the colors, palettes and images you send in them, are end-to-end encrypted.
        </p>
        <button
          type="button"
          onClick={() => setAuthModal({ open: true, reason: 'Sign in to access Prizm Messages.' })}
          className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer min-h-10"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  // Index of my most recent message in the open thread (its read receipt is shown under it).
  let lastOutgoingIndex = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].record.senderId === user.id) {
      lastOutgoingIndex = i;
      break;
    }
  }

  const activeThreadIsPendingIncoming = Boolean(
    activePeerInfo &&
      messages.some(
        (m) =>
          m.record.recipientId === user.id && m.record.requestStatus === 'pending'
      )
  );

  return (
    // data-clarity-mask: decrypted messages must never appear in Microsoft Clarity session recordings.
    <div data-clarity-mask="true" className={compact ? 'h-full min-h-0 flex flex-col gap-2.5' : 'space-y-3 pb-6'}>
      {/* Header (the compact modal shows its own title, so only the search stays) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {compact ? null : (
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[var(--text)] tracking-tight">Messages</h1>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-xs font-medium text-emerald-300 prizm-ui-noselect"
              title="End-to-end encrypted with ECDH P-256 + AES-GCM. Prizm stores only ciphertext."
            >
              <ShieldCheck size={12} />
              <span>End-to-end encrypted</span>
            </span>
          </div>
        )}

        <form onSubmit={handleLookupOrOpenHandle} className={`relative w-full ${compact ? '' : 'sm:w-80'}`}>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
            aria-label="Start chat with @username"
                type="text"
                value={usernameSearch}
                onChange={(e) => void handleUsernameSearch(e.target.value)}
                placeholder="Start chat with @username..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <button
              type="submit"
              disabled={!usernameSearch.trim()}
              className="px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium disabled:opacity-40 cursor-pointer shrink-0 min-h-10"
            >
              Open
            </button>
          </div>

          {userSearchResults.length > 0 || searchingUsers ? (
            <div className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden max-h-64 overflow-y-auto">
              {searchingUsers ? (
                <div className="p-3 text-xs text-[var(--text-secondary)]">Searching users...</div>
              ) : (
                userSearchResults.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setUsernameSearch('');
                      setUserSearchResults([]);
                      void openThreadByUsername(u.username);
                    }}
                    className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-[var(--panel)] text-left cursor-pointer border-b last:border-b-0 border-[var(--border)]/50 min-h-10"
                  >
                    <AvatarBox
                      src={u.avatarDataUrl}
                      name={u.displayName || u.username}
                      sizeClass="w-8 h-8"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--text)] truncate">
                          {u.displayName}
                        </span>
                        <UserIdentityBadges user={u} size={13} />
                      </div>
                      <div className="text-xs font-mono text-[var(--text-secondary)] truncate">
                        @{u.username}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </form>
      </div>

      {isFrozenAccount ? (
        <div className="rounded-2xl border border-sky-400/40 bg-sky-500/10 px-4 py-3 text-xs text-[var(--text)] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Account Frozen:</strong> Sending new messages is disabled while your account is frozen. You may appeal by emailing{' '}
            <a
              href={buildGmailComposeUrl(APPEAL_EMAIL, 'Account Freeze Appeal')}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline text-[var(--accent)]"
            >
              {APPEAL_EMAIL}
            </a>
            .
          </span>
        </div>
      ) : null}

      {keysLocked ? (
        <form
          onSubmit={handleUnlockKeys}
          autoComplete="off"
          className="rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3.5 space-y-2.5"
        >
          <div className="flex items-start gap-2.5">
            <KeyRound size={18} className="text-amber-300 shrink-0 mt-0.5" />
            <div className="text-xs text-[var(--text)] leading-relaxed space-y-1">
              <div className="font-bold">Unlock your messages on this browser</div>
              <div className="text-[var(--text-secondary)]">
                Your messages are end-to-end encrypted with a key that lives on your devices, not on Prizm&apos;s
                servers. This browser doesn&apos;t have it yet (new browser, or cookies were cleared). Enter your
                account password to restore it from your encrypted backup.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
            aria-label="Account password"
              type="password"
              autoComplete="current-password"
              value={unlockPassword}
              onChange={(e) => setUnlockPassword(e.target.value)}
              placeholder="Account password"
              className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={unlocking || !unlockPassword}
              className="px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium disabled:opacity-50 cursor-pointer min-h-10"
            >
              {unlocking ? 'Unlocking...' : 'Unlock Messages'}
            </button>
            <button
              type="button"
              disabled={unlocking}
              onClick={() => void handleRekey()}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] disabled:opacity-50 cursor-pointer min-h-10"
            >
              Start fresh instead
            </button>
          </div>
        </form>
      ) : null}

      {/* Main Split Inbox */}
      <div
        className={
          compact
            ? 'flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 gap-2.5'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-3 lg:h-[calc(100dvh-11.5rem)] lg:min-h-[34rem]'
        }
      >
        {/* Left Thread Sidebar */}
        <aside
          className={
            compact
              ? 'md:col-span-5 lg:col-span-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] p-2.5 flex flex-col gap-2.5 min-h-0 max-h-[40%] md:max-h-none shrink-0'
              : 'lg:col-span-4 xl:col-span-3 rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-3 flex flex-col gap-3 min-h-0 max-h-[70dvh] lg:max-h-none'
          }
        >
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setThreadTab('all')}
              className={`py-1.5 rounded-lg text-xs font-medium cursor-pointer min-h-10 ${
                threadTab === 'all'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}>
              All ({threads.length})
            </button>
            <button
              type="button"
              onClick={() => setThreadTab('friends')}
              className={`py-1.5 rounded-lg text-xs font-medium cursor-pointer min-h-10 ${
                threadTab === 'friends'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}>
              Friends
            </button>
            <button
              type="button"
              onClick={() => setThreadTab('requests')}
              className={`py-1.5 rounded-lg text-xs font-medium cursor-pointer min-h-10 ${
                threadTab === 'requests'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}>
              Requests{requestCount > 0 ? ` (${requestCount})` : ''}
            </button>
          </div>

          {/* Friends Quick Strip when starting new DM */}
          {friends.length > 0 && !compact ? (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--text-secondary)] px-1">
                Friends quick pick
              </div>
              <div className="flex flex-wrap gap-1.5">
                {friends.slice(0, 6).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => void openThreadByUsername(f.username)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-medium cursor-pointer min-h-10 ${
                      activePeerUsername?.toLowerCase() === f.username.toLowerCase()
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'bg-[var(--panel)] border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)]/40'
                    }`}>
                    <AvatarBox
                      src={f.avatarDataUrl}
                      name={f.displayName || f.username}
                      sizeClass="w-4 h-4"
                    />
                    <span>@{f.username}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex-1 min-h-0 overflow-y-auto -mx-1 px-1 space-y-0.5">
            {loadingThreads && threads.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
                Loading encrypted threads...
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-xs text-[var(--text-secondary)]">
                <MessageSquare size={22} className="mx-auto opacity-60" />
                <div>
                  {threadTab === 'requests'
                    ? 'No pending message requests.'
                    : 'No conversations yet. Search any @username above to start messaging.'}
                </div>
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isSelected =
                  activePeerUsername?.toLowerCase() === t.peer.username.toLowerCase();
                const latest = t.latestMessage;
                const lastIsMine = Boolean(latest && latest.senderId === user.id);
                const unread = t.unreadCount > 0;
                const preview = threadPreviews[t.peer.username] || 'Encrypted message';
                return (
                  <button
                    key={t.peer.id}
                    type="button"
                    onClick={() => void openThreadByUsername(t.peer.username)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`w-full px-2.5 py-2.5 rounded-2xl text-left transition-colors cursor-pointer flex items-center gap-3 min-h-10 ${
                      isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--panel)]'
                    }`}>
                    <AvatarBox
                      src={t.peer.avatarDataUrl}
                      name={t.peer.displayName || t.peer.username}
                      sizeClass={compact ? 'w-9 h-9' : 'w-11 h-11'}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            className={`text-[14px] truncate text-[var(--text)] ${unread ? 'font-bold' : 'font-medium'}`}
                          >
                            {t.peer.displayName || t.peer.username}
                          </span>
                          <UserIdentityBadges user={t.peer} size={12} showCrown={false} />
                        </div>
                        <span
                          className={`shrink-0 text-xs tabular-nums ${
                            unread ? 'text-[var(--accent)] font-medium' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {formatThreadTime(latest?.createdAt, nowMs)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span
                          className={`text-[13px] truncate ${
                            unread ? 'text-[var(--text)] font-medium' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {lastIsMine ? <span className="text-[var(--text-secondary)]">You: </span> : null}
                          {preview}
                        </span>
                        {unread ? (
                          <span
                            className="shrink-0 prizm-notif-badge prizm-notif-badge--inline"
                            aria-label={`${t.unreadCount} unread`}
                          >
                            {t.unreadCount > 99 ? '99+' : t.unreadCount}
                          </span>
                        ) : t.isIncomingRequest ? (
                          <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-xs font-bold">
                            Request
                          </span>
                        ) : lastIsMine && latest?.readAt ? (
                          <span className="shrink-0 text-xs text-[var(--text-secondary)]">Seen</span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Conversation Workspace */}
        <section
          className={
            compact
              ? 'md:col-span-7 lg:col-span-8 flex-1 md:flex-none rounded-2xl bg-[var(--background)] border border-[var(--border)] flex flex-col overflow-hidden min-h-0'
              : 'lg:col-span-8 xl:col-span-9 rounded-3xl bg-[var(--surface)] border border-[var(--border)] flex flex-col overflow-hidden min-h-0 h-[75dvh] lg:h-auto'
          }
        >
          {!activePeerInfo ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-[20%] bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent)] flex items-center justify-center">
                <MessageSquare size={24} />
              </div>
              <h2 className="text-lg font-bold text-[var(--text)]">Select or start a conversation</h2>
              <p className="text-xs text-[var(--text-secondary)] max-w-md">
                Pick a conversation on the left or search any Prizm @username above. Messages are encrypted client-side before touching the server, and can include colors, palettes, gradients, images, posts, and profiles.
              </p>
            </div>
          ) : (
            <>
              {/* Active Thread Header */}
              <div className="px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3 bg-[var(--panel)]/40">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBox
                    src={activePeerInfo.avatarDataUrl}
                    name={activePeerInfo.displayName || activePeerInfo.username}
                    sizeClass="w-10 h-10"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openUserProfile(activePeerInfo.username)}
                        title={`View @${activePeerInfo.username}'s profile`}
                        className="text-sm font-bold text-[var(--text)] truncate hover:underline cursor-pointer bg-transparent border-0 p-0"
                      >
                        {activePeerInfo.displayName}
                      </button>
                      <UserIdentityBadges user={activePeerInfo} size={14} />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="font-mono">@{activePeerInfo.username}</span>
                      <span>,</span>
                      {isFriendWithPeer ? (
                        <span className="text-emerald-300 font-medium">Friends</span>
                      ) : pendingFriendDirection === 'outgoing' ? (
                        <span className="text-amber-300 font-medium">Friend request sent</span>
                      ) : (
                        <span className="text-amber-300 font-medium">Not friends</span>
                      )}
                    </div>
                  </div>
                </div>

                {!isFriendWithPeer && pendingFriendDirection === 'none' && !isFrozenAccount ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await sendFriendRequest(activePeerInfo.username);
                      if (res.ok) {
                        setPendingFriendDirection('outgoing');
                        showToast(`Friend request sent to @${activePeerInfo.username}`, 'success');
                      } else {
                        showToast(res.data?.error || 'Could not send friend request.', 'error');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer min-h-10"
                  >
                    <UserPlus size={13} />
                    <span>Add friend</span>
                  </button>
                ) : null}

                <div ref={chatMenuRef} className="relative ml-auto">
                  <button
                    type="button"
                    onClick={() => setChatMenuOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={chatMenuOpen}
                    aria-label="Chat settings"
                    title="Chat settings"
                    className={`p-2 rounded-xl transition-colors cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center ${
                      chatMenuOpen
                        ? 'bg-[var(--panel)] text-[var(--text)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
                    }`}>
                    <MoreHorizontal size={17} />
                  </button>
                  {chatMenuOpen ? (
                    <div
                      role="menu"
                      className="absolute right-0 top-full mt-1.5 z-30 w-60 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-1.5"
                    >
                      <div className="px-2.5 pt-1.5 pb-1 text-xs font-bold text-[var(--text-secondary)] prizm-ui-noselect">
                        Message history (your copy)
                      </div>
                      {(
                        [
                          { value: 'never', label: 'Keep history' },
                          { value: '24h', label: 'Clear after 24 hours' },
                          { value: 'after_viewing', label: 'Clear after viewing' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          role="menuitemradio"
                          aria-checked={threadRetention === opt.value}
                          onClick={() => void handleRetentionChange(opt.value)}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-h-10"
                        >
                          <span>{opt.label}</span>
                          {threadRetention === opt.value ? <Check size={13} className="text-[var(--accent)]" /> : null}
                        </button>
                      ))}
                      <div className="my-1.5 border-t border-[var(--border)]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setChatMenuOpen(false);
                          void handleClearChat();
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-h-10"
                      >
                        <Eraser size={13} className="text-[var(--text-secondary)]" />
                        <span>Clear chat history</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setChatMenuOpen(false);
                          void handleDeleteChat();
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[var(--danger)] hover:bg-red-500/10 cursor-pointer min-h-10"
                      >
                        <Trash2 size={13} />
                        <span>Delete chat</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Pending Message Request Accept/Decline Banner */}
              {activeThreadIsPendingIncoming ? (
                <div className="px-5 py-3 bg-amber-500/15 border-b border-amber-400/40 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--text)]">
                    <strong>Message Request:</strong> @{activePeerInfo.username} isn&apos;t on your friends list. Accepting lets future messages flow straight into your inbox.
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDeclineDmRequest(activePeerInfo.id)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleAcceptDmRequest(activePeerInfo.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer min-h-10"
                    >
                      <Check size={13} />
                      <span>Accept request</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Message Feed */}
              <div
                ref={threadScrollRef}
                className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-5 pb-4 space-y-4"
              >
                {loadingThread ? (
                  <div className="py-10 text-center text-xs text-[var(--text-secondary)]">
                    Decrypting messages locally...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-10 text-center space-y-2 text-xs text-[var(--text-secondary)]">
                    <Lock size={20} className="mx-auto text-[var(--accent)]" />
                    <div>
                      Start an encrypted conversation with <strong>@{activePeerInfo.username}</strong>.
                    </div>
                    {!isFriendWithPeer ? (
                      <div className="text-xs text-amber-300">
                        Since you&apos;re not friends yet, your first message will arrive as a Message Request.
                      </div>
                    ) : null}
                  </div>
                ) : (
                  messages.map((view, index) => {
                    const { record } = view;
                    const isMine = record.senderId === user.id;
                    const remainingMs = isMine ? editWindowRemainingMs(record.createdAt, nowMs) : 0;
                    const isEditing = editingMessageId === record.id;
                    const prev = index > 0 ? messages[index - 1].record : null;
                    const showDay =
                      !prev || new Date(prev.createdAt).toDateString() !== new Date(record.createdAt).toDateString();
                    const isLastOutgoing = isMine && index === lastOutgoingIndex;
                    return (
                      <div key={record.id} className="space-y-1">
                      {showDay ? (
                        <div className="flex items-center gap-3 py-1 prizm-ui-noselect" role="separator">
                          <span className="flex-1 h-px bg-[var(--border)]" />
                          <span className="text-xs font-medium text-[var(--text-secondary)]">
                            {formatDayLabel(record.createdAt, nowMs)}
                          </span>
                          <span className="flex-1 h-px bg-[var(--border)]" />
                        </div>
                      ) : null}
                      <DmMessageBubble
                        key={record.id}
                        view={view}
                        isMine={isMine}
                        peerLabel={activePeerInfo.displayName || activePeerInfo.username}
                        resolvedMentions={resolvedMentions}
                        remainingEditMs={remainingMs}
                        isEditing={isEditing}
                        highlighted={highlightedId === record.id}
                        toolbarVisible={selectedMessageId === record.id}
                        onSelect={() =>
                          setSelectedMessageId((cur) => (cur === record.id ? null : record.id))
                        }
                        onReact={(emoji) => void reactToMessage(view, emoji, 'add')}
                        onToggleReaction={(emoji) => void reactToMessage(view, emoji)}
                        onReply={() => startReply(view)}
                        onOpenMenu={(x, y) => setContextMenu({ view, x, y })}
                        onOpenReactionPicker={(anchor) => setReactionPicker({ view, anchor })}
                        onOpenImages={(images, index) => setViewer({ images, index })}
                        onJumpToMessage={jumpToMessage}
                        onStartEdit={() => startEditMessage(view)}
                        onDelete={() => void handleDeleteMessage(view)}
                        editor={
                          <div className="space-y-1.5">
                            <textarea
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                              rows={2}
                              autoFocus
                              aria-label="Edit message"
                              className="w-full min-w-[220px] px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)] resize-y select-text"
                            />
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingMessageId(null)}
                                className="px-2 py-0.5 rounded-md bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer min-h-10"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleSaveEdit(view)}
                                className="px-2 py-0.5 rounded-md bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer min-h-10"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        }
                        renderAttachment={(att) => (
                          <AttachmentCard
                            attachment={att}
                            onApplyColor={(hex) => {
                              setActiveColor(hex);
                              showToast(`Applied ${hex} to workspace`, 'success');
                            }}
                            onLoadPalette={(colors) => {
                              setActivePalette(colors);
                              navigate('palette-maker');
                              showToast('Loaded palette into Palette Maker', 'success');
                            }}
                            onOpenFeed={() => navigate('feed')}
                            onMessageUser={(uname) => void openThreadByUsername(uname)}
                            onCopyCss={(css) => {
                              void navigator.clipboard?.writeText(css);
                              showToast('Gradient CSS copied', 'success');
                            }}
                          />
                        )}
                      />
                      {isLastOutgoing && !record.deletedAt ? (
                        <div
                          className="flex justify-end pr-1 text-xs text-[var(--text-secondary)] prizm-ui-noselect"
                          aria-live="polite"
                        >
                          {record.requestStatus === 'pending' ? (
                            <span>Sent as a message request</span>
                          ) : record.readAt ? (
                            <span className="inline-flex items-center gap-1">
                              <CheckCheck size={12} className="text-[var(--accent)]" />
                              {formatSeenLabel(record.readAt, nowMs)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1" title="Stored encrypted on Prizm; delivered when they open Messages">
                              <Check size={12} />
                              Sent
                            </span>
                          )}
                        </div>
                      ) : null}
                      </div>
                    );
                  })
                )}
                <div ref={threadBottomRef} />
              </div>

              {/* Staged Attachments Preview Bar */}
              {stagedAttachments.length > 0 ? (
                <div className="px-4 py-2 border-t border-[var(--border)] bg-[var(--panel)]/60 flex flex-wrap gap-2">
                  {stagedAttachments.map((att, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)]"
                    >
                      <span className="capitalize">{att.type}</span>
                      {att.type === 'color' ? (
                        <span
                          className="w-3 h-3 rounded-sm border border-white/20"
                          style={{ backgroundColor: att.hex }}
                        />
                      ) : null}
                      {att.type === 'post' ? (
                        <span className="max-w-[110px] truncate text-[var(--text-secondary)]">
                          {att.title}
                        </span>
                      ) : null}
                      {att.type === 'profile' ? (
                        <span className="text-[var(--text-secondary)]">@{att.username}</span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          setStagedAttachments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove attachment"
                        className="text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Attachment Picker Drawer */}
              {attachMenuTab ? (
                <div className="p-4 border-t border-[var(--border)] bg-[var(--panel)]/80 space-y-3">
                  {attachMenuTab === 'color' ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--text)]">Attach a color</span>
                        <button
                          type="button"
                          onClick={() =>
                            openColorPicker(activeColor, (chosen) => {
                              setStagedAttachments((prev) => [
                                ...prev,
                                { type: 'color', hex: chosen, name: chosen },
                              ]);
                              setAttachMenuTab(null);
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer min-h-10"
                        >
                          <Pipette size={12} />
                          <span>Pick custom HEX</span>
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setStagedAttachments((prev) => [
                              ...prev,
                              { type: 'color', hex: activeColor, name: 'Active Workspace Color' },
                            ]);
                            setAttachMenuTab(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs cursor-pointer min-h-10"
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-sm"
                            style={{ backgroundColor: activeColor }}
                          />
                          <span>{activeColor}</span>
                        </button>
                        {savedColors.slice(0, 10).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setStagedAttachments((prev) => [
                                ...prev,
                                { type: 'color', hex: c.hex, name: c.name },
                              ]);
                              setAttachMenuTab(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs cursor-pointer min-h-10"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-sm"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span>{c.name || c.hex}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {attachMenuTab === 'palette' ? (
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[var(--text)]">Attach a palette</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setStagedAttachments((prev) => [
                              ...prev,
                              {
                                type: 'palette',
                                name: 'Active Workspace Palette',
                                colors: activePalette,
                              },
                            ]);
                            setAttachMenuTab(null);
                          }}
                          className="p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-left cursor-pointer space-y-1.5"
                        >
                          <div className="text-xs font-medium text-[var(--text)]">
                            Active palette
                          </div>
                          <div className="flex h-4 rounded overflow-hidden">
                            {activePalette.map((c, i) => (
                              <div key={i} className="flex-1" style={{ backgroundColor: c }} />
                            ))}
                          </div>
                        </button>
                        {savedPalettes.slice(0, 8).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setStagedAttachments((prev) => [
                                ...prev,
                                { type: 'palette', name: p.name, colors: p.colors },
                              ]);
                              setAttachMenuTab(null);
                            }}
                            className="p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-left cursor-pointer space-y-1.5"
                          >
                            <div className="text-xs font-medium text-[var(--text)] truncate">
                              {p.name}
                            </div>
                            <div className="flex h-4 rounded overflow-hidden">
                              {(p.colors || []).map((c: string, i: number) => (
                                <div key={i} className="flex-1" style={{ backgroundColor: c }} />
                              ))}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {attachMenuTab === 'gradient' ? (
                    <div className="space-y-2.5">
                      <div className="text-xs font-bold text-[var(--text)]">Create gradient</div>
                      <div
                        className="h-10 rounded-xl border border-white/15"
                        style={{
                          background:
                            gradType === 'radial'
                              ? `radial-gradient(circle, ${gradColorA}, ${gradColorB})`
                              : `linear-gradient(${gradAngle}deg, ${gradColorA}, ${gradColorB})`,
                        }}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openColorPicker(gradColorA, (c) => setGradColorA(normalizeHex(c) || c))
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs cursor-pointer min-h-10"
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-sm"
                            style={{ backgroundColor: gradColorA }}
                          />
                          <span>Start {gradColorA}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openColorPicker(gradColorB, (c) => setGradColorB(normalizeHex(c) || c))
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs cursor-pointer min-h-10"
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-sm"
                            style={{ backgroundColor: gradColorB }}
                          />
                          <span>End {gradColorB}</span>
                        </button>
                        <div className="w-28">
                          <CustomSelect
                            value={gradType}
                            onChange={setGradType}
                            options={[
                              { value: 'linear', label: 'Linear' },
                              { value: 'radial', label: 'Radial' },
                            ]}
                          />
                        </div>
                        {gradType === 'linear' ? (
                          <div className="w-24">
                            <CustomSelect
                              value={gradAngle}
                              onChange={setGradAngle}
                              options={[
                                { value: '90', label: '90°' },
                                { value: '135', label: '135°' },
                                { value: '180', label: '180°' },
                                { value: '45', label: '45°' },
                              ]}
                            />
                          </div>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            const css =
                              gradType === 'radial'
                                ? `radial-gradient(circle, ${gradColorA}, ${gradColorB})`
                                : `linear-gradient(${gradAngle}deg, ${gradColorA}, ${gradColorB})`;
                            setStagedAttachments((prev) => [
                              ...prev,
                              {
                                type: 'gradient',
                                name: `${gradColorA} → ${gradColorB}`,
                                css,
                                gradientType: gradType,
                                angle: Number(gradAngle),
                              },
                            ]);
                            setAttachMenuTab(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium cursor-pointer min-h-10"
                        >
                          Attach gradient
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {attachMenuTab === 'post' ? (
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[var(--text)]">
                        Share a community post
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-1.5">
                        {feedPostsForAttach.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setStagedAttachments((prev) => [
                                ...prev,
                                {
                                  type: 'post',
                                  postId: p.id,
                                  title: p.title,
                                  caption: p.caption,
                                  colors: p.colors || [],
                                  authorUsername: p.author?.username || p.authorUsername || 'user',
                                  authorDisplayName: p.author?.displayName || p.authorDisplayName,
                                },
                              ]);
                              setAttachMenuTab(null);
                            }}
                            className="w-full p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-left hover:border-[var(--accent)] cursor-pointer flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[var(--text)] truncate">
                                {p.title}
                              </div>
                              <div className="text-xs text-[var(--text-secondary)]">
                                @{p.author?.username || 'user'}
                              </div>
                            </div>
                            <span className="text-xs font-medium text-[var(--accent)] shrink-0">
                              Attach
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {attachMenuTab === 'profile' ? (
                    <div className="space-y-2">
                      <input
            aria-label="Search your friends"
                        type="text"
                        value={profileSearchQuery}
                        onChange={(e) => handleProfileAttachSearch(e.target.value)}
                        placeholder="Search your friends..."
                        className="w-full px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                      />
                      <div className="text-xs text-[var(--text-secondary)]">
                        Only your friends&apos; profiles can be shared.
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-1.5">
                        {profileSearchResults.length === 0 ? (
                          <div className="py-3 text-center text-xs text-[var(--text-secondary)]">
                            {friends.length === 0
                              ? 'Add friends to share their profiles.'
                              : 'No friends match that search.'}
                          </div>
                        ) : null}
                        {profileSearchResults.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              setStagedAttachments((prev) => [
                                ...prev,
                                {
                                  type: 'profile',
                                  userId: u.id,
                                  username: u.username,
                                  displayName: u.displayName || u.username,
                                  bio: u.bio || '',
                                  avatarDataUrl: u.avatarDataUrl || '',
                                },
                              ]);
                              setAttachMenuTab(null);
                            }}
                            className="w-full p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-left hover:border-[var(--accent)] cursor-pointer flex items-center gap-2.5"
                          >
                            <AvatarBox
                              src={u.avatarDataUrl}
                              name={u.displayName || u.username}
                              sizeClass="w-7 h-7"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-[var(--text)] truncate">
                                {u.displayName}
                              </div>
                              <div className="text-xs font-mono text-[var(--text-secondary)]">
                                @{u.username}
                              </div>
                            </div>
                            <span className="text-xs font-medium text-[var(--accent)]">
                              Share profile
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Encrypted Message Composer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3.5 border-t border-[var(--border)] space-y-2.5 bg-[var(--surface)]"
              >
                {replyingTo ? (
                  <div className="flex items-start justify-between gap-2 px-3 py-2 rounded-xl border-l-2 border-[var(--accent)] bg-[var(--panel)]/70">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--accent)] flex items-center gap-1">
                        <CornerUpLeft size={11} />
                        Replying to{' '}
                        {replyingTo.record.senderId === user.id
                          ? 'yourself'
                          : activePeerInfo.displayName || activePeerInfo.username}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        {messagePreview(replyingTo.payload)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyingTo(null)}
                      aria-label="Cancel reply"
                      className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer shrink-0 min-w-10 min-h-10 inline-flex items-center justify-center"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ) : null}
                <AttachmentTray
                  attachments={pendingFiles}
                  busy={processingFiles}
                  limits={DM_ATTACHMENT_LIMITS}
                  onRemove={(id) => setPendingFiles((prev) => prev.filter((a) => a.id !== id))}
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void openAttachTab('color')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                  >
                    <Palette size={12} />
                    <span>Color</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAttachTab('palette')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                  >
                    <Layers size={12} />
                    <span>Palette</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAttachTab('gradient')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                  >
                    <Sparkles size={12} />
                    <span>Gradient</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={isFrozenAccount}
                    title={`Attach up to ${DM_ATTACHMENT_LIMITS.maxImages} images and ${DM_ATTACHMENT_LIMITS.maxFiles} files. Or paste images`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer disabled:opacity-50 min-h-10"
                  >
                    <Paperclip size={12} />
                    <span>Attach</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAttachTab('post')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                  >
                    <FileText size={12} />
                    <span>Post</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAttachTab('profile')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                  >
                    <UserIcon size={12} />
                    <span>Profile</span>
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    multiple
                    accept={FILE_INPUT_ACCEPT}
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      e.target.value = '';
                      void addIncomingFiles(files, 'picker');
                    }}
                  />
                </div>

                <div className="flex items-end gap-2">
                  <div className="relative flex-1 min-w-0">
                    {shortcodeSuggest ? (
                      <ul
                        role="listbox"
                        aria-label="Emoji suggestions"
                        className="absolute bottom-full left-0 mb-1.5 z-20 w-64 max-w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl p-1"
                      >
                        {shortcodeSuggest.items.map((entry, i) => (
                          <li key={entry.emoji} role="option" aria-selected={i === shortcodeSuggest.index}>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => pickShortcodeSuggestion(entry)}
                              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs cursor-pointer min-h-10 ${
                                i === shortcodeSuggest.index ? 'bg-[var(--panel)]' : 'hover:bg-[var(--panel)]'
                              }`}>
                              <span className="text-base leading-none">{entry.emoji}</span>
                              <span className="font-mono text-[var(--text)]">:{entry.aliases[0]}:</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <textarea
                      ref={draftInputRef}
                      value={draftText}
                      rows={1}
                      onChange={(e) => handleDraftChange(e.currentTarget)}
                      onPaste={(e) => {
                        const files = getPastedFiles(e);
                        if (files.length > 0) {
                          e.preventDefault();
                          void addIncomingFiles(files, 'paste');
                        }
                      }}
                      onKeyDown={(e) => {
                        if (shortcodeSuggest && shortcodeSuggest.items.length > 0) {
                          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                            e.preventDefault();
                            const n = shortcodeSuggest.items.length;
                            const delta = e.key === 'ArrowDown' ? 1 : -1;
                            setShortcodeSuggest({ ...shortcodeSuggest, index: (shortcodeSuggest.index + delta + n) % n });
                            return;
                          }
                          if (e.key === 'Enter' || e.key === 'Tab') {
                            e.preventDefault();
                            pickShortcodeSuggestion(shortcodeSuggest.items[shortcodeSuggest.index]);
                            return;
                          }
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            setShortcodeSuggest(null);
                            return;
                          }
                        }
                        if (e.key === 'Escape' && replyingTo) {
                          e.preventDefault();
                          setReplyingTo(null);
                          return;
                        }
                        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          e.currentTarget.form?.requestSubmit();
                        }
                      }}
                      disabled={isFrozenAccount}
                      aria-label={`Message @${activePeerInfo.username}`}
                      placeholder={
                        isFrozenAccount
                          ? 'Messaging disabled while account is frozen'
                          : `Message @${activePeerInfo.username}. Paste images, :shortcodes: for emoji`
                      }
                      className="block w-full resize-none overflow-hidden px-3.5 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-50 select-text"
                    />
                  </div>
                  <button
                    ref={emojiButtonRef}
                    type="button"
                    disabled={isFrozenAccount}
                    onClick={() =>
                      setComposerEmojiAnchor((cur) =>
                        cur ? null : emojiButtonRef.current?.getBoundingClientRect() || null
                      )
                    }
                    aria-label="Insert emoji"
                    title="Insert emoji"
                    className="p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    <Smile size={16} />
                  </button>
                  <button
                    type="submit"
                    disabled={
                      sending ||
                      processingFiles ||
                      isFrozenAccount ||
                      (!draftText.trim() && stagedAttachments.length === 0 && pendingFiles.length === 0)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium hover:opacity-95 disabled:opacity-40 cursor-pointer shrink-0 min-h-10"
                  >
                    <Send size={14} />
                    <span>{sending ? 'Encrypting...' : 'Send'}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      {compact && onOpenFullPage ? (
        <div className="flex justify-center shrink-0 prizm-ui-noselect">
          <button
            type="button"
            onClick={() => onOpenFullPage(activePeerUsername)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--accent)]/50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
          >
            <span>Open Messages page</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Message interaction overlays (portaled, never clipped by the chat container) */}
      {contextMenu ? (
        <MessageContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={messageMenuItems(contextMenu.view)}
          reactedEmojis={(contextMenu.view.record.reactions || [])
            .filter((r) => r.reactedByMe)
            .map((r) => r.emoji)}
          onReact={(emoji) => void reactToMessage(contextMenu.view, emoji)}
          onMoreReactions={(anchor) => {
            const view = contextMenu.view;
            setContextMenu(null);
            setReactionPicker({ view, anchor });
          }}
          onClose={() => setContextMenu(null)}
        />
      ) : null}
      {reactionPicker ? (
        <EmojiPicker
          anchor={reactionPicker.anchor}
          title="React with an emoji"
          onPick={(emoji) => {
            const view = reactionPicker.view;
            setReactionPicker(null);
            void reactToMessage(view, emoji, 'add');
          }}
          onClose={() => setReactionPicker(null)}
        />
      ) : null}
      {composerEmojiAnchor ? (
        <EmojiPicker
          anchor={composerEmojiAnchor}
          title="Insert an emoji"
          onPick={(emoji) => {
            setComposerEmojiAnchor(null);
            insertAtCaret(emoji);
          }}
          onClose={() => setComposerEmojiAnchor(null)}
        />
      ) : null}
      {forwardingView ? (
        <ForwardMessageModal
          targets={forwardTargets}
          preview={messagePreview(forwardingView.payload)}
          sending={forwardSending}
          onForward={(username) => void handleForward(username)}
          onClose={() => setForwardingView(null)}
        />
      ) : null}
      {viewer ? (
        <ImageViewer
          images={viewer.images}
          startIndex={viewer.index}
          title={activePeerInfo ? `Chat with @${activePeerInfo.username}` : undefined}
          onClose={() => setViewer(null)}
        />
      ) : null}

      {/* Non-Friend Message Request Warning Popup (exact copy & 2 buttons from Task #4 b & c) */}
      {nonFriendWarning?.open && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="non-friend-warning-title"
            >
              <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-[20%] bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                    <AlertTriangle size={20} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 id="non-friend-warning-title" className="text-base font-bold text-[var(--text)]">
                      Message request sent
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      You don&apos;t have {nonFriendWarning.recipientDisplayName} added. Add them as a friend, or wait for them to accept your message request.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setNonFriendWarning(null)}
                    className="px-4 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
                  >
                    Wait
                  </button>
                  <button
                    type="button"
                    disabled={sendingFriendFromPopup}
                    onClick={() => void handleAddFriendFromWarning()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-medium hover:opacity-95 disabled:opacity-50 cursor-pointer min-h-10"
                  >
                    <UserPlus size={14} />
                    <span>{sendingFriendFromPopup ? 'Adding...' : 'Add Friend'}</span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
