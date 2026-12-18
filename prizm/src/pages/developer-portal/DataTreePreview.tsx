import type { ReactNode } from 'react';

/** A JSON / YAML value shown as an expandable tree. Text only: nothing in the data is ever run or rendered as HTML. */
export function DataTreePreview({ value }: { value: unknown }) {
  return (
    <div className="prizm-portal-code text-xs text-[var(--portal-ink)] p-3.5">
      <DataNode name={null} value={value} depth={0} />
    </div>
  );
}

const MAX_CHILDREN = 500;

function Label({ name }: { name: string | null }) {
  if (name === null) return null;
  return <span className="text-[var(--portal-accent)]">{name}: </span>;
}

function DataNode({ name, value, depth }: { name: string | null; value: unknown; depth: number }): ReactNode {
  if (value !== null && typeof value === 'object') {
    const isArray = Array.isArray(value);
    const entries: Array<[string, unknown]> = isArray
      ? (value as unknown[]).map((v, i) => [String(i), v])
      : Object.entries(value as Record<string, unknown>);
    const summary = isArray ? `[${entries.length}]` : `{${entries.length}}`;
    return (
      <details open={depth < 3} className="pl-3 first:pl-0">
        <summary className="cursor-pointer py-0.5">
          <Label name={name} />
          <span className="text-[var(--portal-muted)]">{summary}</span>
        </summary>
        <div className="border-l border-[var(--portal-border)] ml-1">
          {entries.slice(0, MAX_CHILDREN).map(([key, child]) => (
            <DataNode key={key} name={key} value={child} depth={depth + 1} />
          ))}
          {entries.length > MAX_CHILDREN && (
            <div className="pl-3 py-0.5 text-[var(--portal-muted)]">
              and {(entries.length - MAX_CHILDREN).toLocaleString()} more
            </div>
          )}
        </div>
      </details>
    );
  }
  const text = typeof value === 'string' ? JSON.stringify(value) : String(value);
  const tone =
    typeof value === 'string'
      ? 'text-[var(--portal-emerald)]'
      : value === null || value === undefined
        ? 'text-[var(--portal-muted)]'
        : 'text-[var(--portal-rose)]';
  return (
    <div className="pl-3 py-0.5 break-all">
      <Label name={name} />
      <span className={tone}>{text}</span>
    </div>
  );
}
