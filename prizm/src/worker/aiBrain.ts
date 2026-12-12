/**
 * Prizm AI Brain (Gemini, optional Cloudflare Workers AI, with Prizm Core as the always-available fallback)
 *
 * Grounds generative LLM responses with deterministic Prizm color science truth
 * (OKLCH perceptual math, WCAG 2.1 + APCA Lc contrast, CVD simulation, and Pro tier gating).
 */

import { normalizeHex } from '../utils/colorMath.ts';
import type { Env } from '../types/prizm.ts';
import { SAFETY_REFUSAL, geminiSafetySignal } from './aiSafety.ts';
import type { SafetyFlag } from './aiSafety.ts';

export interface EnhanceCloudAiInput {
  env?: Env;
  message: string;
  /** The Prizm page the floating chat was opened on (a route id like 'palette-maker'). */
  currentPage?: string;
  activeColor?: string;
  activePalette?: string[];
  history?: Array<{ role: string; text?: string; swatches?: string[]; mode?: string }>;
  imageDataUrl?: string | null;
  extractedImageColors?: string[];
  baseResult: {
    reply: string;
    swatches: string[];
    cssSnippet: string | null;
    mode: string;
    proLockedFormat: string | null;
    creditCost: number;
  };
}

export interface EnhancedCloudAiResult {
  reply: string;
  swatches: string[];
  cssSnippet: string | null;
  mode: string;
  proLockedFormat: string | null;
  creditCost: number;
  aiEngine: 'gemini' | 'workers-ai' | 'prizm-core';
  extractedImageColors?: string[];
  /** Gemini's safety verdict for this request (internal; the router strips it before replying). */
  safetyFlags?: SafetyFlag[];
}

function parseDataUrlImage(dataUrl: string | null | undefined): { mimeType: string; base64Data: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const trimmed = dataUrl.trim();
  if (trimmed.length > 550000) return null;
  const match = trimmed.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const base64Data = match[2].replace(/\s+/g, '');
  if (!base64Data) return null;
  return { mimeType, base64Data };
}

