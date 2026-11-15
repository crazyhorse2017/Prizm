import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Bot,
  Check,
  Coins,
  Compass,
  Copy,
  ExternalLink,
  ImagePlus,
  Layers,
  Lock,
  Pipette,
  RotateCcw,
  Send,
  Sliders,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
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
import { hasProAccess, resolveIdentityBadges } from '../utils/plans.ts';
import { copyTextToClipboard } from '../utils/exportHelpers.ts';
import { compressPostImageFileToDataUrl } from '../utils/avatarGenerator.ts';
import { extractPaletteKMeans } from '../utils/imageQuantizer.ts';
import { CrownBadge } from '../components/ui/CrownBadge.tsx';
import { UserIdentityBadges } from '../components/ui/UserIdentityBadges.tsx';

const MOOD_CHIPS = [
  'Coastal Dusk Calm',
  'Warm Analog Retro',
  'Kinetic Neon Pulse',
  'Botanical Canopy',
  'Editorial Noir & Brass',
  'Terracotta Sunset',
];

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

export function PrizmAiPage() {
  const {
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
  const identityBadgeState = resolveIdentityBadges(user);

  // Hero: Multi-turn Studio Assistant Chat
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatQuotaError, setChatQuotaError] = useState('');
  const [copiedMsgIdx, setCopiedMsgIdx] = useState<number | null>(null);
  const [copiedSwatchKey, setCopiedSwatchKey] = useState<string | null>(null);
  const [attachedImageDataUrl, setAttachedImageDataUrl] = useState<string | null>(null);
  const [extractedImageColors, setExtractedImageColors] = useState<string[]>([]);
  const [attachingImage, setAttachingImage] = useState(false);
  const chatImageInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatMessageItem[]>(() => [
    {
      role: 'assistant',
      text: `Studio Assistant ready — synced with active color ${activeColor}. Ask for OKLCH 11-step ramps, perceptual Delta-E, CVD collision repair, nearest catalog pigments, WCAG + APCA Lc remediation, Palette Doctor critique, or UI component snippets.`,
      swatches: activePalette,
      cssSnippet: null,
      proLockedFormat: null,
      creditCost: null,
      aiEngine: 'prizm-core',
    },
  ]);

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

  useEffect(() => {
    if (copiedMsgIdx === null) return undefined;
    const timer = setTimeout(() => setCopiedMsgIdx(null), 1500);
    return () => clearTimeout(timer);
  }, [copiedMsgIdx]);

  useEffect(() => {
    if (copiedSwatchKey === null) return undefined;
    const timer = setTimeout(() => setCopiedSwatchKey(null), 1500);
    return () => clearTimeout(timer);
  }, [copiedSwatchKey]);

  const engineeringQuickPrompts = useMemo(
    () => [
      {
        id: 'oklch-ramp',
        label: 'OKLCH 11-step ramp',
        prompt: `Build an OKLCH 11-step ramp for ${activeColor}`,
        proTag: false,
      },
      {
        id: 'delta-e',
        label: 'Delta-E',
        prompt: `Compute Delta-E between ${activeColor} and #65BFA5`,
        proTag: false,
      },
      {
        id: 'cvd-audit',
        label: 'CVD Audit & Repair',
        prompt: 'Audit CVD safety and repair collisions in my palette',
        proTag: false,
      },
      {
        id: 'nearest-pigment',
        label: 'Nearest Pigment',
        prompt: `Find the nearest catalog pigment to ${activeColor}`,
        proTag: false,
      },
      {
        id: 'contrast-fix',
        label: 'Contrast Matrix Fix',
        prompt: `Audit WCAG contrast and remediate ${activeColor} on #0B0F19`,
        proTag: false,
      },
      {
        id: 'free-css',
        label: 'Light+Dark CSS',
        badge: 'Free',
        prompt: 'Generate Light and Dark CSS custom properties',
        proTag: false,
      },
      {
        id: 'tailwind-theme',
        label: 'Tailwind v4 @theme',
        prompt: 'Export Tailwind v4 @theme tokens for my palette',
        proTag: !canUseExport('tailwind'),
      },
      {
        id: 'palette-doctor',
        label: 'Palette Doctor',
        prompt: 'Critique and balance my palette for hierarchy and contrast',
        proTag: false,
      },
      {
        id: 'glass-card-css',
        label: 'Glass Card CSS',
        prompt: 'Build CSS for a glassmorphic card using my palette',
        proTag: false,
      },
    ],
    [activeColor, canUseExport]
  );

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
      // Fallback seamlessly to local deterministic engine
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
            'Daily mood & AI credit quota exceeded. Upgrade to Pro for unlimited mood generations.';
          setMoodQuotaError(errMsg);
          showToast(errMsg, 'warning');
          openCheckoutModal('Daily mood quota exceeded. Upgrade to Pro for unlimited mood synthesis.');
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
        const msg = `Guest RAM preview quota exhausted (${guestQuota.creditsRemaining} credits left, ${estimatedCost} needed). Sign in for cloud daily persistence or upgrade to Pro.`;
        setChatQuotaError(msg);
        showToast(msg, 'warning');
        return;
      }

      if (!textOverride) {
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
          },
        ]);
      } finally {
        setChatBusy(false);
      }
      return;
    }

    if (!textOverride) {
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
            'Daily AI credit quota exceeded for today. Credits reset at 00:00 UTC, or upgrade to Pro for 3,000 daily credits.';
          setChatQuotaError(errMsg);
          showToast(errMsg, 'warning');
          openCheckoutModal('Daily AI credit quota exceeded. Upgrade to Pro for 3,000 daily credits.');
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
    setMessages([
      {
        role: 'assistant',
        text: `Studio Assistant reset — synced with active color ${activeColor}. Ask for OKLCH ramps, Delta-E, CVD repair, nearest pigments, WCAG + APCA Lc remediation, Palette Doctor critique, or design tokens.`,
        swatches: activePalette,
        cssSnippet: null,
        proLockedFormat: null,
        creditCost: null,
        aiEngine: 'prizm-core',
      },
    ]);
  };

  return (
    <div className="prizm-page-enter space-y-6 pb-12 max-w-7xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)] flex items-center gap-2.5">
            <Bot className="text-[var(--accent)]" size={28} /> Prizm AI Color Intelligence
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Zero-API-key algorithmic studio assistant for OKLCH ramps, perceptual Delta-E, CVD collision repair, and design tokens.
          </p>
        </div>
      </div>

      {/* Top Studio Quota & Tier Bar */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 prizm-ui-noselect">
        <div className="flex flex-wrap items-center gap-2.5">
          {identityBadgeState.crest || identityBadgeState.showCrown ? (
            <UserIdentityBadges user={user} size={15} crownSize={13} />
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] prizm-ui-noselect">
              {user ? 'Free Tier' : 'Guest RAM Preview'}
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--background)] border border-[var(--border)] text-[var(--text)] prizm-ui-noselect">
            <Coins size={13} className="text-[var(--accent)]" />
            <span>
              {isUnlimitedCredits
                ? '∞ / ∞ credits · Unlimited'
                : `${creditsRemainingDisplay} / ${dailyLimitDisplay} credits`}
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--background)] border border-[var(--border)] text-[var(--text)] prizm-ui-noselect">
            <Wand2 size={13} className="text-[var(--accent)]" />
            <span>
              {isUnlimitedMoods
                ? 'Moods: Unlimited'
                : `Moods: ${freeMoodRemaining} / ${dailyFreeMoodLimit} free`}
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-[var(--panel)] text-[var(--text-secondary)] prizm-ui-noselect">
            Resets daily UTC &middot; Zero rollover
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!user && (
            <button
              type="button"
              onClick={() =>
                requireAuth('Sign in for cloud daily AI credit persistence and synced mood limits.')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--background)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
            >
              <Lock size={13} className="text-[var(--accent)]" />
              Sign in for cloud daily persistence
            </button>
          )}

          {!isProOrOwner && !isUnlimitedCredits && (
            <button
              type="button"
              onClick={() =>
                openCheckoutModal(
                  'Unlock 3,000 daily AI credits and unlimited Mood & Theme generation with Prizm Pro.'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)] hover:border-[var(--crown-gold)] text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
            >
              <CrownBadge label="Pro" size={12} />
              <span>Upgrade to Pro</span>
            </button>
          )}
        </div>
      </section>

      {/* Chat-First Grid: Hero Assistant (8 cols) + Secondary Tools (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Column (lg:col-span-8): Hero Studio Assistant Chatbox */}
        <section className="lg:col-span-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[var(--text)] flex items-center gap-2">
                <Sparkles size={18} className="text-[var(--accent)]" /> Studio Assistant Chat
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Context-aware across Active Color (<code className="font-mono select-text">{activeColor}</code>) and your {activePalette.length}-swatch workspace palette.
              </p>
            </div>
            <button
              type="button"
              onClick={resetChatThread}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
            >
              <RotateCcw size={13} /> Clear Thread
            </button>
          </div>

          {/* Engineering Quick-Prompt Chips */}
          <div className="flex flex-wrap gap-1.5 prizm-ui-noselect">
            {engineeringQuickPrompts.map((chip) => (
              <button
                key={chip.id}
                type="button"
                disabled={chatBusy}
                onClick={() => sendAssistantMessage(chip.prompt)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text)] cursor-pointer disabled:opacity-50 prizm-ui-noselect"
              >
                <span>{chip.label}</span>
                {chip.badge && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-soft)] text-[var(--accent)]">
                    {chip.badge}
                  </span>
                )}
                {chip.proTag && <CrownBadge label="Plus" size={11} />}
              </button>
            ))}
          </div>

          {/* Inline 402 / Guest Quota Exhausted Alert */}
          {chatQuotaError && (
            <div className="p-3.5 rounded-2xl border border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)] flex flex-wrap items-center justify-between gap-3 prizm-ui-noselect">
              <div className="flex items-start gap-2 text-xs text-[var(--text)] flex-1 min-w-[200px]">
                <AlertCircle size={16} className="shrink-0 text-[var(--crown-gold)] mt-0.5" />
                <span>{chatQuotaError}</span>
              </div>
              <div className="flex items-center gap-2">
                {!user && (
                  <button
                    type="button"
                    onClick={() =>
                      requireAuth('Sign in for cloud daily AI credits and synced preferences.')
                    }
                    className="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
                  >
                    Sign In
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    openCheckoutModal(
                      'Daily AI credit quota exceeded. Upgrade to Prizm Pro for 3,000 daily credits and unlimited moods.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--crown-gold)]/50 text-xs font-semibold text-[var(--text)] hover:border-[var(--crown-gold)] cursor-pointer prizm-ui-noselect"
                >
                  <CrownBadge label="Pro" size={12} />
                  <span>Upgrade to Pro</span>
                </button>
              </div>
            </div>
          )}

          {/* Generous Chat Message History Area */}
          <div
            ref={chatScrollRef}
            role="log"
            aria-live="polite"
            aria-label="Studio Assistant conversation"
            className="space-y-3.5 min-h-[400px] max-h-[520px] overflow-y-auto p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)]"
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-3xl rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-3 ${
                    m.role === 'user'
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-medium'
                      : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 prizm-ui-noselect">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                        {m.role === 'user' ? 'You' : 'Prizm Studio Assistant'}
                      </span>
                      {m.role === 'assistant' && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)]">
                          {m.aiEngine === 'gemini'
                            ? 'Gemini AI'
                            : m.aiEngine === 'workers-ai'
                              ? 'Workers AI'
                              : 'Prizm Core'}
                        </span>
                      )}
                    </div>
                    {m.creditCost != null && m.role === 'assistant' && (
                      <span className="text-[10px] font-mono opacity-70">
                        {m.creditCost} credits
                      </span>
                    )}
                  </div>

                  {m.imageDataUrl && (
                    <div className="rounded-xl overflow-hidden border border-black/15 bg-black/10 p-2 space-y-2">
                      <img
                        src={m.imageDataUrl}
                        alt="Attached reference"
                        className="max-h-48 w-auto rounded-lg object-contain"
                      />
                      {Array.isArray(m.extractedImageColors) && m.extractedImageColors.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-semibold opacity-80 prizm-ui-noselect">
                            Extracted:
                          </span>
                          {m.extractedImageColors.map((hex, cIdx) => (
                            <span
                              key={`${hex}_${cIdx}`}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/25 text-[10px] font-mono"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-sm border border-white/25"
                                style={{ backgroundColor: hex }}
                              />
                              {hex}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <p className="select-text whitespace-pre-wrap">{m.text}</p>

                  {/* Pro-Locked Notice Card when proLockedFormat triggers */}
                  {m.proLockedFormat && (
                    <div className="p-3.5 rounded-xl border border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)] space-y-2.5 prizm-ui-noselect">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CrownBadge
                            label={m.proLockedFormat === 'scss' || m.proLockedFormat === 'tailwind' ? 'Plus' : 'Pro'}
                            size={12}
                          />
                          <span className="text-xs font-bold text-[var(--text)]">
                            {PRO_FORMAT_LABELS[m.proLockedFormat] || 'Pro Token Format'} Locked
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            openCheckoutModal(
                              'Unlock SCSS, Tailwind v4 @theme, and W3C JSON token exports in Prizm AI.'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--crown-gold)]/60 hover:border-[var(--crown-gold)] text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
                        >
                          <CrownBadge
                            label={m.proLockedFormat === 'scss' || m.proLockedFormat === 'tailwind' ? 'Plus' : 'Pro'}
                            size={11}
                          />
                          <span>Unlock Exports</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Upgrade to Prizm Plus (SCSS &amp; Tailwind v4 <code className="font-mono">@theme</code>) or Prizm Pro (W3C DTCG JSON &amp; full multi-format bundles). Free Light &amp; Dark CSS custom properties remain unlocked below.
                      </p>
                    </div>
                  )}

                  {/* Quota Exceeded CTA inside assistant bubble */}
                  {m.isQuotaNotice && (
                    <div className="flex flex-wrap gap-2 pt-1 prizm-ui-noselect">
                      <button
                        type="button"
                        onClick={() =>
                          openCheckoutModal(
                            'Daily AI credit quota exceeded. Upgrade to Prizm Pro for 3,000 daily credits and unlimited moods.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--crown-gold-soft)] border border-[var(--crown-gold)]/50 text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
                      >
                        <CrownBadge label="Pro" size={12} />
                        <span>Upgrade to Pro (3,000 credits/day)</span>
                      </button>
                    </div>
                  )}

                  {/* Session / Server Error CTA inside assistant bubble */}
                  {m.isErrorNotice && m.needsSignIn && (
                    <div className="flex flex-wrap gap-2 pt-1 prizm-ui-noselect">
                      <button
                        type="button"
                        onClick={() =>
                          requireAuth('Sign in again to continue chatting with Studio Assistant.')
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
                      >
                        <Lock size={12} className="text-[var(--accent)]" />
                        <span>Sign In</span>
                      </button>
                    </div>
                  )}

                  {/* Copyable Code Snippet Block */}
                  {m.cssSnippet && (
                    <div className="rounded-xl bg-[var(--background)] border border-[var(--border)] overflow-hidden">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--border)] bg-[var(--panel)] prizm-ui-noselect">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                          {m.proLockedFormat ? 'Free Light + Dark CSS Preview' : 'Generated Snippet'}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={async () => {
                              await copyTextToClipboard(m.cssSnippet || '');
                              setCopiedMsgIdx(idx);
                              showToast('Copied code snippet');
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] cursor-pointer prizm-ui-noselect"
                          >
                            {copiedMsgIdx === idx ? <Check size={12} /> : <Copy size={12} />}
                            <span>{copiedMsgIdx === idx ? 'Copied' : 'Copy Code'}</span>
                          </button>
                          <a
                            href="/developer-portal"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] prizm-ui-noselect"
                          >
                            <span>Developer Portal IDE</span>
                            <ExternalLink size={11} />
                          </a>
                        </div>
                      </div>
                      <pre className="p-3 font-mono text-[11px] text-[var(--text)] overflow-x-auto leading-relaxed select-text whitespace-pre-wrap">
                        {m.cssSnippet}
                      </pre>
                    </div>
                  )}

                  {/* Interactive Swatch Chips (single-swatch card vs multi-swatch palette actions) */}
                  {Array.isArray(m.swatches) && m.swatches.length === 1 && (
                    <div className="pt-1">
                      {m.swatches.map((hex) => {
                        const swatchKey = `${idx}_0`;
                        const isCopied = copiedSwatchKey === swatchKey;
                        return (
                          <div
                            key={`${hex}_single`}
                            role="group"
                            aria-label={`Color swatch ${hex}`}
                            className="inline-flex flex-wrap items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)]"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveColor(hex);
                                showToast(`Active color -> ${hex}`);
                              }}
                              title={`Set ${hex} as active color`}
                              aria-label={`Apply swatch ${hex} as active color`}
                              className="w-8 h-8 rounded-lg border border-[var(--border)] cursor-pointer shrink-0 prizm-ui-noselect"
                              style={{ backgroundColor: hex }}
                            />
                            <code className="font-mono text-xs font-semibold text-[var(--text)] select-text">
                              {hex}
                            </code>
                            <div className="flex flex-wrap items-center gap-1 prizm-ui-noselect">
                              <button
                                type="button"
                                onClick={async () => {
                                  await copyTextToClipboard(hex);
                                  setCopiedSwatchKey(swatchKey);
                                  showToast(`Copied ${hex}`);
                                }}
                                title={`Copy ${hex}`}
                                aria-label={`Copy ${hex}`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel)] hover:border-[var(--accent)] border border-[var(--border)] text-[11px] font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect"
                              >
                                {isCopied ? <Check size={12} className="text-[var(--accent)]" /> : <Copy size={12} />}
                                <span>{isCopied ? 'Copied' : 'Copy'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveColor(hex);
                                  showToast(`Active color -> ${hex}`);
                                }}
                                title={`Set ${hex} as active studio color`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel)] hover:border-[var(--accent)] border border-[var(--border)] text-[11px] font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect"
                              >
                                <Pipette size={12} />
                                <span>Set Active</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveColor(hex);
                                  navigate('explorer');
                                }}
                                title={`Inspect ${hex} in Color Explorer`}
                                aria-label={`Inspect ${hex}`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel)] hover:border-[var(--accent)] border border-[var(--border)] text-[11px] font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect"
                              >
                                <Compass size={12} />
                                <span>Inspect</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveColor(hex);
                                  navigate('contrast');
                                }}
                                title={`Check contrast for ${hex}`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel)] hover:border-[var(--accent)] border border-[var(--border)] text-[11px] font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect"
                              >
                                <Sliders size={12} />
                                <span>Contrast Checker</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => saveColorToAccount(hex, hex)}
                                title={`Save ${hex}`}
                                aria-label={`Save ${hex}`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel)] hover:border-[var(--accent)] border border-[var(--border)] text-[11px] font-medium text-[var(--text)] cursor-pointer prizm-ui-noselect"
                              >
                                <Bookmark size={12} />
                                <span>Save</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {Array.isArray(m.swatches) && m.swatches.length >= 2 && (
                    <div className="space-y-2.5 pt-1">
                      <div
                        role="group"
                        aria-label="Assistant suggested color swatches"
                        className="flex flex-wrap items-center gap-2"
                      >
                        {m.swatches.map((hex, sIdx) => {
                          const swatchKey = `${idx}_${sIdx}`;
                          const isCopied = copiedSwatchKey === swatchKey;
                          return (
                            <div
                              key={`${hex}_${sIdx}`}
                              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)]"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveColor(hex);
                                  showToast(`Active color -> ${hex}`);
                                }}
                                title={`Set ${hex} as active color`}
                                aria-label={`Apply swatch ${hex} as active color`}
                                className="w-6 h-6 rounded-md border border-[var(--border)] cursor-pointer shrink-0 prizm-ui-noselect"
                                style={{ backgroundColor: hex }}
                              />
                              <code className="font-mono text-[11px] text-[var(--text)] select-text">
                                {hex}
                              </code>
                              <button
                                type="button"
                                onClick={async () => {
                                  await copyTextToClipboard(hex);
                                  setCopiedSwatchKey(swatchKey);
                                  showToast(`Copied ${hex}`);
                                }}
                                title={`Copy ${hex}`}
                                aria-label={`Copy ${hex}`}
                                className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer prizm-ui-noselect"
                              >
                                {isCopied ? <Check size={12} className="text-[var(--accent)]" /> : <Copy size={12} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveColor(hex);
                                  navigate('explorer');
                                }}
                                title={`Explore ${hex}`}
                                aria-label={`Explore ${hex}`}
                                className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer prizm-ui-noselect"
                              >
                                <Compass size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => saveColorToAccount(hex, hex)}
                                title={`Save ${hex}`}
                                aria-label={`Save ${hex}`}
                                className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer prizm-ui-noselect"
                              >
                                <Bookmark size={12} />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Live UI Mini-Preview Bar */}
                      {(() => {
                        const bgHex = m.swatches[0] || '#0B0F19';
                        const surfaceHex = m.swatches[1] || m.swatches[0] || '#181F2E';
                        const accentHex = m.swatches[2] || m.swatches[1] || '#8B75C9';
                        const textHex = m.swatches[m.swatches.length - 1] || '#F8FAFC';
                        return (
                          <div
                            className="p-3 rounded-xl border border-[var(--border)] flex flex-wrap items-center justify-between gap-3 prizm-ui-noselect"
                            style={{ backgroundColor: bgHex }}
                          >
                            <div
                              className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-white/15 flex-1 min-w-[180px]"
                              style={{ backgroundColor: surfaceHex, color: textHex }}
                            >
                              <span
                                className="w-3 h-3 rounded-full shrink-0"
                                style={{ backgroundColor: accentHex }}
                              />
                              <div className="min-w-0">
                                <div className="text-[11px] font-bold truncate">Live UI Mini-Preview</div>
                                <div className="text-[10px] opacity-80 font-mono truncate">
                                  {bgHex} &middot; {surfaceHex} &middot; {accentHex}
                                </div>
                              </div>
                            </div>
                            <span
                              className="px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0"
                              style={{ backgroundColor: accentHex, color: bgHex }}
                            >
                              Primary CTA
                            </span>
                          </div>
                        );
                      })()}

                      <div className="flex flex-wrap items-center gap-2 prizm-ui-noselect">
                        <button
                          type="button"
                          onClick={() => {
                            setActivePalette((m.swatches || []).slice(0, 5));
                            navigate('palette-maker');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] font-semibold text-[11px] cursor-pointer prizm-ui-noselect"
                        >
                          Load in Palette Maker &rarr;
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (m.swatches?.[0]) setActiveColor(m.swatches[0]);
                            navigate('contrast');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)] font-semibold text-[11px] cursor-pointer prizm-ui-noselect"
                        >
                          <Sliders size={11} /> Contrast Checker
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePalette((m.swatches || []).slice(0, 5));
                            navigate('gradient-generator');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)] font-semibold text-[11px] cursor-pointer prizm-ui-noselect"
                        >
                          <Layers size={11} /> Gradient Generator
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            savePaletteToAccount((m.swatches || []).slice(0, 5), 'AI Assistant Palette')
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] font-semibold text-[11px] cursor-pointer prizm-ui-noselect"
                        >
                          <Bookmark size={11} /> Save Palette
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {chatBusy && (
              <div
                role="status"
                aria-live="polite"
                aria-label="Prizm Studio Assistant is thinking"
                className="flex flex-col items-start prizm-modal-enter"
              >
                <div className="max-w-md rounded-2xl px-4 py-3 text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] space-y-2 shadow-sm prizm-ui-noselect">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                      Prizm Studio Assistant
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[var(--accent-soft)] border border-[var(--accent)]/30 text-[var(--accent)]">
                      Thinking
                    </span>
                  </div>
                  <div className="flex items-center gap-3 py-0.5">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)]">
                      <span
                        className="w-2 h-2 rounded-full bg-[var(--accent)] prizm-typing-dot prizm-typing-dot-1"
                      />
                      <span
                        className="w-2 h-2 rounded-full bg-[var(--accent)] prizm-typing-dot prizm-typing-dot-2"
                      />
                      <span
                        className="w-2 h-2 rounded-full bg-[var(--accent)] prizm-typing-dot prizm-typing-dot-3"
                      />
                    </div>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Computing perceptual color math &amp; synthesizing response...
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Chat Input Form + Image Upload + Live Credit Cost Preview */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendAssistantMessage();
            }}
            className="space-y-2.5"
          >
            {attachedImageDataUrl && (
              <div className="p-2.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3 prizm-ui-noselect">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={attachedImageDataUrl}
                    alt="Attached chat preview"
                    className="w-12 h-12 rounded-xl object-cover border border-[var(--border)] shrink-0"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] font-semibold text-[var(--text)]">
                      Attached Screenshot / Reference Image
                    </div>
                    {extractedImageColors.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {extractedImageColors.map((hex, cIdx) => (
                          <button
                            key={`${hex}_${cIdx}`}
                            type="button"
                            onClick={() => {
                              setActiveColor(hex);
                              showToast(`Active color -> ${hex}`);
                            }}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--panel)] border border-[var(--border)] text-[10px] font-mono text-[var(--text)] cursor-pointer"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-sm border border-[var(--border)]"
                              style={{ backgroundColor: hex }}
                            />
                            {hex}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachedImageDataUrl(null);
                    setExtractedImageColors([]);
                  }}
                  aria-label="Remove attached image"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer"
                >
                  <X size={13} /> Remove
                </button>
              </div>
            )}

            <div className="flex flex-wrap sm:flex-nowrap gap-2">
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
                title="Attach screenshot or image for palette extraction & critique"
                aria-label="Upload image to chat"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] cursor-pointer disabled:opacity-50 prizm-ui-noselect"
              >
                <ImagePlus size={15} className="text-[var(--accent)]" />
                <span className="hidden sm:inline">{attachingImage ? 'Reading...' : 'Image'}</span>
              </button>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                aria-label="Ask Prizm AI Assistant"
                placeholder="Ask for OKLCH ramps, APCA Lc, Palette Doctor critique, named colors, or UI snippets..."
                className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
              />
              <button
                type="submit"
                disabled={chatBusy || (!chatInput.trim() && !attachedImageDataUrl)}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 prizm-ui-noselect"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                <Send size={14} /> {chatBusy ? 'Thinking...' : 'Send'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)] prizm-ui-noselect">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--panel)] border border-[var(--border)] font-mono">
                <Coins size={12} className="text-[var(--accent)]" />
                {isUnlimitedCredits ? '0 credits (Unlimited)' : `~${livePromptCost} credits`}
              </span>
              <span>
                Prompts scale 40–125 credits by complexity · Free CSS tokens never require Pro
              </span>
            </div>
          </form>
        </section>

        {/* Secondary Column (lg:col-span-4): Base-Color Suggestions + Mood Synthesizer */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Card 1: Base-Color Suggestions (Free · 0 credits) */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2 prizm-ui-noselect">
                  <Sparkles size={16} className="text-[var(--accent)]" /> Base-Color Suggestions
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 select-text">
                  Harmonies &amp; WCAG spread from <code className="font-mono">{baseResult.baseHex}</code>.
                </p>
              </div>
              <span className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--accent-soft)] text-[var(--accent)] prizm-ui-noselect">
                Free &middot; 0 credits
              </span>
            </div>

            <div className="flex gap-2 prizm-ui-noselect">
              <button
                type="button"
                onClick={() =>
                  openColorPicker(activeColor, (chosen) => {
                    setActiveColor(chosen);
                    runBaseSuggest(chosen);
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text)] cursor-pointer prizm-ui-noselect"
              >
                <Pipette size={13} /> {activeColor}
              </button>
              <button
                type="button"
                disabled={baseLoading}
                onClick={() => runBaseSuggest(activeColor)}
                className="flex-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 prizm-ui-noselect"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                {baseLoading ? 'Analyzing...' : 'Analyze Base'}
              </button>
            </div>

            <div className="space-y-3">
              {baseResult.suggestions.map((sug) => (
                <div
                  key={sug.title}
                  className="p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text)] prizm-ui-noselect">
                      {sug.title}
                    </span>
                    <div className="flex gap-1.5 prizm-ui-noselect">
                      <button
                        type="button"
                        onClick={() => {
                          setActivePalette(sug.colors);
                          navigate('palette-maker');
                        }}
                        className="px-2 py-1 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[11px] font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
                      >
                        Use
                      </button>
                      <button
                        type="button"
                        onClick={() => savePaletteToAccount(sug.colors, sug.title)}
                        className="px-2 py-1 rounded-lg bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--accent)] cursor-pointer prizm-ui-noselect"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div
                    role="group"
                    aria-label={`Color swatches for ${sug.title}`}
                    className="flex h-8 rounded-xl overflow-hidden border border-[var(--border)]"
                  >
                    {sug.colors.map((c, idx) => (
                      <button
                        key={`${c}_${idx}`}
                        type="button"
                        title={`Set active color to ${c}`}
                        aria-label={`Set ${c} from ${sug.title} as active color`}
                        onClick={() => {
                          setActiveColor(c);
                          showToast(`Active color -> ${c}`);
                        }}
                        className="flex-1 cursor-pointer prizm-ui-noselect"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed select-text">
                    {sug.rationale} <span className="font-mono text-[var(--text)]">{sug.wcagNote}</span>
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Card 2: Mood & Theme Synthesizer */}
          <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2 prizm-ui-noselect">
                  <Wand2 size={16} className="text-[var(--accent)]" /> Mood &amp; Theme Synthesizer
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  OKLCH-balanced UI palettes synthesized from atmosphere cues.
                </p>
              </div>
              {isUnlimitedMoods ? (
                <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--crown-gold-soft)] text-[var(--crown-gold)] border border-[var(--crown-gold)]/30 prizm-ui-noselect">
                  Unlimited Free
                </span>
              ) : (
                <span className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--panel)] border border-[var(--border)] text-[var(--text)] prizm-ui-noselect">
                  {freeMoodRemaining} / {dailyFreeMoodLimit} free runs today
                </span>
              )}
            </div>

            {!isUnlimitedMoods && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-[11px] prizm-ui-noselect">
                <span className="text-[var(--text-secondary)]">
                  40 credits/run after {dailyFreeMoodLimit} free
                </span>
                <button
                  type="button"
                  onClick={() =>
                    openCheckoutModal(
                      'Unlock unlimited Mood & Theme palette generation and 3,000 daily AI credits with Prizm Pro.'
                    )
                  }
                  className="inline-flex items-center gap-1 font-semibold text-[var(--crown-gold)] hover:underline cursor-pointer prizm-ui-noselect"
                >
                  <CrownBadge label="Pro" size={11} />
                  <span>Unlimited w/ Pro</span>
                </button>
              </div>
            )}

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
                aria-label="Describe mood or design theme"
                placeholder="e.g. calm Nordic ocean cabin..."
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none select-text"
              />
              <button
                type="submit"
                disabled={moodBusy}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50 prizm-ui-noselect"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                {moodBusy ? '...' : 'Synthesize'}
              </button>
            </form>

            {moodQuotaError && (
              <div className="p-3 rounded-xl border border-[var(--crown-gold)]/45 bg-[var(--crown-gold-soft)] space-y-2 text-xs prizm-ui-noselect">
                <div className="flex items-start gap-2 text-[var(--text)]">
                  <AlertCircle size={14} className="shrink-0 text-[var(--crown-gold)] mt-0.5" />
                  <span>{moodQuotaError}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openCheckoutModal(
                      'Daily mood quota exceeded. Upgrade to Prizm Pro for unlimited Mood & Theme generation.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--surface)] border border-[var(--crown-gold)]/50 text-xs font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
                >
                  <CrownBadge label="Pro" size={11} />
                  <span>Unlock Unlimited Moods</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 prizm-ui-noselect">
              {MOOD_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={moodBusy}
                  onClick={() => runMoodSynth(chip)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer disabled:opacity-50 prizm-ui-noselect"
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-[var(--text)] truncate select-text">
                  {moodResult.themeName}
                </div>
                <div className="flex gap-1.5 shrink-0 prizm-ui-noselect">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePalette(moodResult.colors);
                      navigate('design-preview');
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--panel)] text-[11px] font-semibold text-[var(--text)] cursor-pointer prizm-ui-noselect"
                  >
                    <Layers size={11} /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => savePaletteToAccount(moodResult.colors, moodResult.themeName)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--accent)] cursor-pointer prizm-ui-noselect"
                  >
                    <Bookmark size={11} /> Save
                  </button>
                </div>
              </div>

              <div
                role="group"
                aria-label={`Mood palette swatches for ${moodResult.themeName}`}
                className="grid grid-cols-5 gap-1.5"
              >
                {moodResult.colors.map((hex, i) => {
                  const roleLabel = moodResult.roles?.[i] || `Role ${i + 1}`;
                  return (
                    <div
                      key={`${hex}_${i}`}
                      className="rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--surface)]"
                    >
                      <button
                        type="button"
                        onClick={async () => {
                          await copyTextToClipboard(hex);
                          setActiveColor(hex);
                          showToast(`Copied ${hex} & set active`);
                        }}
                        title={`Copy & apply ${hex}`}
                        aria-label={`Copy and apply ${hex} for ${roleLabel}`}
                        className="h-11 w-full block cursor-pointer prizm-ui-noselect"
                        style={{ backgroundColor: hex }}
                      />
                      <div className="p-1">
                        <code className="block font-mono text-[9px] font-bold text-[var(--text)] truncate select-text">
                          {hex}
                        </code>
                        <div className="text-[8px] text-[var(--text-secondary)] truncate prizm-ui-noselect">
                          {roleLabel}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed select-text">
                {moodResult.rationale}
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
