import React, { useState } from 'react';
import {
  BookmarkPlus,
  Compass,
  Copy,
  Pipette,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePrizm } from '../context/PrizmContext';
import { getRecommendedTextColor, normalizeHex } from '../utils/colorMath';

interface HarmonySuggestion {
  hex: string;
  name: string;
  reason: string;
}

interface HarmonyAiResult {
  baseColor: string;
  summary: string;
  complementary: HarmonySuggestion[];
  analogous: HarmonySuggestion[];
  triadic: HarmonySuggestion[];
  source?: string;
}

interface MoodPaletteResult {
  title: string;
  rationale: string;
  colors: Array<{ hex: string; name: string; role: string }>;
  source?: string;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const MOOD_CHIPS = ['Calm', 'Energetic', 'Retro', 'Botanical', 'Editorial Luxury', 'Nordic Mist'];

export const PrizmAiPage: React.FC = () => {
  const {
    activeColor,
    activePalette,
    activePage,
    openColorPicker,
    openInExplorer,
    openPaletteInPage,
    saveColor,
    savePalette,
    copyText,
    showToast,
  } = usePrizm();

  // AI Color Suggestion state
  const [baseColor, setBaseColor] = useState(activeColor);
  const [harmonyLoading, setHarmonyLoading] = useState(false);
  const [harmonyResult, setHarmonyResult] = useState<HarmonyAiResult | null>(null);

  const [moodPrompt, setMoodPrompt] = useState('calm');
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodResult, setMoodResult] = useState<MoodPaletteResult | null>(null);

  // Context-Aware Gemini Chatbot state
  const [chatHistory, setChatHistory] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      content: `Hello! I'm the Prizm Color & Design Assistant. I can see your active color (${activeColor}) and active palette, remember our multi-turn conversation, troubleshoot WCAG contrast issues, and help you craft CSS gradients or palettes.`,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const runHarmonySuggestions = async (targetHex = baseColor) => {
    setHarmonyLoading(true);
    try {
      const res = await fetch('/api/ai-colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'harmonies', baseColor: targetHex }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate suggestions');
      setHarmonyResult(data as HarmonyAiResult);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Suggestion failed', 'danger');
    } finally {
      setHarmonyLoading(false);
    }
  };

  const runMoodGeneration = async (promptOverride?: string) => {
    const mood = (promptOverride ?? moodPrompt).trim();
    if (!mood) {
      showToast('Enter a mood or theme first', 'warning');
      return;
    }
    setMoodLoading(true);
    try {
      const res = await fetch('/api/ai-colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'mood', mood }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate mood palette');
      setMoodResult(data as MoodPaletteResult);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Mood generation failed', 'danger');
    } finally {
      setMoodLoading(false);
    }
  };