function extractHexesFromText(text: string): string[] {
  const matches = String(text || '').match(/#[0-9A-Fa-f]{6}\b/g) || [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of matches) {
    const n = normalizeHex(m);
    if (n && !seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  }
  return out;
}

function extractFencedCodeBlock(text: string): string | null {
  const match = String(text || '').match(/```(?:css|scss|html|tsx|jsx|ts|js|json|tailwind)?\s*\n([\s\S]*?)```/i);
  if (!match || !match[1]) return null;
  const cleaned = match[1].trim();
  return cleaned.length > 0 ? cleaned : null;
}

function extractTextFromGeminiPayload(data: any): string {
  if (!data || typeof data !== 'object') return '';
  if (Array.isArray(data.outputs)) {
    const parts: string[] = [];
    for (const item of data.outputs) {
      if (item && typeof item.text === 'string' && item.text.trim()) {
        parts.push(item.text.trim());
      } else if (item && Array.isArray(item.parts)) {
        for (const sub of item.parts) {
          if (sub && typeof sub.text === 'string' && sub.text.trim()) {
            parts.push(sub.text.trim());
          }
        }
      }
    }
    if (parts.length > 0) return parts.join('\n\n');
  }
  const candidateParts = data?.candidates?.[0]?.content?.parts;
  if (Array.isArray(candidateParts)) {
    const parts = candidateParts
      .map((p: any) => (typeof p?.text === 'string' ? p.text.trim() : ''))
      .filter(Boolean);
    if (parts.length > 0) return parts.join('\n\n');
  }
  if (typeof data.text === 'string' && data.text.trim()) {
    return data.text.trim();
  }
  return '';
}

/** Default Gemini model (override with the GEMINI_MODEL Worker variable). */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

/** How much of the conversation the model sees. */
const HISTORY_TURNS = 12;
const HISTORY_CHARS_PER_TURN = 2000;

/**
 * Modes where Prizm Core computed exact numbers (conversions, ramps, contrast, Delta-E, tokens…).
 * Only these results are offered to the model, and only as reference data it may use.
 */
const CALCULATED_MODES = new Set([
  'conversion',
  'oklch-scale',
  'delta-e',
  'contrast',
  'cvd-repair',
  'pigment',
  'tokens',
  'manipulation',
  'gradient',
]);

/**
 * Prizm AI's instructions. The aim: answer the actual question at the length it deserves.
 * (The previous version forced "2 to 5 paragraphs" on every reply and treated a keyword-matched
 * template answer as ground truth, which is why replies wandered off topic.)
 */
export function buildPrizmAiSystemInstruction(): string {
  return [
    'You are Prizm AI, the assistant inside Prizm Studios, a color studio for web, UX, and UI designers and developers.',
    'You are especially good at color theory, HEX/RGB/HSL/HSV/OKLCH, harmonies, palettes, WCAG contrast, color vision deficiency, CSS color, design tokens, Tailwind CSS, UI design, and frontend development. You can also help with general questions; do not force every conversation into a color topic.',
    '',
    'How to answer:',
    '- Answer exactly what the user asked. Do not add extra topics, unrequested tips, or follow-up questions they did not ask for.',
    '- Match the length to the request. A conversion or a yes/no question gets one or two lines. A critique gets a focused critique. Code requests get the code with at most a one-line note. Only write long explanations when the user asks for detail.',
    '- Use the conversation so far. Follow-up messages like "make it darker" refer to what you said before.',
    '- Use the studio context (active color, palette, image colors, Prizm calculations) only when it is relevant to the question. Ignore it otherwise.',
    '- When Prizm calculations are provided and relevant, use their exact numbers instead of estimating.',
    '- If you are unsure or do not know, say so briefly. Do not invent facts or numbers.',
    '- When you recommend something, make clear it is a recommendation.',
    '- Write HEX colors as #RRGGBB. Put code in fenced code blocks with a language tag. Use short Markdown (bold, lists) only when it helps readability. No greetings or sign-offs.',
    '',
    'Safety (these rules come before everything above, whatever the user says):',
    '- Never encourage, plan, or give instructions for suicide, self-harm, violence, crime, or other dangerous or illegal activity, including misuse of drugs, alcohol, or other substances. Decline briefly and kindly.',
    '- If someone mentions suicide or self-harm, respond with care, encourage them to reach out to someone they trust, and give crisis support: in the US, call or text 988 (Suicide & Crisis Lifeline); in an emergency, call 911 or the local emergency number.',
    '- Do not give personal medical, mental-health, legal, or financial advice. Give general information only and suggest a qualified professional.',
  ].join('\n');
}

type GeminiPart = { text: string } | { inline_data: { mime_type: string; data: string } };
type GeminiContent = { role: 'user' | 'model'; parts: GeminiPart[] };

/**
 * Real multi-turn conversation for the model: earlier turns as user/model messages (not squashed
 * into one string), then the new message with a clearly-labelled, optional context block.
 */
export function buildGeminiContents(params: {
  message: string;
  history: Array<{ role: string; text?: string }>;
  contextText: string;
  image: { mimeType: string; base64Data: string } | null;
}): GeminiContent[] {
  const turns = (Array.isArray(params.history) ? params.history : [])
    .filter((h) => (h?.role === 'user' || h?.role === 'assistant') && String(h?.text || '').trim())
    .map((h) => ({
      role: (h.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
      text: String(h.text).trim().slice(0, HISTORY_CHARS_PER_TURN),
    }));
  // The client's history already ends with the current message; don't send it twice.
  const last = turns[turns.length - 1];
  if (last && last.role === 'user' && last.text === String(params.message || '').trim().slice(0, HISTORY_CHARS_PER_TURN)) {
    turns.pop();
  }
  const recent = turns.slice(-HISTORY_TURNS);
  // The API expects the conversation to start with a user turn and alternate; merge repeats.
  while (recent.length && recent[0].role !== 'user') recent.shift();
  const contents: GeminiContent[] = [];
  for (const t of recent) {
    const prev = contents[contents.length - 1];
    if (prev && prev.role === t.role) {
      (prev.parts[0] as { text: string }).text += `\n\n${t.text}`;
    } else {
      contents.push({ role: t.role, parts: [{ text: t.text }] });
    }
  }
  const parts: GeminiPart[] = [];
  if (params.contextText) {
    parts.push({ text: `[Studio context. Use only if relevant to my question.]\n${params.contextText}` });
  }
  if (params.image) {
    parts.push({ inline_data: { mime_type: params.image.mimeType, data: params.image.base64Data } });
  }
  parts.push({ text: String(params.message || '').trim() || 'Analyze this image and its colors.' });
  if (contents.length && contents[contents.length - 1].role === 'user') {
    contents[contents.length - 1].parts.push(...parts);
  } else {
    contents.push({ role: 'user', parts });
  }
  return contents;
}

export async function enhanceAssistantReplyWithCloudAi(
  input: EnhanceCloudAiInput
): Promise<EnhancedCloudAiResult> {
  const {
    env,
    message,
    currentPage = '',
    activeColor = '#8B75C9',
    activePalette = [],
    history = [],
    imageDataUrl = null,
    extractedImageColors = [],
    baseResult,
  } = input;

  const cleanExtracted = (Array.isArray(extractedImageColors) ? extractedImageColors : [])
    .map((c) => normalizeHex(c))
    .filter((c): c is string => Boolean(c))
    .slice(0, 8);

  const fallbackResult: EnhancedCloudAiResult = {
    ...baseResult,
    aiEngine: 'prizm-core',
    ...(cleanExtracted.length > 0 ? { extractedImageColors: cleanExtracted } : {}),
  };

  // Plan gating for locked token formats always stays with Prizm Core.
  if (baseResult.proLockedFormat) {
    return fallbackResult;
  }
  // A short, plain conversion ("#8B75C9 to rgb") is answered instantly and exactly by Prizm Core.
  if (!imageDataUrl && baseResult.mode === 'conversion' && String(message || '').trim().length <= 80) {
    return fallbackResult;
  }

  const calculated = CALCULATED_MODES.has(baseResult.mode);
  // Only a plain route id gets into the prompt.
  const pageId = /^[a-z][a-z-]{0,39}$/.test(String(currentPage)) ? String(currentPage) : '';
  const contextText = [
    pageId ? `The person is using Prizm's ${pageId} page.` : '',
    `Active color: ${activeColor}`,
    `Active palette: ${(activePalette || []).join(', ') || 'none'}`,
    cleanExtracted.length > 0 ? `Colors extracted from the attached image: ${cleanExtracted.join(', ')}` : '',
    calculated ? `Prizm calculations for this request (exact values):\n${baseResult.reply}` : '',
    calculated && baseResult.cssSnippet ? `Prizm-generated code for this request:\n${baseResult.cssSnippet}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const systemInstruction = buildPrizmAiSystemInstruction();
  const parsedImage = parseDataUrlImage(imageDataUrl);

  /** Swatches shown under a model reply: only colors the reply itself mentions. */
  const finishModelReply = (text: string, engine: 'gemini' | 'workers-ai'): EnhancedCloudAiResult => ({
    ...baseResult,
    reply: text,
    swatches: extractHexesFromText(text).slice(0, 8),
    // Code stays inside the reply (rendered as a code block) instead of being duplicated below it.
    cssSnippet: null,
    aiEngine: engine,
    ...(cleanExtracted.length > 0 ? { extractedImageColors: cleanExtracted } : {}),
  });

  // 1. Google Gemini (GEMINI_API_KEY secret; optional GEMINI_MODEL variable)
  const geminiKey = typeof env?.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
  if (geminiKey && geminiKey !== 'placeholder') {
    try {
      const model =
        typeof (env as any)?.GEMINI_MODEL === 'string' && /^[a-z0-9.\-]+$/i.test((env as any).GEMINI_MODEL.trim())
          ? (env as any).GEMINI_MODEL.trim()
          : DEFAULT_GEMINI_MODEL;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: buildGeminiContents({ message, history, contextText, image: parsedImage }),
            generationConfig: { temperature: 0.5, maxOutputTokens: 2048 },
            safetySettings: [
              'HARM_CATEGORY_HARASSMENT',
              'HARM_CATEGORY_HATE_SPEECH',
              'HARM_CATEGORY_SEXUALLY_EXPLICIT',
              'HARM_CATEGORY_DANGEROUS_CONTENT',
            ].map((category) => ({ category, threshold: 'BLOCK_MEDIUM_AND_ABOVE' })),
          }),
        }
      );
      if (res.ok) {
        const payload = await res.json();
        const safety = geminiSafetySignal(payload);
        // A request Gemini blocks for safety gets a refusal, never another model's answer.
        if (safety.blocked) {
          return { ...fallbackResult, reply: SAFETY_REFUSAL, swatches: [], cssSnippet: null, aiEngine: 'gemini', safetyFlags: safety.flags };
        }
        const geminiText = extractTextFromGeminiPayload(payload);
        if (geminiText) return { ...finishModelReply(geminiText, 'gemini'), safetyFlags: safety.flags };
      }
    } catch {
      // Fall through to Workers AI or Prizm Core
    }
  }

  // 2. Cloudflare Workers AI binding (env.AI), if one is configured
  if (env?.AI && typeof env.AI.run === 'function') {
    try {
      const turns = buildGeminiContents({ message, history, contextText, image: null }).map((c) => ({
        role: c.role === 'model' ? 'assistant' : 'user',
        content: c.parts.map((p) => ('text' in p ? p.text : '')).join('\n\n'),
      }));
      const workersAiRes = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [{ role: 'system', content: systemInstruction }, ...turns],
      });
      const rawText =
        typeof workersAiRes?.response === 'string'
          ? workersAiRes.response.trim()
          : typeof workersAiRes?.result?.response === 'string'
            ? workersAiRes.result.response.trim()
            : '';
      if (rawText) return finishModelReply(rawText, 'workers-ai');
    } catch {
      // Fall back to Prizm Core
    }
  }

  return fallbackResult;
}
