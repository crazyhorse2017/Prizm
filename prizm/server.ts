import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  buildDeterministicMoodSuggestion,
  sanitizeMoodSuggestionResponse,
} from './src/utils/harmonyAi';
import { normalizeHex } from './src/utils/colorMath';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildProceduralSvgAvatar(prompt: string, accentHex = '#8B75C9'): string {
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = ((hash << 5) - hash + prompt.charCodeAt(i)) | 0;
  }
  const hue1 = Math.abs(hash) % 360;
  const hue2 = (hue1 + 55) % 360;
  const hue3 = (hue1 + 185) % 360;
  const c1 = `hsl(${hue1}, 72%, 58%)`;
  const c2 = `hsl(${hue2}, 78%, 62%)`;
  const c3 = `hsl(${hue3}, 68%, 54%)`;
  const rot = Math.abs(hash >> 4) % 90;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B0F19"/>
      <stop offset="100%" stop-color="#181F2E"/>
    </linearGradient>
    <linearGradient id="prism" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="50%" stop-color="${c2}"/>
      <stop offset="100%" stop-color="${accentHex}"/>
    </linearGradient>
    <linearGradient id="beam" x1="0%" y1="50%" x2="100%" y2="50%">
      <stop offset="0%" stop-color="${c3}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${c1}" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" fill="url(#bg)"/>
  <circle cx="128" cy="128" r="92" fill="none" stroke="${c2}" stroke-opacity="0.25" stroke-width="2"/>
  <g transform="rotate(${rot} 128 128)">
    <polygon points="128,42 204,186 52,186" fill="url(#prism)" fill-opacity="0.88"/>
    <polygon points="128,74 178,172 78,172" fill="#0B0F19" fill-opacity="0.38"/>
    <rect x="24" y="118" width="208" height="20" rx="10" fill="url(#beam)"/>
  </g>
  <circle cx="128" cy="128" r="22" fill="${c3}" fill-opacity="0.9"/>
</svg>`;
}

function hslToHexServer(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.min(100, Math.max(0, s)) / 100;
  const ln = Math.min(100, Math.max(0, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r1 = 0, g1 = 0, b1 = 0;
  if (hn < 60) { r1 = c; g1 = x; }
  else if (hn < 120) { r1 = x; g1 = c; }
  else if (hn < 180) { g1 = c; b1 = x; }
  else if (hn < 240) { g1 = x; b1 = c; }
  else if (hn < 300) { r1 = x; b1 = c; }
  else { r1 = c; b1 = x; }
  const toHex = (v: number) =>
    Math.round((v + m) * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

function hexToHslServer(hex: string): { h: number; s: number; l: number } {
  const cleaned = hex.replace(/^#/, '');
  const num = parseInt(cleaned, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function deterministicHarmonySuggestions(baseColor: string) {
  const { h, s, l } = hexToHslServer(baseColor);
  return {
    baseColor,
    complementary: [
      {
        hex: hslToHexServer(h + 180, s, l),
        name: 'Opposite Complement',
        reason: '180° opposite on the chromatic wheel for maximum hue contrast.',
      },
    ],
    analogous: [
      {
        hex: hslToHexServer(h - 30, s, l),
        name: 'Warm-Side Analogous',
        reason: '-30° neighboring hue for cohesive, low-tension transitions.',
      },
      {
        hex: hslToHexServer(h + 30, s, l),
        name: 'Cool-Side Analogous',
        reason: '+30° neighboring hue extending the primary spectrum smoothly.',
      },
    ],
    triadic: [
      {
        hex: hslToHexServer(h + 120, s, l),
        name: 'Primary Triad Step',
        reason: '+120° equilateral balance providing energetic secondary contrast.',
      },
      {
        hex: hslToHexServer(h + 240, s, l),
        name: 'Counter Triad Step',
        reason: '+240° equilateral balance completing the three-point spectrum.',
      },
    ],
    summary: `Mathematical harmony synthesis anchored to ${baseColor} (${h}° hue).`,
  };
}

function deterministicMoodPalette(mood: string) {
  const m = mood.toLowerCase();
  if (m.includes('calm') || m.includes('serene') || m.includes('ocean')) {
    return {
      title: 'Calm Atmospheric Mist',
      rationale: 'Cool, desaturated slate-blues and soft seafoam accents reduce visual arousal and create spacious readability.',
      colors: [
        { hex: '#0F172A', name: 'Deep Tide', role: 'Background' },
        { hex: '#334155', name: 'Harbor Slate', role: 'Surface' },
        { hex: '#75A9D6', name: 'Cerulean Mist', role: 'Primary Accent' },
        { hex: '#65BFA5', name: 'Seafoam Calm', role: 'Secondary Accent' },
        { hex: '#E2E8F0', name: 'Cloud Linen', role: 'Text / Highlight' },
      ],
    };
  }
  if (m.includes('energ') || m.includes('vibrant') || m.includes('bold')) {
    return {
      title: 'Kinetic Prism Pulse',
      rationale: 'High-chroma coral, electric cyan, and radiant amber paired against deep obsidian for unmistakable focal hierarchy.',
      colors: [
        { hex: '#0B0F19', name: 'Obsidian Stage', role: 'Background' },
        { hex: '#FF4D6D', name: 'Kinetic Crimson', role: 'Primary Accent' },
        { hex: '#F59E0B', name: 'Solar Amber', role: 'Secondary Accent' },
        { hex: '#16A8D9', name: 'Electric Cyan', role: 'Interactive Focus' },
        { hex: '#F8FAFC', name: 'Crisp Chalk', role: 'Text / Highlight' },
      ],
    };
  }
  if (m.includes('retro') || m.includes('vintage') || m.includes('70s')) {
    return {
      title: 'Analog 1974 Print',
      rationale: 'Warm burnt terracotta, mustard ochre, avocado sage, and cream parchment inspired by mid-century offset lithography.',
      colors: [
        { hex: '#2B2118', name: 'Espresso Ink', role: 'Background' },
        { hex: '#C85A32', name: 'Burnt Terracotta', role: 'Primary Accent' },
        { hex: '#D6A85F', name: 'Mustard Ochre', role: 'Secondary Accent' },
        { hex: '#6B8E6E', name: 'Avocado Sage', role: 'Support Tone' },
        { hex: '#F5EAD8', name: 'Warm Parchment', role: 'Text / Surface' },
      ],
    };
  }

  let hash = 0;
  for (let i = 0; i < mood.length; i++) {
    hash = ((hash << 5) - hash + mood.charCodeAt(i)) | 0;
  }
  const baseHue = Math.abs(hash) % 360;
  return {
    title: `${mood.slice(0, 24) || 'Custom'} Spectrum`,
    rationale: `Balanced five-step palette anchored at ${baseHue}° with clear dark/light contrast separation.`,
    colors: [
      { hex: hslToHexServer(baseHue, 26, 11), name: 'Deep Foundation', role: 'Background' },
      { hex: hslToHexServer(baseHue + 12, 34, 22), name: 'Structural Tone', role: 'Surface' },
      { hex: hslToHexServer(baseHue, 74, 58), name: 'Focal Hue', role: 'Primary Accent' },
      { hex: hslToHexServer(baseHue + 145, 62, 56), name: 'Contrast Counterpoint', role: 'Secondary Accent' },
      { hex: hslToHexServer(baseHue, 18, 92), name: 'Luminous Ink', role: 'Text / Highlight' },
    ],
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'prizm' });
  });

  const FALLBACK_TRENDING_PALETTES = [
    {
      id: 'trend-1',
      name: 'Nordic Nocturne',
      community: 'Dribbble',
      trendTag: 'Dark UI & Glass',
      description: 'Deep twilight navy paired with electric periwinkle and crisp seafoam highlights seen across SaaS dashboards.',
      colors: ['#0B0F19', '#1E293B', '#8B75C9', '#65BFA5', '#F1F5F9'],
    },
    {
      id: 'trend-2',
      name: 'Terracotta Editorial',
      community: 'Behance',
      trendTag: 'Warm Minimalism',
      description: 'Earthy clay, bone parchment, and forest ink dominating modern brand identity and portfolio case studies.',
      colors: ['#FAF6F0', '#E58B72', '#C2593F', '#354F52', '#1C1917'],
    },
    {
      id: 'trend-3',
      name: 'Kinetic Acid Signal',
      community: 'Dribbble',
      trendTag: 'Neo-Brutalist Web',
      description: 'High-contrast obsidian paired with electric lime-mint and cobalt blue for bold interactive typography.',
      colors: ['#0F172A', '#3B82F6', '#22C55E', '#D9F99D', '#FFFFFF'],
    },
    {
      id: 'trend-4',
      name: 'Luminous Botanical',
      community: 'Behance',
      trendTag: 'Organic Tech',
      description: 'Soft sage, warm ochre gold, and slate charcoal blending hardware industrial design with wellness UI.',
      colors: ['#181F2E', '#65BFA5', '#D6A85F', '#CBD5E1', '#F8FAFC'],
    },
  ];

  let trendingCache: { timestamp: number; palettes: typeof FALLBACK_TRENDING_PALETTES; source: 'gemini' | 'curated' } | null = null;

  app.get('/api/trending-palettes', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const focus = typeof req.query.community === 'string' && req.query.community !== 'All' ? req.query.community : 'Dribbble and Behance';

    if (!forceRefresh && trendingCache && Date.now() - trendingCache.timestamp < 15 * 60 * 1000 && focus === 'Dribbble and Behance') {
      res.json({ palettes: trendingCache.palettes, source: trendingCache.source, cached: true });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      const filtered = focus === 'Dribbble and Behance'
        ? FALLBACK_TRENDING_PALETTES
        : FALLBACK_TRENDING_PALETTES.filter((p) => p.community.toLowerCase() === focus.toLowerCase());
      res.json({ palettes: filtered.length > 0 ? filtered : FALLBACK_TRENDING_PALETTES, source: 'curated' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate 4 current trending 5-color UI and brand design palettes inspired by popular color trends on ${focus} design communities. Each palette must have a creative name, community ("Dribbble" or "Behance"), short trendTag (2-3 words), concise 1-sentence description, and exactly 5 valid uppercase #RRGGBB hex codes.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              palettes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    community: { type: Type.STRING },
                    trendTag: { type: Type.STRING },
                    description: { type: Type.STRING },
                    colors: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      const rawList = Array.isArray(parsed.palettes) ? parsed.palettes : [];
      const cleaned = rawList
        .slice(0, 6)
        .map((p: { name?: string; community?: string; trendTag?: string; description?: string; colors?: string[] }, idx: number) => ({
          id: `gemini-trend-${Date.now()}-${idx}`,
          name: String(p.name || `Studio Trend ${idx + 1}`),
          community: String(p.community || 'Dribbble'),
          trendTag: String(p.trendTag || 'Modern UI'),
          description: String(p.description || 'Contemporary community color composition.'),
          colors: Array.isArray(p.colors)
            ? p.colors
                .filter((c) => /^#[0-9A-Fa-f]{6}$/.test(String(c).trim()))
                .slice(0, 5)
                .map((c) => String(c).trim().toUpperCase())
            : [],
        }))
        .filter((p: { colors: string[] }) => p.colors.length >= 4);

      if (cleaned.length > 0) {
        if (focus === 'Dribbble and Behance') {
          trendingCache = { timestamp: Date.now(), palettes: cleaned, source: 'gemini' };
        }
        res.json({ palettes: cleaned, source: 'gemini' });
        return;
      }
      res.json({ palettes: FALLBACK_TRENDING_PALETTES, source: 'curated' });
    } catch {
      res.json({ palettes: FALLBACK_TRENDING_PALETTES, source: 'curated' });
    }
  });

  app.post('/api/generate-avatar', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const accent = typeof req.body?.accent === 'string' ? req.body.accent.trim() : '#8B75C9';

    if (!prompt) {
      res.status(400).json({ error: 'Please provide an avatar description prompt.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      const svg = buildProceduralSvgAvatar(prompt, accent);
      const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
      res.json({ dataUrl, source: 'procedural' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a clean, vibrant, self-contained 256x256 geometric SVG avatar artwork inspired by: "${prompt}".
Rules:
- Return ONLY raw <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">...</svg> markup.
- No markdown fences, no scripts, no external URLs or images.
- Use rich gradients, crisp geometric shapes, and optical color harmonies incorporating ${accent}.`,
      });

      const raw = (response.text ?? '').trim();
      const svgMatch = raw.match(/<svg[\s\S]*<\/svg>/i);
      if (svgMatch) {
        const sanitized = svgMatch[0].replace(/<script[\s\S]*?<\/script>/gi, '');
        const dataUrl = `data:image/svg+xml;base64,${Buffer.from(sanitized).toString('base64')}`;
        res.json({ dataUrl, source: 'gemini' });
        return;
      }

      const fallbackSvg = buildProceduralSvgAvatar(prompt, accent);
      const dataUrl = `data:image/svg+xml;base64,${Buffer.from(fallbackSvg).toString('base64')}`;
      res.json({ dataUrl, source: 'procedural' });
    } catch {
      const fallbackSvg = buildProceduralSvgAvatar(prompt, accent);
      const dataUrl = `data:image/svg+xml;base64,${Buffer.from(fallbackSvg).toString('base64')}`;
      res.json({ dataUrl, source: 'procedural' });
    }
  });

  app.post('/api/ai-colors', async (req, res) => {
    const mode = req.body?.mode === 'mood' ? 'mood' : 'harmonies';
    const baseColor = typeof req.body?.baseColor === 'string' ? req.body.baseColor.trim() : '#8B75C9';
    const mood = typeof req.body?.mood === 'string' ? req.body.mood.trim() : '';

    if (mode === 'mood' && !mood) {
      res.status(400).json({ error: 'Please enter a mood or theme prompt.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      if (mode === 'harmonies') {
        res.json({ ...deterministicHarmonySuggestions(baseColor), source: 'math' });
      } else {
        res.json({ ...deterministicMoodPalette(mood), source: 'math' });
      }
      return;
    }

    try {
      if (mode === 'harmonies') {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Given the base HEX color ${baseColor}, suggest refined, perceptually balanced complementary (1 color), analogous (2 colors), and triadic (2 colors) hex codes with evocative pigment names and concise color-theory reasons.`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                baseColor: { type: Type.STRING },
                summary: { type: Type.STRING },
                complementary: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      hex: { type: Type.STRING },
                      name: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                  },
                },
                analogous: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      hex: { type: Type.STRING },
                      name: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                  },
                },
                triadic: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      hex: { type: Type.STRING },
                      name: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? '{}').trim());
        res.json({ ...parsed, source: 'gemini' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a cohesive 5-color UI and editorial palette for the mood or theme: "${mood}". Include valid 6-digit uppercase HEX codes, pigment names, UI roles (e.g. Background, Surface, Primary Accent, Secondary Accent, Text), and a concise rationale.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              rationale: { type: Type.STRING },
              colors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    hex: { type: Type.STRING },
                    name: { type: Type.STRING },
                    role: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ ...parsed, source: 'gemini' });
    } catch {
      if (mode === 'harmonies') {
        res.json({ ...deterministicHarmonySuggestions(baseColor), source: 'math' });
      } else {
        res.json({ ...deterministicMoodPalette(mood), source: 'math' });
      }
    }
  });

  app.post('/api/harmony-mood-suggestion', async (req, res) => {
    const baseColor = normalizeHex(
      typeof req.body?.baseColor === 'string' ? req.body.baseColor : '#8B75C9'
    );
    const mood =
      typeof req.body?.mood === 'string' && req.body.mood.trim()
        ? req.body.mood.trim().slice(0, 120)
        : 'Corporate Tech';

    const ai = getGeminiClient();
    if (!ai) {
      res.json(buildDeterministicMoodSuggestion(baseColor, mood));
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze current UI, product, and brand design trends and create a 5-color mood-based palette anchored around the chosen base color ${baseColor} for the mood/theme "${mood}".
Requirements:
- Include ${baseColor} (or a direct tint/anchor role for it) as one of the 5 colors so the palette harmonizes seamlessly with the user's chosen base color.
- Suggest the closest classical color-wheel harmony type ("monochromatic", "analogous", "complementary", "split-complementary", "triadic", or "tetradic") that fits this mood and trend direction.
- Provide a concise trendInsight explaining how current design systems apply this mood with ${baseColor}.
- Provide 5 colors with uppercase #RRGGBB hex codes, evocative names, UI roles (e.g. Canvas Surface, Card, Base Anchor, Secondary Accent, Primary Text), and short pairing reasons.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              moodTitle: { type: Type.STRING },
              trendInsight: { type: Type.STRING },
              recommendedHarmony: { type: Type.STRING },
              colors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    hex: { type: Type.STRING },
                    name: { type: Type.STRING },
                    role: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(sanitizeMoodSuggestionResponse(parsed, baseColor, mood, 'gemini'));
    } catch {
      res.json(buildDeterministicMoodSuggestion(baseColor, mood));
    }
  });

  app.post('/api/chat', async (req, res) => {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const context = req.body?.context ?? {};

    if (messages.length === 0) {
      res.status(400).json({ error: 'Message history is required.' });
      return;
    }

    const activeColor = typeof context.activeColor === 'string' ? context.activeColor : '#8B75C9';
    const activePage = typeof context.activePage === 'string' ? context.activePage : 'explorer';
    const activePalette = Array.isArray(context.activePalette) ? context.activePalette.join(', ') : '';

    const ai = getGeminiClient();
    const lastUserMessage = messages[messages.length - 1]?.content ?? '';

    if (!ai) {
      res.json({
        reply: `I'm tracking your current Prizm workspace on "${activePage}" with active color ${activeColor}${activePalette ? ` (palette: ${activePalette})` : ''}. Because GEMINI_API_KEY is not configured on the server yet, live Gemini responses are paused—meanwhile you can inspect ${activeColor} in Color Explorer, test WCAG contrast, or use the mathematical AI Color Suggestions right below.`,
        source: 'offline',
      });
      return;
    }

    try {
      const systemInstruction = `You are Prizm Assistant, a context-aware color theory, accessibility (WCAG), CSS gradient, palette design, and Prizm workflow support agent.
Current user workspace context:
- Active page: ${activePage}
- Active color: ${activeColor}
- Active palette: ${activePalette || 'None'}
Remember prior turns in this conversation. Give clear, concise, practical guidance referencing the user's actual colors, contrast ratios, color spaces (HEX, RGB, HSL, HWB, OKLCH, CMYK), or Prizm tools (Color Explorer, Color Mixer, Gradient Generator, Contrast Checker, Palette Maker, CSS Generator). Include valid #RRGGBB hex codes whenever recommending colors.`;

      const history = messages.slice(0, -1).map((m: { role: string; content: string }) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '') }],
      }));

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history,
        config: {
          systemInstruction,
        },
      });

      const response = await chat.sendMessage({ message: String(lastUserMessage) });
      res.json({
        reply: (response.text ?? 'I could not generate a response right now.').trim(),
        source: 'gemini',
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to reach Gemini API.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Prizm server running on http://localhost:${PORT}`);
  });
}

startServer();
