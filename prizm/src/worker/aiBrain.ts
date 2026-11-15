/**
 * Prizm Hybrid Cloud AI Brain (Gemini 3.8 Flash + Cloudflare Workers AI + Prizm Core)
 *
 * Grounds generative LLM responses with deterministic Prizm color science truth
 * (OKLCH perceptual math, WCAG 2.1 + APCA Lc contrast, CVD simulation, and Pro tier gating).
 */

import { normalizeHex } from '../utils/colorMath.ts';
import type { Env } from '../types/prizm.ts';

export interface EnhanceCloudAiInput {
  env?: Env;
  message: string;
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

export async function enhanceAssistantReplyWithCloudAi(
  input: EnhanceCloudAiInput
): Promise<EnhancedCloudAiResult> {
  const {
    env,
    message,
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

  // 1. Never bypass Pro tier gating or slow down concise 1-line color format conversions
  if (baseResult.proLockedFormat) {
    return fallbackResult;
  }
  if (!imageDataUrl && baseResult.mode === 'conversion') {
    return fallbackResult;
  }

  const systemInstruction = [
    'You are Prizm AI, an elite color scientist, UI/UX design director, and accessibility architect.',
    'You are grounded with verified deterministic color science measurements from the Prizm Color Core (OKLCH perceptual lightness/chroma/hue, WCAG 2.1 contrast ratios, APCA Lc perceptual readability, and Machado CVD colorblind simulation).',
    'Rules:',
    '1. Always preserve the exact verified hex codes, WCAG ratios, and APCA Lc numbers from the Prizm Color Core Ground Truth.',
    '2. Keep your response concise, actionable, and richly structured for designers and engineers (2 to 5 short paragraphs or bullet points).',
    '3. If an image or screenshot is attached, critique its visual hierarchy, color harmony, mood, and contrast alongside the extracted dominant hex palette.',
  ].join('\n');

  const recentHistoryText = (Array.isArray(history) ? history.slice(-4) : [])
    .map((h) => `${h.role === 'assistant' ? 'Prizm AI' : 'User'}: ${String(h.text || '').slice(0, 240)}`)
    .join('\n');

  const groundingContext = [
    `Active Studio Color: ${activeColor}`,
    `Active Studio Palette: ${(activePalette || []).join(', ') || 'None'}`,
    cleanExtracted.length > 0 ? `Extracted Image Dominant Hexes: ${cleanExtracted.join(', ')}` : '',
    `Detected Intent Mode: ${baseResult.mode}`,
    `Verified Swatches: ${(baseResult.swatches || []).join(', ')}`,
    `Prizm Color Core Ground Truth Analysis:\n${baseResult.reply}`,
    baseResult.cssSnippet ? `Verified Code / Token Snippet:\n${baseResult.cssSnippet}` : '',
    recentHistoryText ? `Recent Conversation:\n${recentHistoryText}` : '',
    `User Prompt: ${message || 'Analyze this palette and design.'}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  // 2. Option 2: Google Gemini API (GEMINI_API_KEY)
  const geminiKey = typeof env?.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
  if (geminiKey && geminiKey !== 'placeholder') {
    try {
      const parsedImage = parseDataUrlImage(imageDataUrl);
      const interactionInputs: any[] = [{ type: 'text', text: groundingContext }];
      if (parsedImage) {
        interactionInputs.push({
          type: 'image',
          mime_type: parsedImage.mimeType,
          data: parsedImage.base64Data,
        });
      }

      let geminiText = '';
      const interactionsRes = await fetch('https://generativelanguage.googleapis.com/v1/interactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiKey,
        },
        body: JSON.stringify({
          model: 'models/gemini-3.8-flash',
          store: false,
          system_instruction: systemInstruction,
          input: interactionInputs,
        }),
      });

      if (interactionsRes.ok) {
        const data = await interactionsRes.json();
        geminiText = extractTextFromGeminiPayload(data);
      } else if (interactionsRes.status === 404 || interactionsRes.status === 400) {
        const parts: any[] = [{ text: groundingContext }];
        if (parsedImage) {
          parts.push({
            inline_data: {
              mime_type: parsedImage.mimeType,
              data: parsedImage.base64Data,
            },
          });
        }
        const fallbackRes = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': geminiKey,
            },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ role: 'user', parts }],
            }),
          }
        );
        if (fallbackRes.ok) {
          const fallbackData = await fallbackRes.json();
          geminiText = extractTextFromGeminiPayload(fallbackData);
        }
      }

      if (geminiText) {
        const llmHexes = extractHexesFromText(geminiText);
        const mergedSwatches =
          baseResult.swatches && baseResult.swatches.length > 0
            ? baseResult.swatches
            : llmHexes.slice(0, 6);
        const extractedBlock = extractFencedCodeBlock(geminiText);
        return {
          ...baseResult,
          reply: geminiText,
          swatches: mergedSwatches,
          cssSnippet: baseResult.cssSnippet || extractedBlock || null,
          aiEngine: 'gemini',
          ...(cleanExtracted.length > 0 ? { extractedImageColors: cleanExtracted } : {}),
        };
      }
    } catch {
      // Safe fallback to Workers AI or deterministic Prizm Core
    }
  }

  // 3. Option 3: Cloudflare Workers AI Binding (env.AI)
  if (env?.AI && typeof env.AI.run === 'function') {
    try {
      const workersAiRes = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: groundingContext },
        ],
      });
      const rawText =
        typeof workersAiRes?.response === 'string'
          ? workersAiRes.response.trim()
          : typeof workersAiRes?.result?.response === 'string'
            ? workersAiRes.result.response.trim()
            : '';
      if (rawText) {
        return {
          ...baseResult,
          reply: rawText,
          aiEngine: 'workers-ai',
          ...(cleanExtracted.length > 0 ? { extractedImageColors: cleanExtracted } : {}),
        };
      }
    } catch {
      // Safe fallback to deterministic Prizm Core
    }
  }

  return fallbackResult;
}
