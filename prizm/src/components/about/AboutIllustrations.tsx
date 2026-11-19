/**
 * Illustrations for the About page. Drawn with SVG/HTML and the theme tokens, so they follow
 * light/dark mode and stay crisp at any size. Motion lives in index.css (.prizm-about-*) and is
 * switched off under prefers-reduced-motion.
 */
import type { ReactNode } from 'react';
import { Bot, Code2, Layers, Palette, Pipette, Sparkles, Terminal, Users, Wand2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const SPECTRUM = ['#FF4D6D', '#FF8A3D', '#FFD23F', '#3DDC84', '#2EC5FF', '#4E6BFF', '#9B5CFF'];

/** Hero: a glass prism splitting a beam of white light into a spectrum. */
export function PrismHero() {
  return (
    <svg viewBox="0 0 520 320" className="w-full h-auto" role="img" aria-label="A prism splitting white light into a rainbow">
      <defs>
        <linearGradient id="about-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="about-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--text)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--text)" stopOpacity="0.9" />
        </linearGradient>
        <filter id="about-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* orbit rings */}
      <g className="prizm-about-rings" stroke="var(--border)" fill="none" strokeWidth="1">
        <ellipse cx="260" cy="170" rx="230" ry="120" />
        <ellipse cx="260" cy="170" rx="170" ry="88" />
        <ellipse cx="260" cy="170" rx="110" ry="56" />
      </g>

      {/* incoming white beam */}
      <path className="prizm-about-beam" d="M 10 190 L 222 168" stroke="url(#about-beam)" strokeWidth="5" strokeLinecap="round" />

      {/* spectrum fan */}
      <g className="prizm-about-spectrum" filter="url(#about-glow)">
        {SPECTRUM.map((c, i) => (
          <path key={c} d={`M 300 166 L 512 ${86 + i * 26} L 512 ${86 + i * 26 + 22} Z`} fill={c} opacity="0.85" />
        ))}
      </g>
      <g className="prizm-about-spectrum">
        {SPECTRUM.map((c, i) => (
          <path key={c} d={`M 300 166 L 512 ${88 + i * 26} L 512 ${88 + i * 26 + 18} Z`} fill={c} opacity="0.75" />
        ))}
      </g>

      {/* prism */}
      <g className="prizm-about-prism">
        <path d="M 260 52 L 340 222 L 180 222 Z" fill="url(#about-glass)" stroke="var(--text)" strokeOpacity="0.55" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M 260 52 L 260 222" stroke="var(--text)" strokeOpacity="0.12" strokeWidth="2" />
        <path d="M 236 118 L 252 84" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* sparkles */}
      {[
        [96, 84, 0],
        [430, 258, 1.2],
        [150, 266, 2.1],
      ].map(([x, y, d]) => (
        <g key={`${x}-${y}`} className="prizm-about-twinkle" style={{ animationDelay: `${d}s` }}>
          <path d={`M ${x} ${y - 7} L ${x + 2} ${y - 2} L ${x + 7} ${y} L ${x + 2} ${y + 2} L ${x} ${y + 7} L ${x - 2} ${y + 2} L ${x - 7} ${y} L ${x - 2} ${y - 2} Z`} fill="var(--accent)" />
        </g>
      ))}
    </svg>
  );
}

