import type { ReactNode } from 'react';

/**
 * Safe Markdown for text edited in Pages CMS (content/*.json, content/updates/*.md).
 * Everything becomes React elements; raw HTML is shown as text, never injected.
 *
 * Blocks: paragraphs (blank-line separated), "- " / "* " bullet lists, "1. " numbered lists,
 * and "## " / "### " headings (rendered as h3, since the pages own the h1 and h2s).
 * Inline: **bold**, *italic* / _italic_, `code`, [links](url), backslash escapes, and a line ending
 * in a backslash or two spaces as a line break (how the CMS editor writes Shift+Enter).
 * Links: http(s), mailto:, tel:, site paths (/...) and anchors (#...); anything else renders as text.
 */

const LINK_CLASS = 'font-medium text-[var(--accent-text)] underline underline-offset-2';

interface MarkdownProps {
  text: string | null | undefined;
  /** Class on each <a>; defaults to the accent underline used across the document pages. */
  linkClassName?: string;
}

/** Block Markdown: paragraphs, lists and headings. */
export function Markdown({ text, linkClassName = LINK_CLASS }: MarkdownProps) {
  return <>{renderBlocks(String(text ?? ''), linkClassName)}</>;
}

/** One line of inline Markdown (no paragraphs), for headings, labels and short lines. */
export function MarkdownInline({ text, linkClassName = LINK_CLASS }: MarkdownProps) {
  return <>{renderInline(String(text ?? ''), linkClassName, 'i')}</>;
}

/** The text without Markdown marks, for attributes such as alt, title and aria-label. */
export function markdownToPlain(text: string | null | undefined): string {
  return String(text ?? '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*(.+?)\*\*|(?<!\w)__(.+?)__(?!\w)/g, '$1$2')
    .replace(/\*(.+?)\*|(?<!\w)_(.+?)_(?!\w)/g, '$1$2')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\\([\\`*_[\]()#+\-.!>~|])/g, '$1')
    .trim();
}

type Block = { kind: 'p'; lines: string[] } | { kind: 'ul' | 'ol'; items: string[] } | { kind: 'h'; text: string };

const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*?)\s*#*\s*$/;

function parseBlocks(src: string): Block[] {
  const blocks: Block[] = [];
  // Kept in an object so TypeScript doesn't narrow it across the close() calls.
  const open: { block: Block | null } = { block: null };
  const close = () => {
    if (open.block) blocks.push(open.block);
    open.block = null;
  };
  for (const raw of src.replace(/\r\n?/g, '\n').split('\n')) {
    if (!raw.trim()) {
      close();
      continue;
    }
    const heading = HEADING.exec(raw);
    const listMatch = BULLET.exec(raw) ?? NUMBERED.exec(raw);
    const current = open.block;
    if (heading) {
      close();
      blocks.push({ kind: 'h', text: heading[1] });
    } else if (listMatch) {
      const kind = BULLET.test(raw) ? 'ul' : 'ol';
      if (current && current.kind === kind) {
        current.items.push(listMatch[1]);
      } else {
        close();
        open.block = { kind, items: [listMatch[1]] };
      }
    } else if (current && (current.kind === 'ul' || current.kind === 'ol') && /^\s{2,}\S/.test(raw)) {
      // An indented line continues the previous list item.
      current.items[current.items.length - 1] += `\n${raw.trim()}`;
    } else if (current && current.kind === 'p') {
      current.lines.push(raw);
    } else {
      close();
      open.block = { kind: 'p', lines: [raw] };
    }
  }
  close();
  return blocks;
}

function renderBlocks(src: string, linkClassName: string): ReactNode[] {
  return parseBlocks(src).map((block, i) => {
    const key = `b${i}`;
    if (block.kind === 'h') return <h3 key={key}>{renderInline(block.text, linkClassName, key)}</h3>;
    if (block.kind === 'p') return <p key={key}>{renderInline(block.lines.join('\n'), linkClassName, key)}</p>;
    const Tag = block.kind;
    return (
      <Tag key={key}>
        {block.items.map((item, j) => (
          <li key={j}>{renderInline(item, linkClassName, `${key}-${j}`)}</li>
        ))}
      </Tag>
    );
  });
}

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/|#)/i;

// Order matters: escapes and code first, so their contents are never read as other marks.
const INLINE =
  /\\([\\`*_[\]()#+\-.!>~|])|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|\*\*(.+?)\*\*|(?<!\w)__(.+?)__(?!\w)|\*(.+?)\*|(?<!\w)_(.+?)_(?!\w)|( {2,}|\\)\n|\n/g;

function renderInline(src: string, linkClassName: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  const key = () => `${keyPrefix}-${n++}`;
  for (const m of src.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(src.slice(last, at));
    last = at + m[0].length;
    if (m[1] !== undefined) {
      out.push(m[1]);
    } else if (m[2] !== undefined) {
      out.push(<code key={key()}>{m[2]}</code>);
    } else if (m[3] !== undefined) {
      const href = m[4];
      const label = renderInline(m[3], linkClassName, key());
      if (!SAFE_HREF.test(href)) {
        out.push(...label);
      } else if (/^https?:\/\//i.test(href)) {
        out.push(
          <a key={key()} href={href} className={linkClassName} target="_blank" rel="noopener noreferrer">
            {label}
          </a>,
        );
      } else {
        out.push(
          <a key={key()} href={href} className={linkClassName} data-internal-link={href.startsWith('/') ? '' : undefined}>
            {label}
          </a>,
        );
      }
    } else if (m[5] !== undefined || m[6] !== undefined) {
      out.push(
        <strong key={key()} className="font-bold">
          {renderInline(m[5] ?? m[6], linkClassName, key())}
        </strong>,
      );
    } else if (m[7] !== undefined || m[8] !== undefined) {
      out.push(<em key={key()}>{renderInline(m[7] ?? m[8], linkClassName, key())}</em>);
    } else if (m[9] !== undefined) {
      out.push(<br key={key()} />);
    } else {
      // A plain newline inside a paragraph is a soft wrap.
      out.push(' ');
    }
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}
