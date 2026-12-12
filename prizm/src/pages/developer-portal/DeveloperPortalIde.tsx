import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Code2,
  Copy,
  Download,
  FileCode,
  HardDrive,
  Monitor,
  Palette,
  Play,
  RotateCcw,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  WandSparkles,
  X,
} from 'lucide-react';
import { MonacoCodeEditor, languageForFile } from './MonacoCodeEditor.tsx';
import type { MonacoEditorApi } from './MonacoCodeEditor.tsx';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { persistPortalIdeDraft, readPortalIdeDraft } from '../../utils/cookieConsent.ts';
import { copyTextToClipboard, downloadTextFile } from '../../utils/exportHelpers.ts';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { IDE_LANGUAGES, ideLanguageForFile } from '../../data/ideLanguages.ts';
import {
  DEFAULT_CODE_FILES,
  DEFAULT_STYLESHEET_FILES,
  DEFAULT_WEB_FILES,
  STYLESHEET_FILE_KEYS,
  WEB_FILE_KEYS,
  buildSandboxSrcDoc,
  buildStylesheetPreviewHtml,
  mergeLatestDraft,
  normalizeDraftFiles,
} from './defaultIdeTemplates.ts';
import { withHostedImages } from '../../utils/marketplaceMedia.ts';
import type { PortalIdeDraft, PortalIdeDraftMode, UserProfile } from '../../types/prizm.ts';

export interface LoadedPortalAsset {
  itemId: string;
  title: string;
  files: Record<string, string>;
  badge?: string;
  runnableInIde?: boolean;
}

export interface DeveloperPortalIdeProps {
  user: UserProfile;
  loadedAsset?: LoadedPortalAsset | null;
  onClearLoadedAsset?: () => void;
  showToast: (message: string, type?: string) => void;
}

type SaveStatus = 'idle' | 'saving' | 'cloud' | 'local';
type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

interface ConsoleEntry {
  id: string;
  level: 'log' | 'warn' | 'error';
  text: string;
  timestamp: string;
}

const VIEWPORT_WIDTHS: Record<PreviewViewport, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

const LANGUAGE_LABELS: Record<string, string> = {
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  less: 'Less',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  json: 'JSON',
  markdown: 'Markdown',
  yaml: 'YAML',
  python: 'Python',
  sql: 'SQL',
  xml: 'XML',
  plaintext: 'Plain text',
};

function languageLabel(filename: string): string {
  const known = ideLanguageForFile(filename);
  if (known) return known.label;
  return LANGUAGE_LABELS[languageForFile(filename)] || 'Plain text';
}

function getMimeForFile(filename: string): string {
  if (filename.endsWith('.html')) return 'text/html;charset=utf-8';
  if (filename.endsWith('.css') || filename.endsWith('.scss')) return 'text/css;charset=utf-8';
  if (filename.endsWith('.js')) return 'application/javascript;charset=utf-8';
  return 'text/plain;charset=utf-8';
}