/** "What is Prizm?": the tools that used to live in separate tabs, orbiting one hub. */
export function ToolHub() {
  const tools: { icon: LucideIcon; color: string; label: string }[] = [
    { icon: Palette, color: '#8B75C9', label: 'Palettes' },
    { icon: Pipette, color: '#4F9BCF', label: 'Eyedropper' },
    { icon: Code2, color: '#4F7FC9', label: 'Code' },
    { icon: Users, color: '#C9804F', label: 'Community' },
    { icon: Bot, color: '#9B7BD6', label: 'Prizm AI' },
    { icon: Terminal, color: '#3FA88A', label: 'Portal' },
    { icon: Wand2, color: '#D0716F', label: 'Create' },
    { icon: Layers, color: '#C99A4F', label: 'Harmony' },
  ];
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[360px]" role="img" aria-label="Prizm's tools gathered around one hub">
      <div className="absolute inset-[8%] rounded-full border border-dashed border-[var(--border)]" />
      <div className="absolute inset-[26%] rounded-full border border-[var(--border)]/70" />
      <div className="absolute inset-0 prizm-about-orbit">
        {tools.map((t, i) => {
          const angle = (i / tools.length) * Math.PI * 2;
          const Icon = t.icon;
          return (
            <span
              key={t.label}
              className="absolute w-12 h-12 -ml-6 -mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-md flex items-center justify-center prizm-about-counter-orbit"
              style={{ left: `${50 + 42 * Math.cos(angle)}%`, top: `${50 + 42 * Math.sin(angle)}%`, color: t.color }}
              title={t.label}
            >
              <Icon size={20} />
            </span>
          );
        })}
      </div>
      <div className="absolute inset-[34%] rounded-[28%] bg-[var(--surface)] border border-[var(--border)] shadow-xl flex flex-col items-center justify-center gap-1 prizm-about-pulse">
        <svg viewBox="0 0 40 40" className="w-10 h-10" aria-hidden="true">
          <path d="M 20 5 L 35 33 L 5 33 Z" fill="none" stroke="var(--text)" strokeWidth="2.4" strokeLinejoin="round" />
          {SPECTRUM.slice(0, 4).map((c, i) => (
            <path key={c} d={`M 22 21 L 38 ${15 + i * 4} L 38 ${17.5 + i * 4} Z`} fill={c} />
          ))}
        </svg>
        <span className="text-[11px] font-extrabold tracking-wide text-[var(--text)]">Prizm</span>
      </div>
    </div>
  );
}

const TAB_LABELS = [
  'Color picker',
  'Contrast',
  'Gradients',
  'Palettes',
  'Fonts',
  'CSS docs',
  'Icons',
  'Eyedropper',
  'Mockups',
  'Notes',
  'Image edit',
  'Snippets',
];

function BrowserFrame({ tabs, children, label }: { tabs: ReactNode; children: ReactNode; label: string }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-lg overflow-hidden" role="img" aria-label={label}>
      <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-0 bg-[var(--panel)]">
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]" />
        <div className="ml-2 flex-1 min-w-0 flex items-end gap-0.5 overflow-hidden">{tabs}</div>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

/** "How it started": a browser crowded with tool tabs, then the single Prizm tab. */
export function TabsBeforeAfter() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-4">
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)]">Before</div>
        <BrowserFrame
          label="A browser window crowded with more than ten tool tabs"
          tabs={TAB_LABELS.map((t, i) => (
            <span
              key={t}
              className="prizm-about-tab shrink min-w-0 px-1.5 py-1 rounded-t-md bg-[var(--surface)]/70 border border-b-0 border-[var(--border)] text-[8px] leading-none text-[var(--text-secondary)] truncate"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              {t}
            </span>
          ))}
        >
          <div className="grid grid-cols-3 gap-2 opacity-90">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-9 rounded-lg bg-[var(--panel)] border border-[var(--border)]/70" />
            ))}
          </div>
          <div className="mt-3 text-[11px] text-[var(--text-secondary)] text-center">12 tabs, 12 websites</div>
        </BrowserFrame>
      </div>

      <div className="flex sm:flex-col items-center justify-center gap-1 text-[var(--accent)] prizm-about-arrow" aria-hidden="true">
        <Sparkles size={18} />
        <svg viewBox="0 0 48 16" className="w-12 h-4 rotate-90 sm:rotate-0">
          <path d="M 2 8 L 42 8 M 34 2 L 44 8 L 34 14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)]">After</div>
        <BrowserFrame
          label="One browser tab with Prizm, holding every tool"
          tabs={
            <span className="px-3 py-1 rounded-t-md bg-[var(--surface)] border border-b-0 border-[var(--border)] text-[9px] leading-none font-bold text-[var(--text)]">
              ◭ Prizm Studios
            </span>
          }
        >
          <div className="grid grid-cols-3 gap-2">
            {SPECTRUM.slice(0, 6).map((c, i) => (
              <div
                key={c}
                className="h-9 rounded-lg border border-[var(--border)]/70 prizm-about-tile"
                style={{ background: `linear-gradient(135deg, ${c}55, ${c}22)`, animationDelay: `${i * 120}ms` }}
              />
            ))}
          </div>
          <div className="mt-3 text-[11px] text-[var(--text-secondary)] text-center">1 tab, every tool</div>
        </BrowserFrame>
      </div>
    </div>
  );
}

