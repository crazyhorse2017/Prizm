import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, FileSpreadsheet, KeyRound, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { downloadXlsxFile } from '../../utils/xlsxWriter.ts';
import {
  buildLiveSheetScript,
  databaseExportFilename,
  databaseExportToSheets,
} from '../../utils/databaseExportSheets.ts';
import type { LiveSheetSyncStatus } from '../../types/prizm.ts';

function formatWhen(iso: string | null): string {
  if (!iso) return 'Never';
  const t = Date.parse(iso);
  return Number.isFinite(t) ? new Date(t).toLocaleString() : 'Never';
}

/**
 * Owner-only Database tools: download every table as one Excel workbook, and set up a private
 * Google Sheet that refreshes itself from a read-only live sheet token.
 */
export function OwnerDataExportPanel() {
  const { showToast, openConfirm } = usePrizm();
  const [downloading, setDownloading] = useState(false);
  const [status, setStatus] = useState<LiveSheetSyncStatus | null>(null);
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<'token' | 'script' | null>(null);
  const [showSteps, setShowSteps] = useState(false);

  const exportUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://prizmstudios.app';
    return `${origin}${status?.exportPath || '/api/live-sheet/v1/export'}`;
  }, [status?.exportPath]);
  const script = useMemo(() => buildLiveSheetScript(exportUrl), [exportUrl]);

  useEffect(() => {
    let cancelled = false;
    void apiClient.adminLiveSheetStatus().then((res) => {
      if (!cancelled && res.ok && res.data?.status) setStatus(res.data.status);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // The token is only kept on screen until the Owner leaves this tab.
  useEffect(() => () => setFreshToken(null), []);

  const copy = async (kind: 'token' | 'script', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied((c) => (c === kind ? null : c)), 1800);
    } catch {
      showToast('Copy failed. Select the text and copy it instead.', 'error');
    }
  };

  const downloadExcel = async () => {
    setDownloading(true);
    try {
      const res = await apiClient.adminExportDatabase();
      if (!res.ok || !Array.isArray(res.data?.tables)) {
        showToast(res.error?.message || 'Database export failed.', 'error');
        return;
      }
      const sheets = databaseExportToSheets(res.data);
      downloadXlsxFile(databaseExportFilename(res.data.generatedAt), sheets);
      const capped = res.data.tables.filter((t) => t.truncated).length;
      showToast(
        `Downloaded ${res.data.tables.length} tables${capped ? ` (${capped} capped at the newest ${res.data.rowLimit} rows)` : ''}.`,
        'success'
      );
    } finally {
      setDownloading(false);
    }
  };

  const createToken = async () => {
    if (status?.active) {
      const ok = await openConfirm({
        title: 'Replace the live sheet token?',
        message:
          'The current token stops working right away. Paste the new one into your Google Sheet’s script properties to keep it refreshing.',
        confirmLabel: 'Replace Token',
        destructive: true,
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      const res = await apiClient.adminCreateLiveSheetToken();
      if (!res.ok || !res.data?.token) {
        showToast(res.error?.message || 'Could not create a token.', 'error');
        return;
      }
      setFreshToken(res.data.token);
      setStatus(res.data.status);
      setShowSteps(true);
    } finally {
      setBusy(false);
    }
  };

  const revokeToken = async () => {
    const ok = await openConfirm({
      title: 'Turn off the live sheet?',
      message: 'The token stops working right away and your Google Sheet stops refreshing. The data already in it stays.',
      confirmLabel: 'Revoke Token',
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await apiClient.adminRevokeLiveSheetToken();
      if (!res.ok) {
        showToast(res.error?.message || 'Could not revoke the token.', 'error');
        return;
      }
      setFreshToken(null);
      setStatus(res.data.status);
      showToast('Live sheet token revoked.', 'success');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby="owner-data-export-title"
      className="rounded-2xl border border-[var(--crown-gold)]/35 bg-[var(--surface)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h2 id="owner-data-export-title" className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
            <FileSpreadsheet size={16} className="text-[var(--crown-gold)]" />
            Owner data export
          </h2>
          <p className="text-xs text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            Every table, redacted: no passwords, codes, session tokens, billing ids, message contents or image
            data. Only you can see this panel.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 text-xs font-medium text-emerald-400 prizm-ui-noselect">
          <ShieldCheck size={11} />
          Owner only
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Excel download */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-3">
          <div>
            <h3 className="text-xs font-bold text-[var(--text)]">Download as Excel</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
              One .xlsx file: an About tab, then one tab per table (newest 5,000 rows each).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void downloadExcel()}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
            style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
          >
            {downloading ? <RefreshCw size={14} className="animate-spin motion-reduce:animate-none" /> : <Download size={14} />}
            {downloading ? 'Preparing…' : 'Download .xlsx'}
          </button>
        </div>

        {/* Live Google Sheet */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-3">
          <div>
            <h3 className="text-xs font-bold text-[var(--text)]">Live Google sheet</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
              A private sheet in your Google Drive that refreshes itself every hour. It uses a read-only token
              that can only read this export, and you can revoke it at any time.
            </p>
          </div>
          <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
            <div>
              Status:{' '}
              <span className={status?.active ? 'font-medium text-emerald-400' : 'font-medium text-[var(--text)]'}>
                {status === null ? 'Loading…' : status.active ? 'On' : 'Off'}
              </span>
              {status?.active && status.tokenPrefix ? (
                <span className="font-mono">, {status.tokenPrefix}…</span>
              ) : null}
            </div>
            {status?.active ? (
              <>
                <div>Created: {formatWhen(status.createdAt)}</div>
                <div>Last refresh by your sheet: {formatWhen(status.lastUsedAt)}</div>
              </>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void createToken()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50 min-h-10"
              style={{ backgroundColor: 'var(--text)', color: 'var(--background)' }}
            >
              <KeyRound size={13} />
              {status?.active ? 'Replace token' : 'Set up live sheet'}
            </button>
            {status?.active ? (
              <button
                type="button"
                onClick={() => void revokeToken()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--danger)]/40 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger)]/10 cursor-pointer disabled:opacity-50 min-h-10"
              >
                <Trash2 size={13} />
                Revoke
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setShowSteps((v) => !v)}
              aria-expanded={showSteps}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer min-h-10"
            >
              {showSteps ? 'Hide setup steps' : 'Setup steps'}
            </button>
          </div>
        </div>
      </div>

      {freshToken ? (
        <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 space-y-2">
          <div className="text-xs font-bold text-[var(--text)]">Your live sheet token (shown once)</div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Copy it now and paste it into your sheet’s script properties (step 4). Prizm only keeps a fingerprint of
            it, so it can’t be shown again. Don’t paste it anywhere else.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 min-w-0 truncate px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs font-mono text-[var(--text)]">
              {freshToken}
            </code>
            <button
              type="button"
              onClick={() => void copy('token', freshToken)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer shrink-0 min-h-10"
            >
              {copied === 'token' ? <Check size={13} /> : <Copy size={13} />}
              {copied === 'token' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      ) : null}

      {showSteps ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-3">
          <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[var(--text)] leading-relaxed">
            <li>
              Create a new Google Sheet in your own Google Drive (sheets.new). Don’t share it: it will contain user emails.
            </li>
            <li>In the sheet, open Extensions → Apps Script.</li>
            <li>Replace everything in Code.gs with the script below, then save.</li>
            <li>
              Open Project Settings (gear icon) → Script properties → Add script property. Name:{' '}
              <code className="font-mono">PRIZM_LIVE_SHEET_TOKEN</code>, value: your token.
            </li>
            <li>
              Back in the editor, choose <code className="font-mono">installHourlyRefresh</code> and press Run. Allow
              access when Google asks. It fills the sheet now and then every hour; the sheet also gets a Prizm menu with
              “Refresh now”.
            </li>
          </ol>
          <div className="relative">
            <pre className="max-h-64 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs leading-relaxed font-mono text-[var(--text)] whitespace-pre">
              {script}
            </pre>
            <button
              type="button"
              onClick={() => void copy('script', script)}
              className="absolute top-2 right-2 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] text-xs font-medium text-[var(--text)] cursor-pointer"
            >
              {copied === 'script' ? <Check size={12} /> : <Copy size={12} />}
              {copied === 'script' ? 'Copied' : 'Copy script'}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
