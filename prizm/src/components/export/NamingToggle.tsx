import { usePrizm } from '../../context/PrizmContext.tsx';

/** How code exports name colors: by role or by number. One saved choice shared by every exporter. */
export function useExportNaming(): [string, (mode: string) => void] {
  const { settings, setSettings } = usePrizm();
  const mode = settings.exportNaming === 'numbered' ? 'numbered' : 'semantic';
  return [mode, (next: string) => setSettings({ exportNaming: next === 'numbered' ? 'numbered' : 'semantic' })];
}

export function NamingToggle({ className = '' }: { className?: string }) {
  const [mode, setMode] = useExportNaming();
  return (
    <div className={`inline-flex p-1 bg-[var(--panel)] prizm-ui-noselect ${className}`} role="group" aria-label="Color names in code">
      {[
        { id: 'semantic', label: 'Role names' },
        { id: 'numbered', label: 'Numbered' },
      ].map((m) => (
        <button
          key={m.id}
          type="button"
          aria-pressed={mode === m.id}
          onClick={() => setMode(m.id)}
          className={`px-3.5 min-h-10 text-sm cursor-pointer ${
            mode === m.id ? 'bg-[var(--surface)] text-[var(--text)] font-medium' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
          }`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}
