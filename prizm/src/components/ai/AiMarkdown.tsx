import { useState } from 'react';
import type { ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyTextToClipboard } from '../../utils/exportHelpers.ts';

/**
 * Small, safe Markdown renderer for Prizm AI replies (no HTML injection: everything becomes React
 * elements). Supports paragraphs, ### headings, bullet and numbered lists, **bold**, `inline code`,
 * fenced code blocks with a copy button, and turns #RRGGBB colors into clickable swatch chips.
 */
export function AiMarkdown({
  text,
  onColorClick,
}: {
  text: string;
  onColorClick?: (hex: string) => void;
}) {
  const segments = splitFences(String(text || ''));
  return (
    <div className="space-y-3 text-[13.5px] leading-relaxed text-[var(--text)] select-text">
      {segments.map((seg, i) =>
        seg.kind === 'code' ? (
          <CodeBlock key={i} code={seg.text} lang={seg.lang} />
        ) : (
          <TextBlocks key={i} text={seg.text} onColorClick={onColorClick} />
        )
      )}
    </div>
  );
}

type Segment = { kind: 'text'; text: string } | { kind: 'code'; text: string; lang: string };

function splitFences(src: string): Segment[] {
  const out: Segment[] = [];
  const re = /```([\w+-]*)[^\n]*\n([\s\S]*?)(?:```|$)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push({ kind: 'text', text: src.slice(last, m.index) });
    out.push({ kind: 'code', lang: m[1] || '', text: m[2].replace(/\n+$/, '') });
    last = re.lastIndex;
  }
  if (last < src.length) out.push({ kind: 'text', text: src.slice(last) });
  return out.filter((s) => s.text.trim() !== '' || s.kind === 'code');
}

function TextBlocks({ text, onColorClick }: { text: string; onColorClick?: (hex: string) => void }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flushPara = () => {
    if (para.length) {
      blocks.push(
        <p key={blocks.length} className="whitespace-pre-wrap">
          {renderInline(para.join('\n'), onColorClick)}
        </p>
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      const Tag = list.ordered ? 'ol' : 'ul';
      blocks.push(
        <Tag
          key={blocks.length}
          className={`${list.ordered ? 'list-decimal' : 'list-disc'} pl-5 space-y-1 marker:text-[var(--text-secondary)]`}
        >
          {list.items.map((item, i) => (
            <li key={i}>{renderInline(item, onColorClick)}</li>
          ))}
        </Tag>
      );
      list = null;
    }
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const heading = /^#{1,4}\s+(.*)$/.exec(line);
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (!line.trim()) {
      flushPara();
      flushList();
    } else if (heading) {
      flushPara();
      flushList();
      blocks.push(
        <h4 key={blocks.length} className="text-sm font-bold text-[var(--text)] pt-1">
          {renderInline(heading[1], onColorClick)}
        </h4>
      );
    } else if (bullet || numbered) {
      flushPara();
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { ordered, items: [] };
      }
      list.items.push(((bullet || numbered) as RegExpExecArray)[1]);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return <>{blocks}</>;
}

function renderInline(src: string, onColorClick?: (hex: string) => void): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(#[0-9A-Fa-f]{6}\b)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push(src.slice(last, m.index));
    if (m[1]) {
      out.push(
        <code key={k++} className="px-1.5 py-0.5 rounded-md bg-[var(--panel)] border border-[var(--border)] font-mono text-[12px]">
          {m[1].slice(1, -1)}
        </code>
      );
    } else if (m[2]) {
      out.push(
        <strong key={k++} className="font-semibold">
          {m[2].slice(2, -2)}
        </strong>
      );
    } else if (m[3]) {
      const hex = m[3].toUpperCase();
      out.push(
        <button
          key={k++}
          type="button"
          onClick={() => onColorClick?.(hex)}
          title={`Copy ${hex}`}
          className="inline-flex items-center gap-1 align-baseline px-1.5 py-px rounded-md bg-[var(--panel)] border border-[var(--border)] hover:border-[var(--accent)] font-mono text-[12px] cursor-pointer"
        >
          <span className="w-2.5 h-2.5 rounded-sm border border-white/20" style={{ backgroundColor: hex }} />
          {hex}
        </button>
      );
    }
    last = re.lastIndex;
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--border)] bg-[var(--panel)] prizm-ui-noselect">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          {lang || 'code'}
        </span>
        <button
          type="button"
          onClick={async () => {
            await copyTextToClipboard(code);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1400);
          }}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-3 font-mono text-[12px] leading-relaxed overflow-x-auto select-text">
        <code>{code}</code>
      </pre>
    </div>
  );
}
