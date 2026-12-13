import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Bookmark,
  Coins,
  ImagePlus,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  PanelRight,
  Pipette,
  Sliders,
  SquarePen,
  X,
} from 'lucide-react';
import { AiMarkdown } from '../components/ai/AiMarkdown.tsx';
import { PrismMark } from '../components/ai/PrismMark.tsx';
import { usePrizm } from '../context/PrizmContext.tsx';
import { apiClient } from '../utils/apiClient.ts';
import {
  answerStudioAssistantMessage,
  scorePromptCreditCost,
  suggestHarmoniesForBase,
  synthesizeMoodPalette,
} from '../utils/prizmIntelligence.ts';
import type {
  AssistantReply,
  BaseSuggestionResult,
  MoodSynthesisResult,
} from '../utils/prizmIntelligence.ts';
import { hasProAccess, nextLimitStep } from '../utils/plans.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import { compressPostImageFileToDataUrl } from '../utils/avatarGenerator.ts';
import { extractPaletteKMeans } from '../utils/imageQuantizer.ts';
import { CrownBadge } from '../components/ui/CrownBadge.tsx';

const MOOD_CHIPS = [
  'Coastal Dusk Calm',
  'Warm Analog Retro',
  'Kinetic Neon Pulse',
  'Botanical Canopy',
  'Editorial Noir & Brass',
  'Terracotta Sunset',
];

/** Built-in (Prizm Core) replies only show generated code when the request was about code. */
const CODE_REPLY_MODES = new Set(['tokens', 'component', 'gradient', 'oklch-scale']);

const PRO_FORMAT_LABELS: Record<string, string> = {
  scss: 'SCSS Variables',
  tailwind: 'Tailwind v4 @theme',
  json: 'W3C DTCG JSON',
  bundle: 'Multi-Format Token Bundle',
};

interface GuestQuotaState {
  usageDate: string;
  creditsUsed: number;
  creditsRemaining: number;
  dailyLimit: number;
  freeMoodUsesRemaining: number;
  moodUses: number;
  unlimited: boolean;
}

interface ChatMessageItem {
  role: 'user' | 'assistant';
  text: string;
  swatches?: string[];
  cssSnippet?: string | null;
  proLockedFormat?: string | null;
  creditCost?: number | null;
  aiEngine?: 'gemini' | 'workers-ai' | 'prizm-core';
  imageDataUrl?: string | null;
  extractedImageColors?: string[];
  isQuotaNotice?: boolean;
  isErrorNotice?: boolean;
  needsSignIn?: boolean;
  /** Replies offered under this message (the greeting's page-based starters). */
  suggestions?: string[];
  mode?: string;
}

function extractDominantColorsFromDataUrl(dataUrl: string, count = 5): Promise<string[]> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
      resolve([]);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 120;
        const naturalW = Math.max(1, img.naturalWidth || img.width || 64);
        const naturalH = Math.max(1, img.naturalHeight || img.height || 64);
        const scale = Math.min(1, maxSide / Math.max(naturalW, naturalH));
        const w = Math.max(1, Math.round(naturalW * scale));
        const h = Math.max(1, Math.round(naturalH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve([]);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const entries = extractPaletteKMeans(imgData.data, w, h, count);
        resolve(entries.map((e) => e.hex));
      } catch {
        resolve([]);
      }
    };
    img.onerror = () => resolve([]);
    img.src = dataUrl;
  });
}

function createInitialGuestQuota(): GuestQuotaState {
  return {
    usageDate: new Date().toISOString().slice(0, 10),
    creditsUsed: 0,
    creditsRemaining: 300,
    dailyLimit: 300,
    freeMoodUsesRemaining: 3,
    moodUses: 0,
    unlimited: false,
  };
}

export interface PrizmAiPanelProps {
  /** 'panel' renders inside the floating chat (FloatingAiChat); 'page' is the old full page. */
  variant?: 'page' | 'panel';
  /** Opens the conversation with this message from Prizm AI and its suggested replies. */
  greeting?: { text: string; suggestions: string[] };
  expanded?: boolean;
  onToggleExpand?: () => void;
  onClose?: () => void;
  onBusyChange?: (busy: boolean) => void;
}

