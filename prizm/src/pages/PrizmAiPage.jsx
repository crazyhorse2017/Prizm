import { useState } from 'react';
import { Bookmark, Bot, Copy, Layers, Pipette, Send, Sparkles, Wand2 } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.jsx';
import { apiClient } from '../utils/apiClient.js';
import {
  answerStudioAssistantMessage,
  suggestHarmoniesForBase,
  synthesizeMoodPalette,
} from '../utils/prizmIntelligence.js';
import { copyTextToClipboard } from '../utils/exportHelpers.js';

const MOOD_CHIPS = [
  'Coastal Dusk Calm',
  'Warm Analog Retro',
  'Kinetic Neon Pulse',
  'Botanical Canopy',
  'Editorial Noir & Brass',
  'Terracotta Sunset',
];

const CHAT_PROMPTS = [
  'Check WCAG contrast between #8B75C9 and #0B0F19',
  'Convert my active color to OKLCH and CMYK',
  'Build a 3-step CSS gradient from my palette',
  'Suggest a warmer coastal ocean palette',
];

export function PrizmAiPage() {
  const {
    activeColor,
    activePalette,
    setActiveColor,
    setActivePalette,
    openColorPicker,
    savePaletteToAccount,
    navigate,
    showToast,
  } = usePrizm();

  // 1. Base-Color Suggestions
  const [baseResult, setBaseResult] = useState(() => suggestHarmoniesForBase(activeColor));
  // 2. Mood Synthesizer
  const [moodPrompt, setMoodPrompt] = useState('Coastal Dusk Calm');
  const [moodResult, setMoodResult] = useState(() => synthesizeMoodPalette('Coastal Dusk Calm'));
  // 3. Multi-turn Studio Assistant
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Studio Assistant ready — synced with active color ${activeColor}. Ask for WCAG contrast audits, space conversions, CSS gradients, or custom mood palettes.`,
      swatches: activePalette,
      cssSnippet: null,
    },
  ]);

  const runBaseSuggest = async (hex = activeColor) => {
    try {
      const res = await apiClient.aiColors({ mode: 'base', baseHex: hex });
      if (res.ok && Array.isArray(res.data?.suggestions)) {
        setBaseResult(res.data);
        return;
      }
    } catch {
      // Fallback seamlessly to local deterministic engine
    }
    setBaseResult(suggestHarmoniesForBase(hex));
  };

  const runMoodSynth = async (promptText = moodPrompt) => {
    const clean = promptText.trim() || 'Coastal Dusk Calm';
    setMoodPrompt(clean);
    try {
      const res = await apiClient.aiColors({ mode: 'mood', prompt: clean });
      if (res.ok && Array.isArray(res.data?.colors)) {
        setMoodResult(res.data);
        return;
      }
    } catch {
      // Fallback seamlessly to local deterministic engine
    }
    setMoodResult(synthesizeMoodPalette(clean));
  };

  const sendAssistantMessage = async (textOverride) => {
    const content = String(textOverride ?? chatInput).trim();
    if (!content) return;
    if (!textOverride) setChatInput('');

    const nextHistory = [...messages, { role: 'user', text: content }];
    setMessages(nextHistory);

    let replyObj = null;
    try {
      const res = await apiClient.aiChat({
        message: content,
        activeColor,
        activePalette,
        history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
      });
      if (res.ok && res.data?.reply) {
        replyObj = res.data;
      }
    } catch {
      // Fallback seamlessly
    }
    if (!replyObj) {
      replyObj = answerStudioAssistantMessage({
        message: content,
        activeColor,
        activePalette,
        history: nextHistory,
      });
    }

    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: replyObj.reply,
        swatches: replyObj.swatches || [],
        cssSnippet: replyObj.cssSnippet || null,
      },
    ]);
  };

  return (
    <div className="prizm-page-enter space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)] flex items-center gap-2.5">
            <Bot className="text-[var(--accent)]" size={28} /> Prizm AI Color Intelligence
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Deterministic, zero-API-key algorithmic color reasoning — built natively for harmony, mood synthesis, and studio guidance.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Module 1: Base-Color AI Suggestions */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
                <Sparkles size={16} className="text-[var(--accent)]" /> Base-Color Suggestions
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Analyzes {baseResult.baseHex} across geometric contrast &amp; tonal spreads.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  openColorPicker(activeColor, (chosen) => {
                    setActiveColor(chosen);
                    runBaseSuggest(chosen);
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-xs text-[var(--text)] cursor-pointer"
              >
                <Pipette size={13} /> {activeColor}
              </button>
              <button
                type="button"
                onClick={() => runBaseSuggest(activeColor)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Analyze Base
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {baseResult.suggestions.map((sug) => (
              <div
                key={sug.title}
                className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--text)]">{sug.title}</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePalette(sug.colors);
                        navigate('palette-maker');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[var(--panel)] hover:bg-[var(--panel-hover)] text-[11px] font-semibold text-[var(--text)] cursor-pointer"
                    >
                      Use
                    </button>
                    <button
                      type="button"
                      onClick={() => savePaletteToAccount(sug.colors, sug.title)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
                <div className="flex h-8 rounded-xl overflow-hidden border border-[var(--border)]">
                  {sug.colors.map((c, idx) => (
                    <div
                      key={`${c}_${idx}`}
                      title={c}
                      className="flex-1"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {sug.rationale} <span className="font-mono text-[var(--text)]">{sug.wcagNote}</span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Module 2: Mood & Theme Palette Synthesizer */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
              <Wand2 size={16} className="text-[var(--accent)]" /> Mood &amp; Theme Synthesizer
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Describe an atmosphere, aesthetic, or environment to build an OKLCH-balanced UI palette.
            </p>
          </div>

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
              placeholder="e.g. calm Nordic ocean cabin..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              Synthesize
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {MOOD_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => runMoodSynth(chip)}
                className="px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-[var(--text)]">{moodResult.themeName}</div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setActivePalette(moodResult.colors);
                    navigate('design-preview');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--panel)] text-[11px] font-semibold text-[var(--text)] cursor-pointer"
                >
                  <Layers size={12} /> Preview UI
                </button>
                <button
                  type="button"
                  onClick={() => savePaletteToAccount(moodResult.colors, moodResult.themeName)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
                >
                  <Bookmark size={12} /> Save
                </button>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {moodResult.colors.map((hex, i) => (
                <button
                  key={`${hex}_${i}`}
                  type="button"
                  onClick={async () => {
                    await copyTextToClipboard(hex);
                    setActiveColor(hex);
                    showToast(`Copied ${hex} & set active`);
                  }}
                  className="rounded-xl overflow-hidden border border-[var(--border)] text-left cursor-pointer"
                >
                  <div className="h-14" style={{ backgroundColor: hex }} />
                  <div className="p-1.5 bg-[var(--surface)]">
                    <div className="font-mono text-[10px] font-bold text-[var(--text)]">{hex}</div>
                    <div className="text-[9px] text-[var(--text-secondary)] truncate">
                      {moodResult.roles?.[i] || `Role ${i + 1}`}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {moodResult.rationale}
            </p>
          </div>
        </section>
      </div>

      {/* Module 3: Multi-Turn Studio Assistant */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text)]">Studio Assistant Chat</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Context-aware helper reading your current Active Color ({activeColor}) and 5-swatch Palette.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CHAT_PROMPTS.map((cp) => (
              <button
                key={cp}
                type="button"
                onClick={() => sendAssistantMessage(cp)}
                className="px-2.5 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              >
                {cp}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 max-h-[360px] overflow-y-auto p-4 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-2xl rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-2.5 ${
                  m.role === 'user'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-medium'
                    : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]'
                }`}
              >
                <p>{m.text}</p>

                {m.cssSnippet && (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] font-mono text-[11px]">
                    <span className="truncate">{m.cssSnippet}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await copyTextToClipboard(m.cssSnippet);
                        showToast('Copied CSS snippet');
                      }}
                      className="text-[var(--accent)] shrink-0 cursor-pointer"
                    >
                      <Copy size={12} />
                    </button>
                  </div>
                )}

                {Array.isArray(m.swatches) && m.swatches.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {m.swatches.map((hex, sIdx) => (
                      <button
                        key={`${hex}_${sIdx}`}
                        type="button"
                        onClick={() => {
                          setActiveColor(hex);
                          showToast(`Active color -> ${hex}`);
                        }}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--background)] border border-[var(--border)] font-mono text-[11px] text-[var(--text)] cursor-pointer"
                      >
                        <span
                          className="w-3 h-3 rounded-sm"
                          style={{ backgroundColor: hex }}
                        />
                        {hex}
                      </button>
                    ))}
                    {m.swatches.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          setActivePalette(m.swatches);
                          navigate('palette-maker');
                        }}
                        className="px-2 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] font-semibold text-[11px] cursor-pointer"
                      >
                        Load Palette &rarr;
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendAssistantMessage();
          }}
          className="flex gap-2.5"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ask about contrast, OKLCH conversions, gradients, or harmonies..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Send size={14} /> Send
          </button>
        </form>
      </section>
    </div>
  );
}