  const sendChatMessage = async (overrideText?: string) => {
    const text = (overrideText ?? chatInput).trim();
    if (!text || chatLoading) return;

    const nextHistory: ChatTurn[] = [...chatHistory, { role: 'user', content: text }];
    setChatHistory(nextHistory);
    if (!overrideText) setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory,
          context: {
            activeColor,
            activePalette,
            activePage,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chat request failed');
      setChatHistory((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      setChatHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to reach Gemini right now.',
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const renderSuggestionGroup = (title: string, items: HarmonySuggestion[]) => (
    <div className="space-y-2">
      <div className="text-xs font-semibold text-[var(--text)]">{title}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {items.map((item, idx) => {
          const hex = normalizeHex(item.hex);
          return (
            <div
              key={`${title}-${hex}-${idx}`}
              className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--border)] flex items-start gap-3"
            >
              <button
                type="button"
                onClick={() => openInExplorer(hex)}
                title={`Explore ${hex}`}
                className="w-10 h-10 rounded-lg border border-[var(--border)] shrink-0 cursor-pointer"
                style={{ backgroundColor: hex }}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text)] truncate">
                    {item.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(hex, 'HEX')}
                    className="font-mono text-[11px] text-[var(--accent)] hover:underline cursor-pointer shrink-0"
                  >
                    {hex}
                  </button>
                </div>
                <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                  {item.reason}
                </p>
                <div className="flex items-center gap-3 pt-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => saveColor(hex, item.name)}
                    className="text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => openInExplorer(hex)}
                    className="text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                  >
                    Explore
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text)]">
          Prizm AI &amp; Studio Assistant
        </h1>
        <p className="text-xs text-[var(--text-secondary)]">
          AI-powered color harmonies, mood/theme palette synthesis, and a context-aware Gemini assistant
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: AI Color Suggestions + Mood Palette Generator */}
        <div className="xl:col-span-7 space-y-6">
          {/* Base Color AI Harmonies */}
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                  AI Color Suggestions
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Generate complementary, analogous, and triadic pairings from a base color
                </p>
              </div>
              <button
                type="button"
                onClick={() => runHarmonySuggestions(baseColor)}
                disabled={harmonyLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap self-start sm:self-auto"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                <Sparkles size={14} />
                <span>{harmonyLoading ? 'Analyzing...' : 'Suggest Harmonies'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  openColorPicker(
                    baseColor,
                    (hex) => {
                      setBaseColor(hex);
                    },
                    'Select AI Base Color'
                  )
                }
                className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] cursor-pointer"
              >
                <span
                  className="w-6 h-6 rounded-md border border-[var(--border)]"
                  style={{ backgroundColor: baseColor }}
                />
                <span className="font-mono text-sm font-semibold text-[var(--text)]">
                  {baseColor}
                </span>
                <Pipette size={14} className="text-[var(--text-secondary)]" />
              </button>
              <span className="text-xs text-[var(--text-secondary)]">
                Selected base color for complementary, analogous &amp; triadic synthesis
              </span>
            </div>

            {harmonyResult && (
              <div className="space-y-4 pt-2 border-t border-[var(--border)]">
                <p className="text-xs text-[var(--text-secondary)]">{harmonyResult.summary}</p>
                {renderSuggestionGroup('Complementary', harmonyResult.complementary)}
                {renderSuggestionGroup('Analogous', harmonyResult.analogous)}
                {renderSuggestionGroup('Triadic', harmonyResult.triadic)}
              </div>
            )}
          </section>

          {/* Mood / Theme Palette Generator */}
          <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text)]">
                Mood &amp; Theme Palette Generator
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Describe a mood, era, or visual theme (e.g., calm, energetic, retro) to synthesize a 5-color palette
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MOOD_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setMoodPrompt(chip);
                    runMoodGeneration(chip);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text)] cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runMoodGeneration();
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={moodPrompt}
                onChange={(e) => setMoodPrompt(e.target.value)}
                placeholder="e.g., calm coastal dusk, retro 70s poster, energetic neon..."
                aria-label="Mood or theme prompt"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none text-sm text-[var(--text)]"
              />
              <button
                type="submit"
                disabled={moodLoading}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                {moodLoading ? 'Generating...' : 'Generate Palette'}
              </button>
            </form>

            {moodResult && (
              <div className="space-y-4 pt-3 border-t border-[var(--border)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[var(--text)]">
                      {moodResult.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">{moodResult.rationale}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openPaletteInPage(
                          moodResult.colors.map((c) => normalizeHex(c.hex)),
                          'design-preview'
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-xs font-medium text-[var(--text)] cursor-pointer"
                    >
                      Preview UI
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        savePalette(
                          moodResult.title,
                          moodResult.colors.map((c) => normalizeHex(c.hex)),
                          `AI: ${moodPrompt}`
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                    >
                      <BookmarkPlus size={13} />
                      <span>Save</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                  {moodResult.colors.map((c, idx) => {
                    const hex = normalizeHex(c.hex);
                    return (
                      <div
                        key={`${hex}-${idx}`}
                        className="rounded-xl border border-[var(--border)] overflow-hidden bg-[var(--panel)]"
                      >
                        <button
                          type="button"
                          onClick={() => copyText(hex, 'HEX')}
                          className="w-full h-20 p-2.5 flex flex-col justify-end text-left cursor-pointer"
                          style={{ backgroundColor: hex, color: getRecommendedTextColor(hex) }}
                        >
                          <span className="font-mono text-xs font-bold">{hex}</span>
                        </button>
                        <div className="p-2 space-y-0.5">
                          <div className="text-[11px] font-semibold text-[var(--text)] truncate">
                            {c.name}
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)] truncate">
                            {c.role}
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <button
                              type="button"
                              onClick={() => copyText(hex, 'HEX')}
                              aria-label={`Copy ${hex}`}
                              className="text-[10px] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                            >
                              <Copy size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => openInExplorer(hex)}
                              aria-label={`Explore ${hex}`}
                              className="text-[10px] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                            >
                              <Compass size={11} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right: Context-Aware Gemini Chatbot */}
        <section className="xl:col-span-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex flex-col h-[680px]">
          <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text)]">
                Gemini Color Assistant
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Context: {activeColor} · Multi-turn memory enabled
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setChatHistory([
                  {
                    role: 'assistant',
                    content: `Conversation cleared. Ready to assist with your active color ${activeColor}.`,
                  },
                ])
              }
              aria-label="Clear chat conversation"
              className="p-2 rounded-lg bg-[var(--panel)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {chatHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'text-[var(--accent-contrast)]'
                      : 'bg-[var(--panel)] border border-[var(--border)] text-[var(--text)]'
                  }`}
                  style={msg.role === 'user' ? { backgroundColor: 'var(--accent)' } : undefined}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="text-xs text-[var(--text-secondary)]">Thinking...</div>
            )}
          </div>

          <div className="px-4 py-2 border-t border-[var(--border)] flex flex-wrap gap-1.5">
            {[
              `Check WCAG pairings for ${activeColor}`,
              'Suggest a 3-step gradient for a dark card',
              'Troubleshoot low text contrast',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendChatMessage(q)}
                className="px-2.5 py-1 rounded-lg bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendChatMessage();
            }}
            className="p-4 border-t border-[var(--border)] flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about harmonies, contrast, CSS, or your palette..."
              aria-label="Message Prizm Gemini assistant"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--panel)] border border-[var(--border)] focus:border-[var(--accent)] focus:outline-none text-xs text-[var(--text)]"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              aria-label="Send message"
              className="p-2.5 rounded-xl cursor-pointer disabled:opacity-45"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Send size={15} />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
