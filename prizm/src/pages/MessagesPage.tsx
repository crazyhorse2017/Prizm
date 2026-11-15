import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Layers,
  Lock,
  MessageSquare,
  Palette,
  Paperclip,
  Pipette,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  UserPlus,
  X,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import {
  decryptDirectMessageEnvelope,
  encryptDirectMessageEnvelope,
  ensureUserE2EEKeys,
  isValidEcPublicJwk,
} from '../utils/e2ee.ts';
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

interface DecryptedMessageView {
  record: DirectMessageRecord;
  payload: DecryptedDmPayload;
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
      className={`${sizeClass} rounded-[20%] bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-[var(--accent)] font-bold flex items-center justify-center uppercase shrink-0`}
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
            <div className="text-[11px] font-mono text-[var(--text-secondary)]">
              {attachment.hex}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onApplyColor(attachment.hex)}
          className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-semibold hover:opacity-90 cursor-pointer shrink-0"
        >
          Use Color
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
            className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-semibold hover:opacity-90 cursor-pointer shrink-0"
          >
            Load Palette
          </button>
        </div>
        <div className="flex h-7 rounded-lg overflow-hidden border border-white/10">
          {(attachment.colors || []).map((hex, i) => (
            <button
              key={`${hex}-${i}`}
              type="button"
              onClick={() => onApplyColor(hex)}
              title={`${hex} — Apply`}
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
          <div className="text-[11px] font-mono text-[var(--text-secondary)] truncate">
            {attachment.name || attachment.css}
          </div>
          <button
            type="button"
            onClick={() => onCopyCss(attachment.css)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text)] cursor-pointer shrink-0"
          >
            <Copy size={11} />
            <span>CSS</span>
          </button>
        </div>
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
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
            Shared Community Post
          </span>
          <button
            type="button"
            onClick={onOpenFeed}
            className="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
          >
            View Feed
          </button>
        </div>
        <div className="text-xs font-bold text-[var(--text)]">{attachment.title}</div>
        {attachment.caption ? (
          <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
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
        <div className="text-[11px] text-[var(--text-secondary)]">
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
            <div className="text-[11px] font-mono text-[var(--text-secondary)] truncate">
              @{attachment.username}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onMessageUser(attachment.username)}
          className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-semibold cursor-pointer shrink-0"
        >
          Message
        </button>
      </div>
    );
  }

  return null;
}