function EditorWindow({
  title,
  files,
  lines,
  tone,
}: {
  title: string;
  files: { name: string; color: string }[];
  lines: { indent: number; parts: { text: string; color?: string }[] }[];
  tone: 'old' | 'new';
}) {
  return (
    <div
      className={`rounded-2xl border bg-[var(--surface)] shadow-lg overflow-hidden ${
        tone === 'new' ? 'border-[var(--accent)]/50' : 'border-[var(--border)]'
      }`}
    >
      <div className="flex items-center justify-between px-3.5 py-2 bg-[var(--panel)] border-b border-[var(--border)]">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)]">{title}</span>
        <span className="flex gap-1">
          <span className="w-2 h-2 rounded-full bg-[var(--border)]" />
          <span className="w-2 h-2 rounded-full bg-[var(--border)]" />
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 px-3 pt-3">
        {files.map((f) => (
          <span
            key={f.name}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--background)] font-mono text-[10.5px] text-[var(--text)]"
          >
            <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: f.color }} />
            {f.name}
          </span>
        ))}
      </div>
      <pre className="m-0 px-4 py-3.5 font-mono text-[11px] leading-[1.7] text-[var(--text)] overflow-hidden">
        {lines.map((l, i) => (
          <div key={i} className="prizm-about-codeline whitespace-pre" style={{ animationDelay: `${i * 110}ms` }}>
            <span className="inline-block w-5 text-right mr-3 text-[var(--text-secondary)] select-none">{i + 1}</span>
            {' '.repeat(l.indent * 2)}
            {l.parts.map((p, j) => (
              <span key={j} style={p.color ? { color: p.color } : undefined}>
                {p.text}
              </span>
            ))}
          </div>
        ))}
      </pre>
    </div>
  );
}

/** "Development and technology": the old static stack next to Prizm's stack. */
export function StackBeforeAfter() {
  const k = 'var(--code-property)';
  const s = 'var(--code-string)';
  const n = 'var(--code-number)';
  const a = 'var(--accent-text)';
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)]">Before: earlier projects</div>
        <EditorWindow
          tone="old"
          title="Static site"
          files={[
            { name: 'index.html', color: '#E34F26' },
            { name: 'style.css', color: '#1572B6' },
            { name: 'script.js', color: '#E8C61C' },
          ]}
          lines={[
            { indent: 0, parts: [{ text: '<', color: a }, { text: 'div', color: a }, { text: ' id=', color: k }, { text: '"app"', color: s }, { text: '>', color: a }] },
            { indent: 1, parts: [{ text: '<', color: a }, { text: 'h1', color: a }, { text: '>', color: a }, { text: 'My Site' }, { text: '</h1>', color: a }] },
            { indent: 0, parts: [{ text: '</div>', color: a }] },
            { indent: 0, parts: [{ text: 'const', color: a }, { text: ' btn = ' }, { text: 'document', color: k }, { text: '.querySelector(' }, { text: "'#go'", color: s }, { text: ')' }] },
            { indent: 0, parts: [{ text: 'btn.onclick = () => ' }, { text: 'alert', color: k }, { text: '(' }, { text: "'hi'", color: s }, { text: ')' }] },
          ]}
        />
      </div>
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent-text)]">After: Prizm</div>
        <EditorWindow
          tone="new"
          title="Prizm Studios"
          files={[
            { name: 'App.tsx', color: '#61DAFB' },
            { name: 'types.ts', color: '#3178C6' },
            { name: 'vite.config.ts', color: '#A855F7' },
            { name: 'worker.ts', color: '#F38020' },
            { name: 'schema.sql', color: '#0F80CC' },
          ]}
          lines={[
            { indent: 0, parts: [{ text: 'export function', color: a }, { text: ' Palette({ colors }: ' }, { text: 'Props', color: k }, { text: ') {' }] },
            { indent: 1, parts: [{ text: 'return', color: a }, { text: ' <' }, { text: 'Swatches', color: k }, { text: ' colors={colors} />' }] },
            { indent: 0, parts: [{ text: '}' }] },
            { indent: 0, parts: [{ text: 'const', color: a }, { text: ' rows = ' }, { text: 'await', color: a }, { text: ' env.DB.prepare(' }] },
            { indent: 1, parts: [{ text: "'SELECT * FROM palettes LIMIT ?'", color: s }, { text: ').bind(' }, { text: '50', color: n }, { text: ')' }] },
          ]}
        />
      </div>
    </div>
  );
}