export function DeveloperPortalIde({
  user,
  loadedAsset = null,
  onClearLoadedAsset,
  showToast,
}: DeveloperPortalIdeProps) {
  const { openConfirm } = usePrizm();

  const activeItemId = loadedAsset?.itemId || '__scratch__';
  const activeItemTitle = loadedAsset?.title || 'Scratchpad Sandbox';
  // Templates' relative images/ paths point at Prizm's hosted copies while they run here (ref: read at call time)
  const mediaItemRef = useRef<string>('');
  mediaItemRef.current = loadedAsset?.itemId || '';
  const srcDocFor = (files: Record<string, string | undefined>) =>
    mediaItemRef.current ? withHostedImages(buildSandboxSrcDoc(files), mediaItemRef.current) : buildSandboxSrcDoc(files);

  const [mode, setMode] = useState<PortalIdeDraftMode>('web');
  const [webFiles, setWebFiles] = useState<Record<string, string>>(() => ({
    ...DEFAULT_WEB_FILES,
  }));
  const [sheetFiles, setSheetFiles] = useState<Record<string, string>>(() => ({
    ...DEFAULT_STYLESHEET_FILES,
  }));
  const [codeFiles, setCodeFiles] = useState<Record<string, string>>(() => ({ ...DEFAULT_CODE_FILES }));
  const [activeFile, setActiveFile] = useState<string>('index.html');
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [consoleOpen, setConsoleOpen] = useState<boolean>(true);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [hydrating, setHydrating] = useState<boolean>(true);
  const [copiedFile, setCopiedFile] = useState<boolean>(false);
  const [previewRunKey, setPreviewRunKey] = useState<number>(0);
  const [debouncedSrcDoc, setDebouncedSrcDoc] = useState<string>(() =>
    buildSandboxSrcDoc(DEFAULT_WEB_FILES)
  );

  const [editorReady, setEditorReady] = useState<boolean>(false);
  const [cursor, setCursor] = useState<{ line: number; column: number }>({ line: 1, column: 1 });
  const editorApiRef = useRef<MonacoEditorApi | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const previewTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const hydrationTokenRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);
  const activeContextRef = useRef<{ userId: string; itemId: string }>({
    userId: user.id,
    itemId: activeItemId,
  });

  activeContextRef.current = { userId: user.id, itemId: activeItemId };

  const clearPendingSaveTimer = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);

  const clearPendingPreviewTimer = useCallback(() => {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearPendingSaveTimer();
      clearPendingPreviewTimer();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, [clearPendingSaveTimer, clearPendingPreviewTimer]);

  // Hydrate workspace from consent-exempt local draft + Cloudflare D1 draft (newest wins)
  useEffect(() => {
    let cancelled = false;
    const token = ++hydrationTokenRef.current;
    clearPendingSaveTimer();
    clearPendingPreviewTimer();
    setHydrating(true);
    setConsoleLogs([]);

    const fallbackWeb = loadedAsset
      ? normalizeDraftFiles('web', loadedAsset.files)
      : { ...DEFAULT_WEB_FILES };
    const fallbackSheet = { ...DEFAULT_STYLESHEET_FILES };
    setCodeFiles({ ...DEFAULT_CODE_FILES });

    const rawLocal = readPortalIdeDraft(user.id);
    const localMatchesTarget =
      rawLocal &&
      typeof rawLocal === 'object' &&
      ((activeItemId === '__scratch__' && (!rawLocal.itemId || rawLocal.itemId === '__scratch__')) ||
        rawLocal.itemId === activeItemId);
    const matchingLocal = localMatchesTarget ? rawLocal : null;

    // Immediately reset editor & preview state to deterministic baseline before async D1 hydration
    if (matchingLocal && matchingLocal.mode === 'code') {
      const normalizedLocalCode = normalizeDraftFiles('code', matchingLocal.files);
      setMode('code');
      setCodeFiles(normalizedLocalCode);
      setWebFiles(fallbackWeb);
      setSheetFiles(fallbackSheet);
      setActiveFile(Object.keys(normalizedLocalCode)[0]);
      setSaveStatus('local');
    } else if (matchingLocal && matchingLocal.mode === 'stylesheet') {
      const normalizedLocalSheet = normalizeDraftFiles('stylesheet', matchingLocal.files);
      setMode('stylesheet');
      setSheetFiles(normalizedLocalSheet);
      setWebFiles(fallbackWeb);
      setActiveFile('tokens.css');
      setDebouncedSrcDoc(buildStylesheetPreviewHtml(normalizedLocalSheet));
      setSaveStatus('local');
    } else if (matchingLocal) {
      const normalizedLocalWeb = normalizeDraftFiles('web', matchingLocal.files);
      setMode('web');
      setWebFiles(normalizedLocalWeb);
      setSheetFiles(fallbackSheet);
      setActiveFile('index.html');
      setDebouncedSrcDoc(srcDocFor(normalizedLocalWeb));
      setSaveStatus('local');
    } else {
      setMode('web');
      setWebFiles(fallbackWeb);
      setSheetFiles(fallbackSheet);
      setActiveFile('index.html');
      setDebouncedSrcDoc(srcDocFor(fallbackWeb));
      setSaveStatus('idle');
    }

    (async () => {
      let remoteDraft: PortalIdeDraft | null = null;
      try {
        const res = await apiClient.getPortalDraft(activeItemId);
        if (res.ok && res.data?.draft) {
          remoteDraft = res.data.draft;
        }
      } catch {
        remoteDraft = null;
      }

      if (cancelled || !mountedRef.current || hydrationTokenRef.current !== token) return;

      const merged = mergeLatestDraft(matchingLocal, remoteDraft);
      if (merged) {
        if (merged.mode === 'code') {
          const nextCode = normalizeDraftFiles('code', merged.files);
          setMode('code');
          setCodeFiles(nextCode);
          setWebFiles(fallbackWeb);
          setSheetFiles(fallbackSheet);
          setActiveFile(Object.keys(nextCode)[0]);
        } else if (merged.mode === 'stylesheet') {
          const nextSheet = normalizeDraftFiles('stylesheet', merged.files);
          setMode('stylesheet');
          setSheetFiles(nextSheet);
          setWebFiles(fallbackWeb);
          setActiveFile('tokens.css');
          setDebouncedSrcDoc(buildStylesheetPreviewHtml(nextSheet));
        } else {
          const nextWeb = normalizeDraftFiles('web', merged.files);
          setMode('web');
          setWebFiles(nextWeb);
          setSheetFiles(fallbackSheet);
          setActiveFile('index.html');
          setDebouncedSrcDoc(srcDocFor(nextWeb));
        }
        const cameFromRemote =
          Boolean(remoteDraft) &&
          (!matchingLocal || merged.updatedAt === remoteDraft?.updatedAt);
        setSaveStatus(cameFromRemote ? 'cloud' : 'local');
      } else {
        setMode('web');
        setWebFiles(fallbackWeb);
        setSheetFiles(fallbackSheet);
        setActiveFile('index.html');
        setDebouncedSrcDoc(srcDocFor(fallbackWeb));
        setSaveStatus('idle');
      }

      setPreviewRunKey((prev) => prev + 1);
      setHydrating(false);
    })();

    return () => {
      cancelled = true;
      clearPendingSaveTimer();
      clearPendingPreviewTimer();
    };
  }, [user.id, activeItemId, loadedAsset, clearPendingSaveTimer, clearPendingPreviewTimer]);

  // Listen strictly to console messages posted by our isolated sandbox iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const iframeWindow = iframeRef.current?.contentWindow;
      if (!iframeWindow || event.source !== iframeWindow) return;

      const payload = event.data;
      if (!payload || typeof payload !== 'object' || payload.type !== 'prizm-portal-console') {
        return;
      }

      const level: 'log' | 'warn' | 'error' =
        payload.level === 'warn' || payload.level === 'error' ? payload.level : 'log';
      const text = typeof payload.text === 'string' ? payload.text : String(payload.text ?? '');
      const timestamp = new Date().toLocaleTimeString([], {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setConsoleLogs((prev) => [
        ...prev.slice(-149),
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          level,
          text,
          timestamp,
        },
      ]);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const currentFiles = mode === 'web' ? webFiles : mode === 'stylesheet' ? sheetFiles : codeFiles;
  const currentFileKeys: readonly string[] =
    mode === 'web' ? WEB_FILE_KEYS : mode === 'stylesheet' ? STYLESHEET_FILE_KEYS : Object.keys(codeFiles);
  const codeLanguage = ideLanguageForFile(Object.keys(codeFiles)[0]) || IDE_LANGUAGES[0];
  const resolvedActiveFile = currentFileKeys.includes(activeFile) ? activeFile : currentFileKeys[0];
  const currentCode = currentFiles[resolvedActiveFile] ?? '';

  // Compute live preview srcDoc smoothly without janking keystrokes
  const liveSrcDoc = useMemo(() => {
    return mode === 'stylesheet'
      ? buildStylesheetPreviewHtml(sheetFiles)
      : srcDocFor(webFiles);
  }, [mode, webFiles, sheetFiles]);

  useEffect(() => {
    if (hydrating) return;
    clearPendingPreviewTimer();
    previewTimerRef.current = window.setTimeout(() => {
      previewTimerRef.current = null;
      if (mountedRef.current) {
        setDebouncedSrcDoc(liveSrcDoc);
      }
    }, 180);
    return () => clearPendingPreviewTimer();
  }, [liveSrcDoc, hydrating, clearPendingPreviewTimer]);

  const scheduleDraftSave = useCallback(
    (nextMode: PortalIdeDraftMode, nextFiles: Record<string, string>) => {
      const fullFiles = normalizeDraftFiles(nextMode, nextFiles);
      const targetUserId = user.id;
      const targetItemId = activeItemId;
      const updatedAt = new Date().toISOString();

      const savedLocal = persistPortalIdeDraft(targetUserId, {
        itemId: targetItemId,
        mode: nextMode,
        files: fullFiles,
        updatedAt,
      });

      setSaveStatus('saving');
      clearPendingSaveTimer();

      saveTimerRef.current = window.setTimeout(async () => {
        saveTimerRef.current = null;
        try {
          const res = await apiClient.savePortalDraft({
            itemId: targetItemId,
            mode: nextMode,
            files: fullFiles,
          });
          if (
            !mountedRef.current ||
            activeContextRef.current.userId !== targetUserId ||
            activeContextRef.current.itemId !== targetItemId
          ) {
            return;
          }
          if (res.ok) {
            setSaveStatus('cloud');
          } else {
            setSaveStatus(savedLocal ? 'local' : 'idle');
          }
        } catch {
          if (
            mountedRef.current &&
            activeContextRef.current.userId === targetUserId &&
            activeContextRef.current.itemId === targetItemId
          ) {
            setSaveStatus(savedLocal ? 'local' : 'idle');
          }
        }
      }, 600);
    },
    [user.id, activeItemId, clearPendingSaveTimer]
  );

  const handleModeChange = (nextMode: PortalIdeDraftMode) => {
    if (hydrating || nextMode === mode) return;
    setMode(nextMode);
    const nextFile = nextMode === 'web' ? 'index.html' : nextMode === 'stylesheet' ? 'tokens.css' : Object.keys(codeFiles)[0];
    setActiveFile(nextFile);
    const filesForMode = nextMode === 'web' ? webFiles : nextMode === 'stylesheet' ? sheetFiles : codeFiles;
    if (nextMode !== 'code') {
      setDebouncedSrcDoc(nextMode === 'web' ? srcDocFor(filesForMode) : buildStylesheetPreviewHtml(filesForMode));
    }
    scheduleDraftSave(nextMode, filesForMode);
  };

  const handleCodeChange = (nextValue: string, fileName: string = resolvedActiveFile) => {
    if (hydrating) return;
    if (!currentFileKeys.includes(fileName)) return;
    if (mode === 'code') {
      const next = { [fileName]: nextValue };
      setCodeFiles(next);
      scheduleDraftSave('code', next);
    } else if (mode === 'web') {
      const next = normalizeDraftFiles('web', { ...webFiles, [fileName]: nextValue });
      setWebFiles(next);
      scheduleDraftSave('web', next);
    } else {
      const next = normalizeDraftFiles('stylesheet', {
        ...sheetFiles,
        [fileName]: nextValue,
      });
      setSheetFiles(next);
      scheduleDraftSave('stylesheet', next);
    }
  };

  const handleCopyFile = async () => {
    if (activeItemId !== '__scratch__') void apiClient.logPortalActivity(activeItemId, 'copy');
    const ok = await copyTextToClipboard(currentCode);
    if (ok) {
      setCopiedFile(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedFile(false), 1600);
      showToast(`Copied ${resolvedActiveFile} to clipboard`, 'success');
    }
  };

  const handleDownloadFile = () => {
    downloadTextFile(resolvedActiveFile, currentCode, getMimeForFile(resolvedActiveFile));
    if (activeItemId !== '__scratch__') void apiClient.logPortalActivity(activeItemId, 'download');
    showToast(`Downloaded ${resolvedActiveFile}`, 'success');
  };

  const handleResetStarter = async () => {
    const label =
      mode === 'code'
        ? `Reset ${codeLanguage.file} back to the ${codeLanguage.label} starter?`
        : mode === 'web' && loadedAsset
        ? `Reset "${loadedAsset.title}" back to its unlocked source files?`
        : mode === 'web'
          ? 'Reset Web Sandbox files back to the default starter widget?'
          : 'Reset Stylesheet Studio tokens back to the default starter kit?';

    const confirmed = await openConfirm({
      title: 'Reset Workspace Files?',
      message: label,
      confirmLabel: 'Reset Files',
      cancelLabel: 'Keep Edits',
      destructive: true,
    });
    if (!confirmed) return;

    if (mode === 'code') {
      const resetMap = { [codeLanguage.file]: codeLanguage.starter };
      setCodeFiles(resetMap);
      scheduleDraftSave('code', resetMap);
    } else if (mode === 'web') {
      const resetMap = loadedAsset
        ? normalizeDraftFiles('web', loadedAsset.files)
        : { ...DEFAULT_WEB_FILES };
      setWebFiles(resetMap);
      setConsoleLogs([]);
      setDebouncedSrcDoc(srcDocFor(resetMap));
      setPreviewRunKey((prev) => prev + 1);
      scheduleDraftSave('web', resetMap);
    } else {
      const resetMap = { ...DEFAULT_STYLESHEET_FILES };
      setSheetFiles(resetMap);
      setDebouncedSrcDoc(buildStylesheetPreviewHtml(resetMap));
      setPreviewRunKey((prev) => prev + 1);
      scheduleDraftSave('stylesheet', resetMap);
    }
    showToast('Workspace reset to starter files', 'info');
  };

  // Switching language renames the one file; code someone wrote stays, an untouched starter is swapped.
  const handleLanguageChange = (id: string) => {
    const lang = IDE_LANGUAGES.find((l) => l.id === id);
    if (!lang || hydrating || lang.id === codeLanguage.id) return;
    const code = codeFiles[codeLanguage.file] ?? '';
    const keep = code.trim() !== '' && code !== codeLanguage.starter;
    const next = { [lang.file]: keep ? code : lang.starter };
    setCodeFiles(next);
    setActiveFile(lang.file);
    scheduleDraftSave('code', next);
  };

  const handleRunPreview = () => {
    setConsoleLogs([]);
    setDebouncedSrcDoc(liveSrcDoc);
    setPreviewRunKey((prev) => prev + 1);
  };

  const errorCount = consoleLogs.filter((l) => l.level === 'error').length;
  const warnCount = consoleLogs.filter((l) => l.level === 'warn').length;

  return (
    <section className="space-y-4">
      {/* IDE Toolbar */}
      <div className="rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] p-3.5 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Mode Switcher */}
          <div
            className="inline-flex p-1 rounded-xl bg-[var(--portal-surface-muted)] border border-[var(--portal-border)]"
            role="tablist"
            aria-label="IDE Workspace Mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'web'}
              onClick={() => handleModeChange('web')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-10 ${
                mode === 'web'
                  ? 'bg-[var(--portal-surface)] text-[var(--portal-ink)] shadow-sm border border-[var(--portal-border)]'
                  : 'text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border border-transparent'
              }`}>
              <Code2 size={14} />
              <span>Web sandbox</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'stylesheet'}
              onClick={() => handleModeChange('stylesheet')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-10 ${
                mode === 'stylesheet'
                  ? 'bg-[var(--portal-surface)] text-[var(--portal-ink)] shadow-sm border border-[var(--portal-border)]'
                  : 'text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border border-transparent'
              }`}>
              <Palette size={14} />
              <span>Stylesheet studio</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'code'}
              onClick={() => handleModeChange('code')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-10 ${
                mode === 'code'
                  ? 'bg-[var(--portal-surface)] text-[var(--portal-ink)] shadow-sm border border-[var(--portal-border)]'
                  : 'text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border border-transparent'
              }`}>
              <FileCode size={14} />
              <span>Any language</span>
            </button>
          </div>

          {/* Active Workspace / Loaded Catalog Item Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--portal-surface-muted)] border border-[var(--portal-border)] text-xs font-medium text-[var(--portal-ink)]">
            <span className="w-2 h-2 rounded-full bg-[var(--portal-emerald)] shrink-0" />
            <span className="truncate max-w-[220px]">{activeItemTitle}</span>
            {loadedAsset && onClearLoadedAsset && (
              <button
                type="button"
                onClick={onClearLoadedAsset}
                title="Return to Scratchpad Sandbox"
                aria-label="Return to Scratchpad Sandbox"
                className="p-0.5 rounded-md text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:bg-[var(--portal-surface)] cursor-pointer min-w-10 min-h-10 inline-flex items-center justify-center"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Autosave Status + Run */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              saveStatus === 'cloud'
                ? 'bg-[var(--portal-surface-muted)] text-[var(--success)] border-[var(--portal-border)]'
                : saveStatus === 'saving'
                  ? 'bg-violet-50 text-violet-700 border-violet-200'
                  : saveStatus === 'local'
                    ? 'bg-[var(--portal-surface-muted)] text-[var(--portal-accent)] border-[var(--portal-border)]'
                    : 'bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] border-[var(--portal-border)]'
            }`}
            aria-live="polite"
          >
            {saveStatus === 'local' ? <HardDrive size={12} /> : <Cloud size={12} />}
            <span>
              {hydrating
                ? 'Loading Draft...'
                : saveStatus === 'saving'
                  ? 'Autosaving...'
                  : saveStatus === 'cloud'
                    ? 'Saved to Cloud'
                    : saveStatus === 'local'
                      ? 'Saved Locally'
                      : 'Ready'}
            </span>
          </div>

          {mode !== 'code' && (
          <button
            type="button"
            onClick={handleRunPreview}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--portal-accent)] text-[var(--color-field-ink)] text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer shadow-sm min-h-10"
          >
            <Play size={13} />
            <span>Run preview</span>
          </button>
          )}
        </div>
      </div>

      {/* Main Split-Pane Editor & Isolated Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left Pane: Code Editor */}
        <div className={`${mode === 'code' ? 'xl:col-span-12' : 'xl:col-span-6'} rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm flex flex-col overflow-hidden min-h-[540px]`}>
          <div className="px-3.5 py-2.5 border-b border-[var(--portal-border)] bg-[var(--portal-surface-muted)] flex flex-wrap items-center justify-between gap-2">
            {/* File Tabs, or the language picker in Any language mode */}
            {mode === 'code' ? (
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <CustomSelect
                  ariaLabel="Language"
                  value={codeLanguage.id}
                  options={IDE_LANGUAGES.map((l) => ({ value: l.id, label: l.label }))}
                  onChange={handleLanguageChange}
                  className="w-56"
                />
                <span className="text-xs font-mono text-[var(--portal-muted)]">{codeLanguage.file}</span>
              </div>
            ) : (
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Source Files">
              {currentFileKeys.map((fileKey) => {
                const active = fileKey === resolvedActiveFile;
                return (
                  <button
                    key={fileKey}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveFile(fileKey)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer min-h-10 ${
                      active
                        ? 'bg-[var(--portal-surface)] text-[var(--portal-accent)] border border-[var(--portal-border)] shadow-xs'
                        : 'text-[var(--portal-muted)] hover:text-[var(--portal-ink)] border border-transparent'
                    }`}>
                    {fileKey}
                  </button>
                );
              })}
            </div>
            )}

            {/* File Actions */}
            <div className="flex items-center gap-1.5">
              {editorReady && (
                <button
                  type="button"
                  onClick={() => editorApiRef.current?.format()}
                  title="Format Document (Ctrl/Cmd+S or Shift+Alt+F)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface)] text-xs font-medium text-[var(--portal-ink)] hover:border-[var(--portal-accent)] cursor-pointer min-h-10"
                >
                  <WandSparkles size={12} />
                  <span>Format</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyFile}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface)] text-xs font-medium text-[var(--portal-ink)] hover:border-[var(--portal-accent)] cursor-pointer min-h-10"
              >
                {copiedFile ? <Check size={12} className="text-[var(--portal-emerald)]" /> : <Copy size={12} />}
                <span>{copiedFile ? 'Copied' : 'Copy File'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadFile}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface)] text-xs font-medium text-[var(--portal-ink)] hover:border-[var(--portal-accent)] cursor-pointer min-h-10"
              >
                <Download size={12} />
                <span>Download file</span>
              </button>
              <button
                type="button"
                onClick={handleResetStarter}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-surface)] text-xs font-medium text-[var(--portal-muted)] hover:text-[var(--portal-rose)] hover:border-[var(--portal-rose)] cursor-pointer min-h-10"
              >
                <RotateCcw size={12} />
                <span>Reset starter</span>
              </button>
            </div>
          </div>

          <MonacoCodeEditor
            namespace={mode}
            files={currentFiles}
            activeFile={resolvedActiveFile}
            readOnly={hydrating}
            onChange={(fileName, value) => handleCodeChange(value, fileName)}
            onReady={(api) => {
              editorApiRef.current = api;
              setEditorReady(Boolean(api));
            }}
            onCursorChange={setCursor}
            className="flex-1 min-h-[450px] bg-[var(--portal-surface)]"
            fallback={
              <div className="flex-1 flex flex-col bg-[var(--portal-surface)] min-h-[450px]">
                <label htmlFor="prizm-portal-code-editor" className="sr-only">
                  Editing {resolvedActiveFile}
                </label>
                <textarea
                  id="prizm-portal-code-editor"
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  readOnly={hydrating}
                  value={currentCode}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  className="prizm-portal-editor w-full flex-1 min-h-[450px] p-4 bg-transparent text-xs sm:text-[13px] text-[var(--portal-ink)] resize-none focus:outline-none"
                  placeholder={`Write ${resolvedActiveFile} here...`}
                />
              </div>
            }
          />

          <div className="px-4 py-2 border-t border-[var(--portal-border)] bg-[var(--portal-surface-muted)] flex items-center justify-between gap-3 text-xs text-[var(--portal-muted)] font-mono">
            <span className="truncate">
              {resolvedActiveFile}, {languageLabel(resolvedActiveFile)}
            </span>
            <span className="shrink-0 tabular-nums">
              {editorReady ? `Ln ${cursor.line}, Col ${cursor.column}, ` : ''}
              {currentCode.split('\n').length.toLocaleString()} lines
            </span>
          </div>
        </div>

        {/* Right Pane: Isolated Sandbox Preview + Console Drawer (none in Any language mode) */}
        {mode !== 'code' && (
        <div className="xl:col-span-6 rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm flex flex-col overflow-hidden min-h-[540px]">
          <div className="px-3.5 py-2.5 border-b border-[var(--portal-border)] bg-[var(--portal-surface-muted)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--portal-ink)]">
                {mode === 'web' ? 'Isolated Sandbox Preview' : 'Stylesheet Token Preview'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--portal-surface)] border border-[var(--portal-border)] text-[var(--portal-muted)]">
                sandbox=&quot;allow-scripts&quot;
              </span>
            </div>

            {/* Viewport Switcher */}
            <div
              className="inline-flex p-0.5 rounded-lg bg-[var(--portal-surface)] border border-[var(--portal-border)]"
              role="group"
              aria-label="Preview Viewport Width"
            >
              {[
                { id: 'desktop' as const, label: 'Desktop', icon: Monitor },
                { id: 'tablet' as const, label: 'Tablet', icon: Tablet },
                { id: 'mobile' as const, label: 'Mobile', icon: Smartphone },
              ].map((vp) => {
                const Icon = vp.icon;
                const active = viewport === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => setViewport(vp.id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer min-h-10 ${
                      active
                        ? 'bg-[var(--portal-accent)] text-[var(--color-field-ink)]'
                        : 'text-[var(--portal-muted)] hover:text-[var(--portal-ink)]'
                    }`}>
                    <Icon size={12} />
                    <span>{vp.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preview Stage */}
          <div className="flex-1 bg-[var(--portal-surface-muted)]/70 p-3 flex justify-center overflow-auto min-h-[340px]">
            <div
              className="h-full min-h-[320px] transition duration-200 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm overflow-hidden"
              style={{ width: VIEWPORT_WIDTHS[viewport], maxWidth: '100%' }}
            >
              <iframe
                ref={iframeRef}
                key={previewRunKey}
                sandbox="allow-scripts"
                title="Prizm Portal Sandbox Preview"
                srcDoc={debouncedSrcDoc}
                className="w-full h-full min-h-[320px] border-0 bg-[var(--portal-surface)] block"
              />
            </div>
          </div>

          {/* Collapsible Console Output Drawer */}
          <div className="border-t border-[var(--portal-border)] bg-[var(--portal-surface)]">
            <div className="px-3.5 py-2 bg-[var(--portal-surface-muted)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setConsoleOpen((prev) => !prev)}
                aria-expanded={consoleOpen}
                className="inline-flex items-center gap-2 text-xs font-medium text-[var(--portal-ink)] cursor-pointer"
              >
                <Terminal size={13} className="text-[var(--portal-accent)]" />
                <span>Console</span>
                <span className="px-1.5 py-0.5 rounded-full text-xs bg-[var(--portal-surface)] border border-[var(--portal-border)] text-[var(--portal-muted)] tabular-nums">
                  {consoleLogs.length}
                </span>
                {warnCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-xs bg-[var(--portal-surface-muted)] text-[var(--warning)] border border-[var(--portal-border)] tabular-nums">
                    {warnCount} warn
                  </span>
                )}
                {errorCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-xs bg-[var(--portal-surface-muted)] text-rose-700 border border-[var(--portal-border)] tabular-nums">
                    {errorCount} err
                  </span>
                )}
                {consoleOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
              </button>

              <button
                type="button"
                onClick={() => setConsoleLogs([])}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:bg-[var(--portal-surface)] cursor-pointer min-h-10"
              >
                <Trash2 size={11} />
                <span>Clear</span>
              </button>
            </div>

            {consoleOpen && (
              <div className="prizm-portal-code max-h-36 overflow-y-auto divide-y divide-[var(--portal-border)]/60 bg-[var(--portal-surface)] text-xs">
                {consoleLogs.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs text-[var(--portal-muted)]">
                    Console output from <code>console.log</code>, <code>console.warn</code>, and{' '}
                    <code>console.error</code> appears here.
                  </div>
                ) : (
                  consoleLogs.map((entry) => (
                    <div
                      key={entry.id}
                      className={`px-3.5 py-1.5 flex items-start gap-2.5 ${
                        entry.level === 'error'
                          ? 'bg-rose-50/70 text-rose-800'
                          : entry.level === 'warn'
                            ? 'bg-[var(--portal-surface-muted)]/70 text-[var(--warning)]'
                            : 'text-[var(--portal-ink)]'
                      }`}
                    >
                      <span className="text-xs text-[var(--portal-muted)] shrink-0 pt-0.5 tabular-nums">
                        {entry.timestamp}
                      </span>
                      <span className="text-xs font-bold shrink-0 pt-0.5 w-10">
                        {entry.level}
                      </span>
                      <span className="break-all whitespace-pre-wrap">{entry.text}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </section>
  );
}