export function MessagesPage() {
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
  } = usePrizm();

  const [myPrivateJwk, setMyPrivateJwk] = useState<JsonWebKey | null>(null);
  const [myPublicJwk, setMyPublicJwk] = useState<JsonWebKey | null>(null);

  const [threads, setThreads] = useState<DirectMessageThreadSummary[]>([]);
  const [threadPreviews, setThreadPreviews] = useState<Record<string, string>>({});
  const [threadTab, setThreadTab] = useState<'all' | 'friends' | 'requests'>('all');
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
    void ensureUserE2EEKeys(user.id, user.e2eePublicKey || null).then(async ({ bundle, needsServerSync }) => {
      if (cancelled) return;
      setMyPrivateJwk(bundle.privateJwk);
      setMyPublicJwk(bundle.publicJwk);
      if (needsServerSync) {
        const res = await apiClient.updateE2EEKey(bundle.publicJwk);
        if (res.ok && !cancelled) {
          setUser((prev) => (prev && prev.id === user.id ? { ...prev, e2eePublicKey: bundle.publicJwk } : prev));
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.e2eePublicKey, setUser]);

  // Accept incoming DM share draft (e.g. from Feed, Color Explorer, Palette Maker, Gradient, Profile)
  useEffect(() => {
    if (dmShareDraft) {
      setStagedAttachments((prev) => [...prev, dmShareDraft]);
      setDmShareDraft(null);
      showToast('Item attached to DM composer — choose a @username recipient', 'info');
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
    async (rawUsername: string) => {
      const clean = rawUsername.trim().replace(/^@/, '');
      if (!clean || !user?.id) return;
      setActivePeerUsername(clean);
      setLoadingThread(true);
      try {
        const threadRes = await apiClient.getMessageThread(clean);
        if (!threadRes.ok) {
          showToast(threadRes.data?.error || 'Could not load conversation.', 'error');
          return;
        }
        setActivePeerInfo(threadRes.data.peer);
        setIsFriendWithPeer(Boolean(threadRes.data.isFriend));
        setPendingFriendDirection(threadRes.data.pendingFriendRequest || 'none');

        const rawMsgs: DirectMessageRecord[] = Array.isArray(threadRes.data.messages)
          ? threadRes.data.messages
          : [];
        if (myPrivateJwk) {
          const decrypted = await Promise.all(
            rawMsgs.map(async (rec) => ({
              record: rec,
              payload: await decryptDirectMessageEnvelope(myPrivateJwk, user.id, rec),
            }))
          );
          setMessages(decrypted);
        } else {
          setMessages(
            rawMsgs.map((rec) => ({
              record: rec,
              payload: { v: 1, text: '[Unlocking E2EE key...]' },
            }))
          );
        }
        void loadThreads();
      } finally {
        setLoadingThread(false);
      }
    },
    [user?.id, myPrivateJwk, loadThreads, showToast]
  );

  // Re-decrypt messages if key finishes loading after thread opened
  useEffect(() => {
    if (!user?.id || !myPrivateJwk || messages.length === 0) return;
    if (messages.some((m) => m.payload.text === '[Unlocking E2EE key...]')) {
      void openThreadByUsername(activePeerUsername || '');
    }
  }, [myPrivateJwk, user?.id]);

  useEffect(() => {
    if (threadBottomRef.current) {
      threadBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, activePeerUsername]);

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
      const res = await apiClient.getPosts('all', '');
      if (res.ok && Array.isArray(res.data?.posts)) {
        setFeedPostsForAttach(res.data.posts.slice(0, 15));
      }
    }
    if (tab === 'profile' && profileSearchResults.length === 0) {
      const res = await apiClient.searchUsersForDm('');
      if (res.ok && Array.isArray(res.data?.users)) {
        setProfileSearchResults(res.data.users);
      }
    }
  };

  const handleProfileAttachSearch = async (q: string) => {
    setProfileSearchQuery(q);
    const res = await apiClient.searchUsersForDm(q);
    if (res.ok && Array.isArray(res.data?.users)) {
      setProfileSearchResults(res.data.users);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activePeerInfo) return;
    if (isFrozenAccount) {
      showToast('Frozen accounts cannot send direct messages. Appeal to labs.prizm@gmail.com.', 'error');
      return;
    }
    const cleanText = draftText.trim();
    if (!cleanText && stagedAttachments.length === 0) return;
    if (!myPrivateJwk || !myPublicJwk) {
      showToast('E2EE encryption keys are still initializing.', 'error');
      return;
    }
    if (!isValidEcPublicJwk(activePeerInfo.e2eePublicKey)) {
      showToast(
        `@${activePeerInfo.username} does not have an active E2EE public key yet. Ask them to sign in once to initialize encrypted chat.`,
        'error'
      );
      return;
    }

    setSending(true);
    try {
      const envelope = await encryptDirectMessageEnvelope({
        senderPrivateJwk: myPrivateJwk,
        senderPublicJwk: myPublicJwk,
        recipientPublicJwk: activePeerInfo.e2eePublicKey,
        payload: {
          v: 1,
          text: cleanText,
          attachments: stagedAttachments,
        },
      });

      const res = await apiClient.sendDirectMessage({
        recipientUsername: activePeerInfo.username,
        encryptedPayloadJson: envelope.encryptedPayloadJson,
        senderPubJwk: envelope.senderPubJwk,
        recipientPubJwk: envelope.recipientPubJwk,
        iv: envelope.iv,
      });

      if (!res.ok) {
        showToast(res.data?.error || 'Failed to send message.', 'error');
        return;
      }

      setDraftText('');
      setStagedAttachments([]);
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
        <h1 className="text-2xl font-extrabold text-[var(--text)]">
          End-to-End Encrypted Messaging
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Sign in to send private, ECDH + AES-GCM encrypted messages, colors, palettes, gradients, images, posts, and profiles directly by @username.
        </p>
        <button
          type="button"
          onClick={() => setAuthModal({ open: true, reason: 'Sign in to access Prizm Messages.' })}
          className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const activeThreadIsPendingIncoming = Boolean(
    activePeerInfo &&
      messages.some(
        (m) =>
          m.record.recipientId === user.id && m.record.requestStatus === 'pending'
      )
  );

  return (
    <div className="space-y-4 pb-16">
      {/* Header */}
      <div className="rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-bold text-emerald-300 mb-1.5">
            <ShieldCheck size={13} />
            <span>End-to-End Encrypted (ECDH P-256 + AES-GCM)</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--text)] tracking-tight">
            Messages
          </h1>
        </div>

        <form onSubmit={handleLookupOrOpenHandle} className="relative w-full sm:w-80">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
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
              className="px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold disabled:opacity-40 cursor-pointer shrink-0"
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
                    className="w-full px-3 py-2.5 flex items-center gap-2.5 hover:bg-[var(--panel)] text-left cursor-pointer border-b last:border-b-0 border-[var(--border)]/50"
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
                      <div className="text-[11px] font-mono text-[var(--text-secondary)] truncate">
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
            <a href="mailto:labs.prizm@gmail.com" className="font-semibold underline text-[var(--accent)]">
              labs.prizm@gmail.com
            </a>
            .
          </span>
        </div>
      ) : null}

      {/* Main Split Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[540px]">
        {/* Left Thread Sidebar */}
        <aside className="lg:col-span-4 rounded-3xl bg-[var(--surface)] border border-[var(--border)] p-4 flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--panel)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setThreadTab('all')}
              className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                threadTab === 'all'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              All ({threads.length})
            </button>
            <button
              type="button"
              onClick={() => setThreadTab('friends')}
              className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                threadTab === 'friends'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              Friends
            </button>
            <button
              type="button"
              onClick={() => setThreadTab('requests')}
              className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                threadTab === 'requests'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              Requests{requestCount > 0 ? ` (${requestCount})` : ''}
            </button>
          </div>

          {/* Friends Quick Strip when starting new DM */}
          {friends.length > 0 ? (
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] px-1">
                Friends Quick Pick
              </div>
              <div className="flex flex-wrap gap-1.5">
                {friends.slice(0, 6).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => void openThreadByUsername(f.username)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                      activePeerUsername?.toLowerCase() === f.username.toLowerCase()
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'bg-[var(--panel)] border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)]/40'
                    }`}
                  >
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

          <div className="flex-1 space-y-1.5 overflow-y-auto max-h-[430px] pr-0.5">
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
                return (
                  <button
                    key={t.peer.id}
                    type="button"
                    onClick={() => void openThreadByUsername(t.peer.username)}
                    className={`w-full p-3 rounded-2xl border text-left transition-colors cursor-pointer flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                        : 'bg-[var(--panel)]/65 border-[var(--border)] hover:border-[var(--accent)]/40'
                    }`}
                  >
                    <AvatarBox
                      src={t.peer.avatarDataUrl}
                      name={t.peer.displayName || t.peer.username}
                      sizeClass="w-10 h-10"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-xs font-bold text-[var(--text)] truncate">
                            {t.peer.displayName}
                          </span>
                          <UserIdentityBadges user={t.peer} size={12} showCrown={false} />
                        </div>
                        {t.unreadCount > 0 ? (
                          <span className="px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] text-[10px] font-bold">
                            {t.unreadCount}
                          </span>
                        ) : t.isIncomingRequest ? (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[9px] font-bold uppercase">
                            Request
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                        @{t.peer.username}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                        {threadPreviews[t.peer.username] || 'Encrypted message'}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Conversation Workspace */}
        <section className="lg:col-span-8 rounded-3xl bg-[var(--surface)] border border-[var(--border)] flex flex-col overflow-hidden min-h-[540px]">
          {!activePeerInfo ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-[20%] bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent)] flex items-center justify-center">
                <MessageSquare size={24} />
              </div>
              <h2 className="text-lg font-bold text-[var(--text)]">Select or Start a Conversation</h2>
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
                      <span className="text-sm font-bold text-[var(--text)] truncate">
                        {activePeerInfo.displayName}
                      </span>
                      <UserIdentityBadges user={activePeerInfo} size={14} />
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                      <span className="font-mono">@{activePeerInfo.username}</span>
                      <span>&middot;</span>
                      {isFriendWithPeer ? (
                        <span className="text-emerald-300 font-semibold">Friends</span>
                      ) : pendingFriendDirection === 'outgoing' ? (
                        <span className="text-amber-300 font-semibold">Friend Request Sent</span>
                      ) : (
                        <span className="text-amber-300 font-semibold">Not Friends</span>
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer"
                  >
                    <UserPlus size={13} />
                    <span>Add Friend</span>
                  </button>
                ) : null}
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
                      className="px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleAcceptDmRequest(activePeerInfo.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer"
                    >
                      <Check size={13} />
                      <span>Accept Request</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[380px]">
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
                      <div className="text-[11px] text-amber-300">
                        Since you&apos;re not friends yet, your first message will arrive as a Message Request.
                      </div>
                    ) : null}
                  </div>
                ) : (
                  messages.map(({ record, payload }) => {
                    const isMine = record.senderId === user.id;
                    return (
                      <div
                        key={record.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 border ${
                            isMine
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)]/45 text-[var(--text)]'
                              : 'bg-[var(--panel)] border-[var(--border)] text-[var(--text)]'
                          }`}
                        >
                          {payload.text ? (
                            <p className="text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed">
                              {payload.text}
                            </p>
                          ) : null}

                          {Array.isArray(payload.attachments) &&
                            payload.attachments.map((att, idx) => (
                              <AttachmentCard
                                key={idx}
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
                            ))}

                          <div className="mt-1.5 flex items-center justify-end gap-2 text-[10px] text-[var(--text-secondary)]">
                            {record.requestStatus === 'pending' ? (
                              <span className="text-amber-300 font-semibold">Pending Request</span>
                            ) : null}
                            <span>
                              {new Date(record.createdAt).toLocaleTimeString(undefined, {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        </div>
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
                      className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text)]"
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
                        <span className="text-xs font-bold text-[var(--text)]">Attach a Color</span>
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
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer"
                        >
                          <Pipette size={12} />
                          <span>Pick Custom HEX</span>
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
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs cursor-pointer"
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
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs cursor-pointer"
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
                      <div className="text-xs font-bold text-[var(--text)]">Attach a Palette</div>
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
                          <div className="text-[11px] font-semibold text-[var(--text)]">
                            Active Palette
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
                            <div className="text-[11px] font-semibold text-[var(--text)] truncate">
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
                      <div className="text-xs font-bold text-[var(--text)]">Create Gradient</div>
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
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs cursor-pointer"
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
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs cursor-pointer"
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
                          className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer"
                        >
                          Attach Gradient
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {attachMenuTab === 'post' ? (
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-[var(--text)]">
                        Share a Community Post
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
                              <div className="text-[11px] text-[var(--text-secondary)]">
                                @{p.author?.username || 'user'}
                              </div>
                            </div>
                            <span className="text-[11px] font-semibold text-[var(--accent)] shrink-0">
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
                        type="text"
                        value={profileSearchQuery}
                        onChange={(e) => void handleProfileAttachSearch(e.target.value)}
                        placeholder="Search user profile by @username..."
                        className="w-full px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                      />
                      <div className="max-h-40 overflow-y-auto space-y-1.5">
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
                              <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                                @{u.username}
                              </div>
                            </div>
                            <span className="text-[11px] font-semibold text-[var(--accent)]">
                              Share Profile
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void openAttachTab('color')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <Palette size={12} />
                    <span>Color</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAttachTab('palette')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <Layers size={12} />
                    <span>Palette</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAttachTab('gradient')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <Sparkles size={12} />
                    <span>Gradient</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <ImageIcon size={12} />
                    <span>Image</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAttachTab('post')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <FileText size={12} />
                    <span>Post</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAttachTab('profile')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <UserIcon size={12} />
                    <span>Profile</span>
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      try {
                        const dataUrl = await resizeImageFileToDataUrl(file);
                        setStagedAttachments((prev) => [
                          ...prev,
                          { type: 'image', dataUrl, alt: file.name },
                        ]);
                      } catch (err: any) {
                        showToast(err?.message || 'Could not attach image.', 'error');
                      }
                    }}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    disabled={isFrozenAccount}
                    placeholder={
                      isFrozenAccount
                        ? 'Messaging disabled while account is frozen'
                        : `Message @${activePeerInfo.username} (E2EE encrypted)...`
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={
                      sending ||
                      isFrozenAccount ||
                      (!draftText.trim() && stagedAttachments.length === 0)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold hover:opacity-95 disabled:opacity-40 cursor-pointer shrink-0"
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
                      Message Request Sent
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
                    className="px-4 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    Wait
                  </button>
                  <button
                    type="button"
                    disabled={sendingFriendFromPopup}
                    onClick={() => void handleAddFriendFromWarning()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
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