export function PrizmAiPage({ variant = 'page', greeting, expanded = false, onToggleExpand, onClose, onBusyChange }: PrizmAiPanelProps = {}) {
  const panel = variant === 'panel';
  const {
    currentPage,
    user,
    planTier,
    isAdmin,
    adminRole,
    entitlements,
    aiQuota,
    setAiQuota,
    canUseExport,
    openCheckoutModal,
    requireAuth,
    activeColor,
    activePalette,
    setActiveColor,
    setActivePalette,
    openColorPicker,
    saveColorToAccount,
    savePaletteToAccount,
    navigate,
    showToast,
  } = usePrizm();


  // Guest RAM-only quota (never persisted without account; prompts sign-in for cloud daily persistence)
  const [guestQuota, setGuestQuota] = useState<GuestQuotaState>(createInitialGuestQuota);
  const effectiveQuota = user ? aiQuota : guestQuota;

  // Over HTTP JSON, Infinity serializes as null — treat unlimited / null dailyLimit as '∞'
  const isUnlimitedCredits = Boolean(
    user &&
      (effectiveQuota?.unlimited ||
        entitlements?.unlimited ||
        (effectiveQuota && 'dailyLimit' in effectiveQuota && effectiveQuota.dailyLimit == null))
  );
  const isUnlimitedMoods = Boolean(
    user &&
      (isUnlimitedCredits ||
        entitlements?.unlimitedMoodUses ||
        (effectiveQuota &&
          'freeMoodUsesRemaining' in effectiveQuota &&
          effectiveQuota.freeMoodUsesRemaining == null))
  );

  const creditsRemainingNum = isUnlimitedCredits
    ? Infinity
    : Math.max(0, Number(effectiveQuota?.creditsRemaining ?? 300));
  const dailyLimitNum = isUnlimitedCredits
    ? Infinity
    : Number(effectiveQuota?.dailyLimit ?? entitlements?.dailyAiCredits ?? 300);
  const creditsRemainingDisplay = isUnlimitedCredits ? '∞' : creditsRemainingNum;
  const dailyLimitDisplay = isUnlimitedCredits ? '∞' : dailyLimitNum;
  const freeMoodRemaining = isUnlimitedMoods
    ? Infinity
    : Math.max(0, Number(effectiveQuota?.freeMoodUsesRemaining ?? 3));
  const dailyFreeMoodLimit = user ? Number(entitlements?.dailyFreeMoodUses ?? 3) : 3;
  const hasAdminUnlimited = Boolean(user && !user.isOwner && isAdmin);

  const allowProOutputs = Boolean(
    user && (entitlements?.allowProExports || canUseExport('tailwind'))
  );
  const isProOrOwner = Boolean(user) && hasProAccess(entitlements);
  const aiStep = nextLimitStep(entitlements);
  const creditsPitch = aiStep
    ? `${aiStep.name === 'Full' ? 'Prizm Full' : 'Any paid plan'} gives ${aiStep.aiCredits.toLocaleString()} AI credits a day${aiStep.name === 'Full' ? ' and unlimited mood generations' : ''}.`
    : 'Daily AI credits reset at 00:00 UTC.';

  // Hero: Multi-turn Studio Assistant Chat
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  useEffect(() => {
    onBusyChange?.(chatBusy);
  }, [chatBusy, onBusyChange]);
  const [chatQuotaError, setChatQuotaError] = useState('');
  const [attachedImageDataUrl, setAttachedImageDataUrl] = useState<string | null>(null);
  const [extractedImageColors, setExtractedImageColors] = useState<string[]>([]);
  const [attachingImage, setAttachingImage] = useState(false);
  const chatImageInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // The full page starts empty; the floating chat opens on its greeting (utils/aiGreeting.ts).
  const [messages, setMessages] = useState<ChatMessageItem[]>(() =>
    greeting ? [{ role: 'assistant', text: greeting.text, suggestions: greeting.suggestions }] : []
  );
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  // Harmonies and mood palettes live in a side panel the user opens from the header.
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsTab, setToolsTab] = useState<'harmonies' | 'moods'>('harmonies');

  // Secondary Module 1: Base-Color Suggestions (Free · 0 credits)
  const [baseResult, setBaseResult] = useState<BaseSuggestionResult>(() =>
    suggestHarmoniesForBase(activeColor)
  );
  const [baseLoading, setBaseLoading] = useState(false);

  // Secondary Module 2: Mood & Theme Synthesizer
  const [moodPrompt, setMoodPrompt] = useState('Coastal Dusk Calm');
  const [moodResult, setMoodResult] = useState<MoodSynthesisResult>(() =>
    synthesizeMoodPalette('Coastal Dusk Calm')
  );
  const [moodBusy, setMoodBusy] = useState(false);
  const [moodQuotaError, setMoodQuotaError] = useState('');

  useEffect(() => {
    setBaseResult(suggestHarmoniesForBase(activeColor));
  }, [activeColor]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages.length, chatBusy]);

  const handleChatImageUpload = async (file: File | null | undefined) => {
    if (!file) return;
    setAttachingImage(true);
    try {
      const dataUrl = await compressPostImageFileToDataUrl(file, 960);
      const dominantHexes = await extractDominantColorsFromDataUrl(dataUrl, 5);
      setAttachedImageDataUrl(dataUrl);
      setExtractedImageColors(dominantHexes);
      showToast(
        dominantHexes.length > 0
          ? `Attached image & extracted ${dominantHexes.length} dominant swatches`
          : 'Attached image to Studio Assistant'
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not process image attachment.', 'error');
    } finally {
      setAttachingImage(false);
      if (chatImageInputRef.current) {
        chatImageInputRef.current.value = '';
      }
    }
  };

  const livePromptCost = useMemo(() => scorePromptCreditCost(chatInput), [chatInput]);

  const runBaseSuggest = async (hex = activeColor) => {
    setBaseLoading(true);
    try {
      const res = await apiClient.aiColors({ mode: 'base', baseHex: hex });
      if (user && res.data?.aiQuota) {
        setAiQuota(res.data.aiQuota);
      }
      if (res.ok && Array.isArray(res.data?.suggestions)) {
        setBaseResult(res.data);
        return;
      }
    } catch {
      // Use the local deterministic engine when the AI request is unavailable.
    } finally {
      setBaseLoading(false);
    }
    setBaseResult(suggestHarmoniesForBase(hex));
  };

  const runMoodSynth = async (promptText = moodPrompt) => {
    const clean = String(promptText || '').trim() || 'Coastal Dusk Calm';
    setMoodPrompt(clean);
    setMoodQuotaError('');

    if (!user) {
      // Enforce guest RAM mood / credit preview quota cleanly
      if (guestQuota.freeMoodUsesRemaining <= 0 && guestQuota.creditsRemaining < 40) {
        const msg =
          'Guest preview mood & credit quota reached (300 credits). Sign in for cloud daily persistence or upgrade to Pro for unlimited moods.';
        setMoodQuotaError(msg);
        showToast(msg, 'warning');
        return;
      }

      setMoodBusy(true);
      try {
        let result: MoodSynthesisResult | null = null;
        try {
          const res = await apiClient.aiColors({ mode: 'mood', prompt: clean });
          if (res.ok && Array.isArray(res.data?.colors)) {
            result = res.data;
          }
        } catch {
          // Offline fallback below
        }
        if (!result) {
          result = synthesizeMoodPalette(clean);
        }
        setMoodResult(result);
        setGuestQuota((prev) => {
          if (prev.freeMoodUsesRemaining > 0) {
            return {
              ...prev,
              freeMoodUsesRemaining: prev.freeMoodUsesRemaining - 1,
              moodUses: prev.moodUses + 1,
            };
          }
          return {
            ...prev,
            creditsUsed: prev.creditsUsed + 40,
            creditsRemaining: Math.max(0, prev.creditsRemaining - 40),
            moodUses: prev.moodUses + 1,
          };
        });
      } finally {
        setMoodBusy(false);
      }
      return;
    }

    setMoodBusy(true);
    try {
      const res = await apiClient.aiColors({ mode: 'mood', prompt: clean });
      if (res.data?.aiQuota) {
        setAiQuota(res.data.aiQuota);
      }
      if (!res.ok) {
        if (res.status === 402 || res.code === 'AI_QUOTA_EXCEEDED' || res.data?.code === 'AI_QUOTA_EXCEEDED') {
          const errMsg =
            res.data?.error ||
            'Daily mood and AI credit quota reached. Prizm Full includes unlimited mood generations.';
          setMoodQuotaError(errMsg);
          showToast(errMsg, 'warning');
          openCheckoutModal('Daily mood quota reached. Prizm Full includes unlimited mood generations.', { initialTier: 'all_monthly' });
          return;
        }
        if (res.status !== 0) {
          showToast(res.data?.error || 'Could not synthesize mood palette.', 'error');
          return;
        }
      } else if (Array.isArray(res.data?.colors)) {
        setMoodResult(res.data);
        return;
      }
    } catch {
      // Offline fallback below
    } finally {
      setMoodBusy(false);
    }

    setMoodResult(synthesizeMoodPalette(clean));
  };

  const sendAssistantMessage = async (textOverride?: string) => {
    const rawContent = String(textOverride ?? chatInput).trim();
    const currentImageDataUrl = textOverride ? null : attachedImageDataUrl;
    const currentExtractedColors = textOverride ? [] : extractedImageColors;
    const content =
      rawContent ||
      (currentImageDataUrl
        ? 'Analyze this image, extract its palette, and critique its color harmony and contrast'
        : '');
    if (!content || chatBusy) return;

    const estimatedCost = scorePromptCreditCost(content);
    setChatQuotaError('');

    if (!user) {
      if (guestQuota.creditsRemaining < estimatedCost) {
        const msg = `Guest preview quota exhausted (${guestQuota.creditsRemaining} credits left, ${estimatedCost} needed). Sign in or upgrade to Pro.`;
        setChatQuotaError(msg);
        showToast(msg, 'warning');
        return;
      }

      if (!textOverride) {
        if (composerRef.current) composerRef.current.style.height = 'auto';
        setChatInput('');
        setAttachedImageDataUrl(null);
        setExtractedImageColors([]);
      }
      const nextHistory: ChatMessageItem[] = [
        ...messages,
        {
          role: 'user',
          text: content,
          ...(currentImageDataUrl ? { imageDataUrl: currentImageDataUrl } : {}),
          ...(currentExtractedColors.length > 0 ? { extractedImageColors: currentExtractedColors } : {}),
        },
      ];
      setMessages(nextHistory);
      setChatBusy(true);
      const minTypingBeat = new Promise<void>((resolve) => setTimeout(resolve, 380));

      try {
        let replyObj: any = null;
        try {
          const res = await apiClient.aiChat({
            message: content,
            currentPage,
            activeColor,
            activePalette,
            imageDataUrl: currentImageDataUrl,
            extractedImageColors: currentExtractedColors,
            history: nextHistory.map((m) => ({ role: m.role, text: m.text, swatches: m.swatches })),
          });
          if (res.ok && res.data?.reply) {
            replyObj = res.data;
          }
        } catch {
          // Offline deterministic fallback
        }

        await minTypingBeat;

        if (!replyObj) {
          replyObj = answerStudioAssistantMessage({
            message: content,
            activeColor,
            activePalette,
            extractedImageColors: currentExtractedColors,
            history: nextHistory,
            allowProOutputs: false,
          });
        }

        const actualCost = Number(replyObj.creditCost ?? estimatedCost);
        setGuestQuota((prev) => ({
          ...prev,
          creditsUsed: prev.creditsUsed + actualCost,
          creditsRemaining: Math.max(0, prev.creditsRemaining - actualCost),
        }));

        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: replyObj.reply,
            swatches: replyObj.swatches || [],
            cssSnippet: replyObj.cssSnippet || null,
            proLockedFormat: replyObj.proLockedFormat || null,
            creditCost: actualCost,
            aiEngine: replyObj.aiEngine || 'prizm-core',
            mode: replyObj.mode,
          },
        ]);
      } finally {
        setChatBusy(false);
      }
      return;
    }

    if (!textOverride) {
      if (composerRef.current) composerRef.current.style.height = 'auto';
      setChatInput('');
      setAttachedImageDataUrl(null);
      setExtractedImageColors([]);
    }
    const nextHistory: ChatMessageItem[] = [
      ...messages,
      {
        role: 'user',
        text: content,
        ...(currentImageDataUrl ? { imageDataUrl: currentImageDataUrl } : {}),
        ...(currentExtractedColors.length > 0 ? { extractedImageColors: currentExtractedColors } : {}),
      },
    ];
    setMessages(nextHistory);
    setChatBusy(true);
    const minTypingBeat = new Promise<void>((resolve) => setTimeout(resolve, 380));

    try {
      let replyObj: any = null;
      const [res] = await Promise.all([
        apiClient.aiChat({
          message: content,
          currentPage,
          activeColor,
          activePalette,
          imageDataUrl: currentImageDataUrl,
          extractedImageColors: currentExtractedColors,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text, swatches: m.swatches })),
        }),
        minTypingBeat,
      ]);

      if (res.data?.aiQuota) {
        setAiQuota(res.data.aiQuota);
      }

      if (!res.ok) {
        if (res.status === 402 || res.code === 'AI_QUOTA_EXCEEDED' || res.data?.code === 'AI_QUOTA_EXCEEDED') {
          const errMsg =
            res.data?.error ||
            'Daily AI credits used up. Credits reset at 00:00 UTC.';
          setChatQuotaError(errMsg);
          showToast(errMsg, 'warning');
          openCheckoutModal(creditsPitch, aiStep ? { initialTier: aiStep.tier } : undefined);
          setMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              text: errMsg,
              swatches: [],
              cssSnippet: null,
              proLockedFormat: null,
              isQuotaNotice: true,
            },
          ]);
          return;
        }
        if (res.status !== 0) {
          const errMsg =
            res.status === 401
              ? 'Your session has expired. Please sign in again to continue using Studio Assistant.'
              : res.data?.error || 'Studio Assistant encountered an error. Please try again.';
          showToast(errMsg, 'error');
          setMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              text: errMsg,
              swatches: [],
              cssSnippet: null,
              proLockedFormat: null,
              creditCost: null,
              isErrorNotice: true,
              needsSignIn: res.status === 401,
            },
          ]);
          return;
        }
      } else if (res.data?.reply) {
        replyObj = res.data;
      }

      if (!replyObj) {
        replyObj = answerStudioAssistantMessage({
          message: content,
          activeColor,
          activePalette,
          extractedImageColors: currentExtractedColors,
          history: nextHistory,
          allowProOutputs,
          planTier,
          isAdmin: hasAdminUnlimited,
          adminRole,
        });
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: replyObj.reply,
          swatches: replyObj.swatches || [],
          cssSnippet: replyObj.cssSnippet || null,
          proLockedFormat: replyObj.proLockedFormat || null,
          creditCost: replyObj.creditCost ?? estimatedCost,
          aiEngine: replyObj.aiEngine || 'prizm-core',
          mode: replyObj.mode,
        },
      ]);
    } catch {
      const fallback = answerStudioAssistantMessage({
        message: content,
        activeColor,
        activePalette,
        extractedImageColors: currentExtractedColors,
        history: nextHistory,
        allowProOutputs,
        planTier,
        isAdmin: hasAdminUnlimited,
        adminRole,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: fallback.reply,
          swatches: fallback.swatches || [],
          cssSnippet: fallback.cssSnippet || null,
          proLockedFormat: fallback.proLockedFormat || null,
          creditCost: fallback.creditCost ?? estimatedCost,
          aiEngine: 'prizm-core',
        },
      ]);
    } finally {
      setChatBusy(false);
    }
  };

  const resetChatThread = () => {
    setChatQuotaError('');
    setAttachedImageDataUrl(null);
    setExtractedImageColors([]);
    setMessages([]);
    setChatInput('');
    if (composerRef.current) composerRef.current.style.height = 'auto';
    composerRef.current?.focus();
  };

  const latestAssistantIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant' && !messages[i].isQuotaNotice && !messages[i].isErrorNotice) return i;
    }
    return -1;
  })();
  const followUps =
    latestAssistantIdx >= 0 && latestAssistantIdx === messages.length - 1 && !chatBusy
      ? buildFollowUpSuggestions(messages[latestAssistantIdx])
      : [];

  const copyHex = async (hex: string) => {
    await copyTextToClipboard(hex);
    showToast(`Copied ${hex}`);
  };

  const creditsLabel = isUnlimitedCredits
    ? 'Unlimited credits'
    : `${creditsRemainingDisplay} / ${dailyLimitDisplay} credits today`;

  return (
    <div className={panel ? 'h-full flex flex-col' : 'prizm-page-enter pb-6'}>
      <div className={panel ? `flex-1 min-h-0 flex ${expanded ? 'flex-row' : 'flex-col'}` : 'flex flex-col xl:flex-row gap-5 items-stretch'}>
        {/* ---------- Conversation ---------- */}
        <section
          aria-label="Prizm AI conversation"
          className={
            panel
              ? `flex-1 min-w-0 min-h-0 flex-col bg-[var(--surface)] overflow-hidden ${toolsOpen && !expanded ? 'hidden' : 'flex'}`
              : 'flex-1 min-w-0 flex flex-col rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden h-[calc(100dvh-11rem)] min-h-[34rem]'
          }
        >
          {/* Slim header */}
          <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[var(--border)] prizm-ui-noselect">
            <div className="flex items-center gap-2.5 min-w-0">
              <PrismMark busy={chatBusy} size={30} />
              <div className="min-w-0">
                {panel ? (
                  <h2 id="prizm-ai-panel-title" className="text-base font-bold text-[var(--text)] leading-tight">Prizm AI</h2>
                ) : (
                  <h1 className="text-base font-bold text-[var(--text)] leading-tight">Prizm AI</h1>
                )}
                <p className={`text-xs text-[var(--text-secondary)] truncate ${panel && !expanded ? 'hidden' : ''}`}>Help with color, design and frontend code. It uses your active color, <span className="font-mono">{activeColor}</span>, when that helps.</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className={`${panel && !expanded ? 'hidden' : 'hidden sm:inline-flex'} items-center gap-1.5 px-2.5 py-1 bg-[var(--background)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)]`}
                title={user ? 'Credits reset daily at 00:00 UTC' : 'Guest preview credits (sign in to keep them)'}
              >
                <Coins size={12} className="text-[var(--accent)]" /> {creditsLabel}
              </span>
              {!isProOrOwner && !isUnlimitedCredits ? (
                <button
                  type="button"
                  onClick={() =>
                    openCheckoutModal(creditsPitch, aiStep ? { initialTier: aiStep.tier } : undefined)
                  }
                  className={`${panel && !expanded ? 'hidden' : 'hidden md:inline-flex'} items-center gap-1 px-2.5 py-1 border border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10`}
                >
                  <CrownBadge label="paid plans" showLabel={false} size={10} /> More credits
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setToolsOpen((v) => !v)}
                aria-pressed={toolsOpen}
                title="Harmony and mood tools"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10 ${
                  toolsOpen
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--panel)] text-[var(--text)] hover:border-[var(--accent)]'
                }`}>
                <PanelRight size={14} /> <span className={panel && !expanded ? 'sr-only' : ''}>Tools</span>
              </button>
              {messages.length > 0 ? (
                <button
                  type="button"
                  onClick={resetChatThread}
                  title="Start a new conversation"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
                >
                  <SquarePen size={14} /> <span className={panel && !expanded ? 'sr-only' : ''}>New chat</span>
                </button>
              ) : null}
              {panel ? (
                <>
                  <button
                    type="button"
                    onClick={onToggleExpand}
                    aria-label={expanded ? 'Make the chat smaller' : 'Make the chat bigger'}
                    title={expanded ? 'Smaller' : 'Bigger'}
                    className="hidden sm:inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-[var(--text)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10"
                  >
                    {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close Prizm AI"
                    className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-[var(--text)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-w-10 min-h-10"
                  >
                    <X size={15} />
                  </button>
                </>
              ) : null}
            </div>
          </header>

          {/* Messages */}
          <div
            ref={chatScrollRef}
            role="log"
            aria-live="polite"
            aria-label="Prizm AI messages"
            className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6"
          >
            {messages.length === 0 && !chatBusy ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 prizm-ui-noselect">
                <PrismMark size={56} className="mb-4" />
                <p className="text-xl font-bold text-[var(--text)]">What are you working on?</p>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-md">
                  Ask about colors, palettes, contrast, CSS, or design. You can also attach a screenshot.
                </p>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-6">
                {messages.map((m, idx) =>
                  m.role === 'user' ? (
                    <div key={idx} className="flex justify-end">
                      <div className="max-w-[85%] space-y-2">
                        {m.imageDataUrl ? (
                          <img
                            src={m.imageDataUrl}
                            alt="Attached reference"
                            className="max-h-48 w-auto rounded-2xl border border-[var(--border)] ml-auto object-contain"
                          />
                        ) : null}
                        <div className="rounded-2xl rounded-br-md px-4 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap select-text bg-[var(--accent)] text-[var(--accent-contrast)]">
                          {m.text}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div key={idx} className="flex gap-3">
                      <PrismMark size={28} className="mt-0.5 prizm-ui-noselect" />
                      <div className="flex-1 min-w-0 space-y-3">
                        {m.isQuotaNotice || m.isErrorNotice ? (
                          <div
                            className={`p-3.5 rounded-2xl border text-sm ${
                              m.isQuotaNotice
                                ? 'border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)]'
                                : 'border-[var(--danger)]/40 bg-[var(--danger)]/10'
                            }`}
                          >
                            <div className="flex items-start gap-2 text-[var(--text)]">
                              <AlertCircle size={16} className="shrink-0 mt-0.5" />
                              <span>{m.text}</span>
                            </div>
                            <div className="flex flex-wrap gap-2 mt-3 prizm-ui-noselect">
                              {m.isQuotaNotice ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openCheckoutModal(creditsPitch, aiStep ? { initialTier: aiStep.tier } : undefined)
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--crown-gold)]/50 text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                                >
                                  <CrownBadge label="paid plans" showLabel={false} size={11} /> See plans
                                </button>
                              ) : null}
                              {m.needsSignIn || (m.isQuotaNotice && !user) ? (
                                <button
                                  type="button"
                                  onClick={() => requireAuth('Sign in to keep chatting with Prizm AI.')}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                                >
                                  <Lock size={12} /> Sign in
                                </button>
                              ) : null}
                            </div>
                          </div>
                        ) : (
                          <AiMarkdown text={m.text} onColorClick={copyHex} />
                        )}

                        {m.proLockedFormat ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl border border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)] prizm-ui-noselect">
                            <span className="text-xs text-[var(--text)]">
                              <strong>{PRO_FORMAT_LABELS[m.proLockedFormat] || 'This export format'}</strong> needs{' '}
                              Prizm Developer or Prizm Full. Plain CSS variables are always free.
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                openCheckoutModal('SCSS, Tailwind and W3C JSON token exports come with Prizm Developer.', {
                                  initialTier: 'developer_monthly',
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--crown-gold)]/60 text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                            >
                              <CrownBadge label="Developer" size={11} /> Unlock
                            </button>
                          </div>
                        ) : null}

                        {m.cssSnippet && CODE_REPLY_MODES.has(m.mode || '') ? (
                          <AiMarkdown text={'```css\n' + m.cssSnippet + '\n```'} />
                        ) : null}

                        {Array.isArray(m.swatches) && m.swatches.length > 0 ? (
                          <div className="space-y-2 prizm-ui-noselect">
                            <div role="group" aria-label="Colors in this answer" className="flex flex-wrap gap-1.5">
                              {m.swatches.map((hex, sIdx) => (
                                <div
                                  key={`${hex}_${sIdx}`}
                                  className="group inline-flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-xl bg-[var(--background)] border border-[var(--border)]"
                                >
                                  <button
                                    type="button"
                                    onClick={() => copyHex(hex)}
                                    title={`Copy ${hex}`}
                                    aria-label={`Copy ${hex}`}
                                    className="w-6 h-6 rounded-lg border border-white/15 cursor-pointer"
                                    style={{ backgroundColor: hex }}
                                  />
                                  <code className="font-mono text-xs text-[var(--text)] select-text">{hex}</code>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveColor(hex);
                                      showToast(`Active color set to ${hex}`);
                                    }}
                                    title={`Use ${hex} as the active color`}
                                    aria-label={`Use ${hex} as the active color`}
                                    className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                                  >
                                    <Pipette size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => saveColorToAccount(hex, hex)}
                                    title={`Save ${hex}`}
                                    aria-label={`Save ${hex}`}
                                    className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                                  >
                                    <Bookmark size={12} />
                                  </button>
                                </div>
                              ))}
                            </div>
                            {m.swatches.length >= 2 ? (
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActivePalette((m.swatches || []).slice(0, 5));
                                    navigate('palette-maker');
                                  }}
                                  className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline cursor-pointer"
                                >
                                  <Sliders size={12} /> Open in Palette Maker
                                </button>
                                <button
                                  type="button"
                                  onClick={() => savePaletteToAccount((m.swatches || []).slice(0, 5), 'Prizm AI palette')}
                                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                                >
                                  <Bookmark size={12} /> Save palette
                                </button>
                              </div>
                            ) : null}
                          </div>
                        ) : null}

                        {/* Follow-up suggestions: only after an answer, and only for the latest one */}
                        {idx === latestAssistantIdx && followUps.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-1 prizm-ui-noselect">
                            {followUps.map((f) => (
                              <button
                                key={f}
                                type="button"
                                onClick={() => sendAssistantMessage(f)}
                                className="px-3 py-1.5 border border-[var(--border)] bg-[var(--background)] hover:border-[var(--accent)] hover:text-[var(--text)] text-xs text-[var(--text-secondary)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] min-h-10"
                              >
                                {f}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )
                )}

                {chatBusy ? (
                  <div role="status" aria-label="Prizm AI is thinking" className="flex gap-3 items-center prizm-ui-noselect">
                    <PrismMark busy size={28} />
                    <span className="text-xs text-[var(--text-secondary)]">Thinking…</span>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendAssistantMessage();
            }}
            className="shrink-0 border-t border-[var(--border)] px-4 sm:px-6 py-3"
          >
            <div className="max-w-3xl mx-auto space-y-2">
              {chatQuotaError ? (
                <div className="flex items-start gap-2 text-xs text-[var(--text)] p-2.5 rounded-xl border border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)]">
                  <AlertCircle size={14} className="shrink-0 mt-0.5 text-[var(--crown-gold)]" />
                  <span>{chatQuotaError}</span>
                </div>
              ) : null}
              {attachedImageDataUrl ? (
                <div className="inline-flex items-center gap-2.5 p-1.5 pr-2 rounded-xl bg-[var(--panel)] prizm-ui-noselect">
                  <img src={attachedImageDataUrl} alt="Attached" className="w-10 h-10 rounded-lg object-cover" />
                  <div className="flex gap-1">
                    {extractedImageColors.slice(0, 5).map((hex, cIdx) => (
                      <span
                        key={`${hex}_${cIdx}`}
                        title={hex}
                        className="w-4 h-4 rounded border border-white/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachedImageDataUrl(null);
                      setExtractedImageColors([]);
                    }}
                    aria-label="Remove attached image"
                    className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : null}
              <div className="flex items-end gap-2 rounded-2xl bg-[var(--panel)] focus-within:border-[var(--accent)] p-1.5 pl-2">
                <input
                  ref={chatImageInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleChatImageUpload(e.target.files?.[0])}
                />
                <button
                  type="button"
                  disabled={chatBusy || attachingImage}
                  onClick={() => chatImageInputRef.current?.click()}
                  title="Attach a screenshot or image"
                  aria-label="Attach an image"
                  className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--panel)] cursor-pointer disabled:opacity-50 shrink-0 min-w-10 min-h-10 inline-flex items-center justify-center"
                >
                  <ImagePlus size={18} />
                </button>
                <textarea
                  ref={composerRef}
                  value={chatInput}
                  rows={1}
                  onChange={(e) => {
                    setChatInput(e.target.value);
                    const el = e.currentTarget;
                    el.style.height = 'auto';
                    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      sendAssistantMessage();
                    }
                  }}
                  aria-label="Message Prizm AI"
                  placeholder="Message Prizm AI…"
                  className="flex-1 min-w-0 resize-none bg-transparent py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none max-h-[180px] select-text"
                />
                <button
                  type="submit"
                  disabled={chatBusy || (!chatInput.trim() && !attachedImageDataUrl)}
                  aria-label="Send message"
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                >
                  <ArrowUp size={17} />
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)] prizm-ui-noselect">
                <span>Enter to send, Shift + Enter for a new line</span>
                <span className="font-mono">
                  {isUnlimitedCredits ? 'Unlimited' : chatInput.trim() ? `~${livePromptCost} credits` : ''}
                </span>
              </div>
            </div>
          </form>
        </section>

        {/* ---------- Tools panel (harmonies + moods), opened from the header ---------- */}
        {toolsOpen ? (
          <aside
            aria-label="Prizm AI tools"
            className={
              panel
                ? `${expanded ? 'w-[22rem] border-l border-[var(--border)]' : 'flex-1'} min-h-0 shrink-0 bg-[var(--surface)] flex flex-col overflow-hidden`
                : 'xl:w-[22rem] shrink-0 rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex flex-col overflow-hidden xl:h-[calc(100dvh-11rem)] xl:min-h-[34rem]'
            }
          >
            <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border)] prizm-ui-noselect">
              <div role="tablist" aria-label="Tools" className="flex gap-1">
                {(['harmonies', 'moods'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={toolsTab === t}
                    onClick={() => setToolsTab(t)}
                    className={`px-3 py-1.5 text-xs font-medium cursor-pointer min-h-10 ${
                      toolsTab === t
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)]'
                    }`}>
                    {t === 'harmonies' ? 'Harmonies' : 'Mood palettes'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setToolsOpen(false)}
                aria-label="Close tools"
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--panel)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
              {toolsTab === 'harmonies' ? (
                <>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Harmony palettes built from a base color. Free, no credits.
                  </p>
                  <div className="flex gap-2 prizm-ui-noselect">
                    <button
                      type="button"
                      onClick={() =>
                        openColorPicker(activeColor, (chosen) => {
                          setActiveColor(chosen);
                          runBaseSuggest(chosen);
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text)] cursor-pointer min-h-10"
                    >
                      <span className="w-3.5 h-3.5 rounded" style={{ backgroundColor: activeColor }} /> {activeColor}
                    </button>
                    <button
                      type="button"
                      disabled={baseLoading}
                      onClick={() => runBaseSuggest(activeColor)}
                      className="flex-1 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
                      style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                    >
                      {baseLoading ? 'Building…' : 'Build harmonies'}
                    </button>
                  </div>
                  {baseResult.suggestions.map((sug) => (
                    <div key={sug.title} className="p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                      <div className="flex items-center justify-between gap-2 prizm-ui-noselect">
                        <span className="text-xs font-bold text-[var(--text)]">{sug.title}</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setActivePalette(sug.colors);
                              navigate('palette-maker');
                            }}
                            className="px-2 py-0.5 rounded-lg bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                          >
                            Use
                          </button>
                          <button
                            type="button"
                            onClick={() => savePaletteToAccount(sug.colors, sug.title)}
                            className="px-2 py-0.5 rounded-lg bg-[var(--accent-soft)] text-xs font-medium text-[var(--accent)] cursor-pointer min-h-10"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                      <div className="flex h-7 rounded-lg overflow-hidden border border-[var(--border)]">
                        {sug.colors.map((c, i) => (
                          <button
                            key={`${c}_${i}`}
                            type="button"
                            title={`Copy ${c}`}
                            aria-label={`Copy ${c}`}
                            onClick={() => copyHex(c)}
                            className="flex-1 cursor-pointer"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed select-text">{sug.rationale}</p>
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Describe a mood and get a balanced UI palette.{' '}
                    {isUnlimitedMoods
                      ? 'Unlimited.'
                      : `${freeMoodRemaining} of ${dailyFreeMoodLimit} free runs left today, then 40 credits each.`}
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      runMoodSynth(moodPrompt);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={moodPrompt}
                      onChange={(e) => setMoodPrompt(e.target.value)}
                      aria-label="Describe a mood"
                      placeholder="e.g. calm Nordic cabin"
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
                    />
                    <button
                      type="submit"
                      disabled={moodBusy}
                      className="px-3 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 prizm-ui-noselect min-h-10"
                      style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
                    >
                      {moodBusy ? '…' : 'Create'}
                    </button>
                  </form>
                  {moodQuotaError ? (
                    <div className="p-2.5 rounded-xl border border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)] text-xs text-[var(--text)]">
                      {moodQuotaError}
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-1.5 prizm-ui-noselect">
                    {MOOD_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        disabled={moodBusy}
                        onClick={() => runMoodSynth(chip)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer disabled:opacity-50 min-h-10"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                  <div className="p-3 rounded-2xl bg-[var(--panel)] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--text)] truncate select-text">{moodResult.themeName}</span>
                      <div className="flex gap-1 shrink-0 prizm-ui-noselect">
                        <button
                          type="button"
                          onClick={() => {
                            setActivePalette(moodResult.colors);
                            navigate('design-preview');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer min-h-10"
                        >
                          <Layers size={11} /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => savePaletteToAccount(moodResult.colors, moodResult.themeName)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--accent-soft)] text-xs font-medium text-[var(--accent)] cursor-pointer min-h-10"
                        >
                          <Bookmark size={11} /> Save
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {moodResult.colors.map((hex, i) => (
                        <button
                          key={`${hex}_${i}`}
                          type="button"
                          onClick={() => copyHex(hex)}
                          title={`${moodResult.roles?.[i] || 'Color'}: copy ${hex}`}
                          aria-label={`Copy ${hex}`}
                          className="rounded-lg overflow-hidden border border-[var(--border)] cursor-pointer text-left"
                        >
                          <span className="block h-9" style={{ backgroundColor: hex }} />
                          <span className="block px-1 py-0.5 font-mono text-xs text-[var(--text)] truncate">{hex}</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed select-text">{moodResult.rationale}</p>
                  </div>
                </>
              )}
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

/**
 * 2–3 follow-up suggestions that relate to the answer just given (shown only after the user has
 * asked something, under the latest answer).
 */
function buildFollowUpSuggestions(m: ChatMessageItem): string[] {
  if (m.suggestions?.length) return m.suggestions;
  const swatches = Array.isArray(m.swatches) ? m.swatches : [];
  const hasCode = /```/.test(m.text || '') || (Boolean(m.cssSnippet) && CODE_REPLY_MODES.has(m.mode || ''));
  if (swatches.length >= 2) {
    return ['Check the contrast between these colors', 'Give me these as CSS variables', 'Make this palette more accessible'];
  }
  if (swatches.length === 1) {
    const hex = swatches[0];
    return [`What colors pair well with ${hex}?`, `Is ${hex} readable on white and on black?`, `Show me a lighter and darker ${hex}`];
  }
  if (hasCode) {
    return ['Explain this code briefly', 'Add a dark mode version'];
  }
  if ((m.text || '').length > 600) {
    return ['Summarize that in two sentences', 'Give me an example'];
  }
  return [];
}