/** "The name": color → rainbow → prism → Prizm. */
export function NameChain() {
  const steps = [
    {
      label: 'Color',
      art: (
        <div className="grid grid-cols-2 gap-1 w-12 h-12">
          {['#FF4D6D', '#FFD23F', '#2EC5FF', '#9B5CFF'].map((c) => (
            <span key={c} className="rounded-md" style={{ backgroundColor: c }} />
          ))}
        </div>
      ),
    },
    {
      label: 'Rainbows',
      art: (
        <svg viewBox="0 0 64 40" className="w-16 h-10" aria-hidden="true">
          {SPECTRUM.map((c, i) => (
            <path key={c} d={`M ${6 + i * 2.6} 36 A ${26 - i * 2.6} ${26 - i * 2.6} 0 0 1 ${58 - i * 2.6} 36`} fill="none" stroke={c} strokeWidth="2.4" />
          ))}
        </svg>
      ),
    },
    {
      label: 'Prisms',
      art: (
        <svg viewBox="0 0 64 44" className="w-16 h-11" aria-hidden="true">
          <path d="M 2 26 L 24 22" stroke="var(--text)" strokeWidth="2" strokeLinecap="round" />
          <path d="M 26 4 L 42 38 L 10 38 Z" fill="none" stroke="var(--text)" strokeWidth="2.2" strokeLinejoin="round" />
          {SPECTRUM.slice(0, 5).map((c, i) => (
            <path key={c} d={`M 34 22 L 62 ${10 + i * 6} L 62 ${13 + i * 6} Z`} fill={c} />
          ))}
        </svg>
      ),
    },
    {
      label: 'Prizm',
      art: (
        <span className="text-2xl font-black tracking-tight prizm-about-wordmark">Prizm</span>
      ),
    },
  ];
  return (
    <ol className="flex flex-wrap items-center justify-center gap-2 sm:gap-3" aria-label="Color led to rainbows, rainbows to prisms, prisms to Prizm">
      {steps.map((st, i) => (
        <li key={st.label} className="flex items-center gap-2 sm:gap-3">
          <div className="flex flex-col items-center gap-2 prizm-about-step" style={{ animationDelay: `${i * 180}ms` }}>
            <div className="w-24 h-20 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-md flex items-center justify-center">
              {st.art}
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-secondary)]">{st.label}</span>
          </div>
          {i < steps.length - 1 ? (
            <svg viewBox="0 0 24 12" className="w-6 h-3 mb-6 text-[var(--text-secondary)]" aria-hidden="true">
              <path d="M 1 6 L 20 6 M 15 1 L 21 6 L 15 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/** "What's ahead": a winding road with milestones fading into the distance. */
export function RoadAhead() {
  const stops: [number, number, string][] = [
    [60, 196, 'Today'],
    [190, 132, 'More tools'],
    [330, 150, 'Community'],
    [452, 70, 'What’s next'],
  ];
  return (
    <svg viewBox="0 0 520 240" className="w-full h-auto" role="img" aria-label="A winding road with milestones ahead">
      <defs>
        <linearGradient id="about-road" x1="0" y1="0" x2="1" y2="0">
          {SPECTRUM.map((c, i) => (
            <stop key={c} offset={i / (SPECTRUM.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <path
        d="M 20 220 C 110 210, 120 120, 200 132 S 300 190, 340 150 S 420 60, 500 52"
        fill="none"
        stroke="var(--border)"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        className="prizm-about-road"
        d="M 20 220 C 110 210, 120 120, 200 132 S 300 190, 340 150 S 420 60, 500 52"
        fill="none"
        stroke="url(#about-road)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="10 12"
      />
      {stops.map(([x, y, label], i) => (
        <g key={label} className="prizm-about-milestone" style={{ animationDelay: `${i * 220}ms` }}>
          <circle cx={x} cy={y} r="11" fill="var(--surface)" stroke={SPECTRUM[i * 2]} strokeWidth="4" />
          <text x={x} y={y - 22} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)">
            {label}
          </text>
        </g>
      ))}
    </svg>
  );
}
