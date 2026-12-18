import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Download,
  HardDrive,
  Monitor,
  Play,
  RotateCcw,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  WandSparkles,
  X,
} from 'lucide-react';
import { MonacoCodeEditor, languageForFile, transpileTypeScript } from './MonacoCodeEditor.tsx';
import type { MonacoEditorApi } from './MonacoCodeEditor.tsx';
import { usePrizm } from '../../context/PrizmContext.tsx';
import { apiClient } from '../../utils/apiClient.ts';
import { persistPortalIdeDraft, readPortalIdeDraft } from '../../utils/cookieConsent.ts';
import { copyTextToClipboard, downloadTextFile } from '../../utils/exportHelpers.ts';
import { fillTokens } from '../../utils/content.ts';
import { CustomSelect } from '../../components/ui/CustomSelect.tsx';
import { IDE_LANGUAGES, ideLanguageForFile } from '../../data/ideLanguages.ts';
import type { IdeLanguage } from '../../data/ideLanguages.ts';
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
  webDraftToSinglePage,
} from './defaultIdeTemplates.ts';
import {
  buildPagePreview,
  buildPythonPreview,
  buildScriptPreview,
  parseDataFile,
  previewKindFor,
} from './codePreview.ts';
import { DataTreePreview } from './DataTreePreview.tsx';
import { withHostedImages } from '../../utils/marketplaceMedia.ts';
import type { PortalIdeDraft, PortalIdeDraftMode, UserProfile } from '../../types/prizm.ts';
import copy from '../../../content/pages/live-ide.json';

export interface LoadedPortalAsset {
  itemId: string;
  title: string;
  files: Record<string, string>;
  badge?: string;
  runnableInIde?: boolean;
}

/**
 * Which editor this is. 'code' is the Live IDE at /dev: one file in any of the IDE languages, or a
 * Marketplace item's three web files when one is opened from the catalog. 'stylesheet' is the
 * Stylesheet Studio at /design/stylesheets.
 */
export type IdeWorkspace = 'code' | 'stylesheet';

export interface DeveloperPortalIdeProps {
  user: UserProfile;
  workspace?: IdeWorkspace;
  loadedAsset?: LoadedPortalAsset | null;
  onClearLoadedAsset?: () => void;
  showToast: (message: string, type?: string) => void;
  /** Off when the page around the editor already shows its name and description. */
  showIntro?: boolean;
}

/** The Stylesheet Studio's draft row (one per account), kept apart from the Live IDE's scratch draft. */
export const STYLESHEET_DRAFT_ITEM_ID = '__stylesheet__';
const SCRATCH_ITEM_ID = '__scratch__';
/** The Live IDE's languages other than the open one, one file each (see worker/portal.ts). */
const LANGUAGES_DRAFT_ITEM_ID = '__languages__';

type LanguageMemory = { files: Record<string, string>; updatedAt: string };

/** Reads a saved languages draft (local or from the account), keeping only real IDE language files. */
function readLanguageMemory(candidate: unknown): LanguageMemory | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const raw = (candidate as { files?: unknown }).files;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const files: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'string' && ideLanguageForFile(key)) files[key] = value;
  }
  const updatedAt = (candidate as { updatedAt?: unknown }).updatedAt;
  return { files, updatedAt: typeof updatedAt === 'string' ? updatedAt : '' };
}

type SaveStatus = 'idle' | 'saving' | 'cloud' | 'local' | 'failed';
type PreviewViewport = 'desktop' | 'tablet' | 'mobile';
type DataResult = { ok: true; value: unknown } | { ok: false; error: string };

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

const HTML_LANGUAGE = IDE_LANGUAGES.find((l) => l.id === 'html') ?? IDE_LANGUAGES[0];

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

/** A short page for the preview frame when there is nothing to run yet, or the run couldn't start. */
function notePage(text: string): string {
  const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return buildSandboxSrcDoc({
    'index.html': `<p style="font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#5b6474;margin:16px">${safe}</p>`,
    'styles.css': '',
    'app.js': '',
  });
}

/** Fits a saved draft to this editor's mode, or returns null when the draft belongs to another one. */
function filesFromDraft(mode: PortalIdeDraftMode, draft: PortalIdeDraft | null): Record<string, string> | null {
  if (!draft) return null;
  if (draft.mode === mode) return normalizeDraftFiles(mode, draft.files);
  if (mode === 'code' && draft.mode === 'web') {
    // Scratch work from the retired Web sandbox mode becomes one HTML page; an untouched starter is dropped.
    const web = normalizeDraftFiles('web', draft.files);
    if (WEB_FILE_KEYS.every((k) => web[k] === DEFAULT_WEB_FILES[k])) return null;
    return { [HTML_LANGUAGE.file]: webDraftToSinglePage(web) };
  }
  return null;
}

function asDraft(candidate: unknown): PortalIdeDraft | null {
  return mergeLatestDraft(candidate, null);
}

export function DeveloperPortalIde(props: DeveloperPortalIdeProps) {
  const workspace = props.workspace ?? 'code';
  const mode: PortalIdeDraftMode = workspace === 'stylesheet' ? 'stylesheet' : props.loadedAsset ? 'web' : 'code';
  // A fresh editor per mode, so one mode's files never flash inside another's layout.
  return <IdeEditor key={mode} {...props} mode={mode} />;
}

function IdeEditor({
  user,
  mode,
  loadedAsset = null,
  onClearLoadedAsset,
  showToast,
  showIntro = true,
}: DeveloperPortalIdeProps & { mode: PortalIdeDraftMode }) {
  const { openConfirm } = usePrizm();

  const activeItemId =
    mode === 'stylesheet' ? STYLESHEET_DRAFT_ITEM_ID : loadedAsset?.itemId || SCRATCH_ITEM_ID;
  // Local drafts live under one key per scope: the Studio's own, so it never overwrites the Live IDE's.
  const draftScope = mode === 'stylesheet' ? `stylesheet_${user.id}` : user.id;
  const languagesScope = `languages_${user.id}`;
  // Templates' relative images/ paths point at Prizm's hosted copies while they run here (ref: read at call time)
  const mediaItemRef = useRef<string>('');
  mediaItemRef.current = loadedAsset?.itemId || '';
  const srcDocFor = (files: Record<string, string | undefined>) =>
    mediaItemRef.current ? withHostedImages(buildSandboxSrcDoc(files), mediaItemRef.current) : buildSandboxSrcDoc(files);

  const baselineFiles = useCallback((): Record<string, string> => {
    if (mode === 'web') return loadedAsset ? normalizeDraftFiles('web', loadedAsset.files) : { ...DEFAULT_WEB_FILES };
    if (mode === 'stylesheet') return { ...DEFAULT_STYLESHEET_FILES };
    return { ...DEFAULT_CODE_FILES };
  }, [mode, loadedAsset]);

  const [files, setFiles] = useState<Record<string, string>>(baselineFiles);
  const [activeFile, setActiveFile] = useState<string>(() => Object.keys(baselineFiles())[0]);
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [consoleOpen, setConsoleOpen] = useState<boolean>(true);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [hydrating, setHydrating] = useState<boolean>(true);
  const [copiedFile, setCopiedFile] = useState<boolean>(false);
  const [previewRunKey, setPreviewRunKey] = useState<number>(0);
  const [debouncedSrcDoc, setDebouncedSrcDoc] = useState<string>('');
  const [dataResult, setDataResult] = useState<DataResult | null>(null);

  const [editorReady, setEditorReady] = useState<boolean>(false);
  const [cursor, setCursor] = useState<{ line: number; column: number }>({ line: 1, column: 1 });
  const editorApiRef = useRef<MonacoEditorApi | null>(null);
  const languageMemoryRef = useRef<LanguageMemory>({ files: {}, updatedAt: '' });

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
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

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearPendingSaveTimer();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, [clearPendingSaveTimer]);

  const scheduleDraftSave = useCallback(
    (nextFiles: Record<string, string>) => {
      const fullFiles = normalizeDraftFiles(mode, nextFiles);
      const targetUserId = user.id;
      const targetItemId = activeItemId;
      const updatedAt = new Date().toISOString();

      const savedLocal = persistPortalIdeDraft(draftScope, {
        itemId: targetItemId,
        mode,
        files: fullFiles,
        updatedAt,
      });

      setSaveStatus('saving');
      clearPendingSaveTimer();

      saveTimerRef.current = window.setTimeout(async () => {
        saveTimerRef.current = null;
        const stillHere = () =>
          mountedRef.current &&
          activeContextRef.current.userId === targetUserId &&
          activeContextRef.current.itemId === targetItemId;
        try {
          const res = await apiClient.savePortalDraft({ itemId: targetItemId, mode, files: fullFiles });
          if (!stillHere()) return;
          setSaveStatus(res.ok ? 'cloud' : savedLocal ? 'local' : 'failed');
        } catch {
          if (stillHere()) setSaveStatus(savedLocal ? 'local' : 'failed');
        }
      }, 600);
    },
    [mode, user.id, activeItemId, draftScope, clearPendingSaveTimer]
  );
  const scheduleDraftSaveRef = useRef(scheduleDraftSave);
  scheduleDraftSaveRef.current = scheduleDraftSave;

  // Hydrate from the consent-exempt local draft and the D1 draft (newest wins)
  useEffect(() => {
    let cancelled = false;
    const token = ++hydrationTokenRef.current;
    clearPendingSaveTimer();
    setHydrating(true);
    setConsoleLogs([]);

    const rawLocal = readPortalIdeDraft(draftScope);
    const localItemId = rawLocal && typeof rawLocal === 'object' ? rawLocal.itemId : undefined;
    const localMatches =
      activeItemId === SCRATCH_ITEM_ID ? !localItemId || localItemId === SCRATCH_ITEM_ID : localItemId === activeItemId;
    const local = localMatches ? asDraft(rawLocal) : null;

    const applyFiles = (next: Record<string, string>) => {
      setFiles(next);
      setActiveFile(Object.keys(next)[0]);
    };
    const localFiles = filesFromDraft(mode, local);
    applyFiles(localFiles ?? baselineFiles());
    setSaveStatus(localFiles ? 'local' : 'idle');

    (async () => {
      const fetchDraft = async (itemId: string): Promise<PortalIdeDraft | null> => {
        try {
          const res = await apiClient.getPortalDraft(itemId);
          return res.ok && res.data?.draft ? res.data.draft : null;
        } catch {
          return null;
        }
      };
      const remote = await fetchDraft(activeItemId);

      // The Live IDE's other languages: newest of this browser's copy and the account's wins.
      if (mode === 'code') {
        const localLanguages = readLanguageMemory(readPortalIdeDraft(languagesScope));
        const remoteLanguages = readLanguageMemory(await fetchDraft(LANGUAGES_DRAFT_ITEM_ID));
        if (cancelled || !mountedRef.current || hydrationTokenRef.current !== token) return;
        const localMs = Date.parse(localLanguages?.updatedAt ?? '') || 0;
        const remoteMs = Date.parse(remoteLanguages?.updatedAt ?? '') || 0;
        const newest = remoteLanguages && (!localLanguages || remoteMs >= localMs) ? remoteLanguages : localLanguages;
        languageMemoryRef.current = newest ?? { files: {}, updatedAt: '' };
        // Code kept only in this browser by the earlier version goes up to the account now.
        if (newest && newest === localLanguages && Object.keys(newest.files).length > 0) {
          void apiClient.savePortalDraft({ itemId: LANGUAGES_DRAFT_ITEM_ID, mode: 'code', files: newest.files });
        }
      }

      // Stylesheets made before the Studio moved to /design were saved as the Live IDE's scratch draft.
      let legacy: PortalIdeDraft | null = null;
      if (mode === 'stylesheet' && !remote && !local) {
        const oldLocal = readPortalIdeDraft(user.id);
        const oldLocalScratch =
          oldLocal && (!oldLocal.itemId || oldLocal.itemId === SCRATCH_ITEM_ID) ? oldLocal : null;
        const old = mergeLatestDraft(oldLocalScratch, await fetchDraft(SCRATCH_ITEM_ID));
        legacy = old?.mode === 'stylesheet' ? old : null;
      }

      if (cancelled || !mountedRef.current || hydrationTokenRef.current !== token) return;

      const merged = mergeLatestDraft(local, remote);
      const fromMerged = filesFromDraft(mode, merged);
      const fromRemote = filesFromDraft(mode, remote);
      const fromLegacy = filesFromDraft(mode, legacy);
      const next = fromMerged ?? fromRemote ?? localFiles ?? fromLegacy;
      applyFiles(next ?? baselineFiles());

      if (fromLegacy && next === fromLegacy) {
        scheduleDraftSaveRef.current(fromLegacy); // copy it to the Studio's own draft
      } else if (next) {
        const cameFromRemote = Boolean(remote) && next !== localFiles;
        setSaveStatus(cameFromRemote ? 'cloud' : 'local');
      } else {
        setSaveStatus('idle');
      }

      setPreviewRunKey((prev) => prev + 1);
      setHydrating(false);
    })();

    return () => {
      cancelled = true;
      clearPendingSaveTimer();
    };
  }, [user.id, mode, activeItemId, draftScope, baselineFiles, clearPendingSaveTimer]);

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

  const currentFileKeys: readonly string[] =
    mode === 'web' ? WEB_FILE_KEYS : mode === 'stylesheet' ? STYLESHEET_FILE_KEYS : Object.keys(files);
  const codeLanguage: IdeLanguage =
    (mode === 'code' && ideLanguageForFile(Object.keys(files)[0])) || IDE_LANGUAGES[0];
  const resolvedActiveFile = currentFileKeys.includes(activeFile) ? activeFile : currentFileKeys[0];
  const currentCode = files[resolvedActiveFile] ?? '';
  const previewKind = mode === 'code' ? previewKindFor(codeLanguage) : 'page';
  const usesFrame = previewKind === 'page' || previewKind === 'script' || previewKind === 'python';
  const hasPreview = previewKind !== 'none';

  /** The preview document for the current files; null when this file only runs on Run (Python). */
  const buildPreview = useCallback(
    async (forRun: boolean): Promise<string | null> => {
      if (mode === 'stylesheet') return buildStylesheetPreviewHtml(files);
      if (mode === 'web') return srcDocFor(files);
      const code = files[codeLanguage.file] ?? '';
      if (previewKind === 'page') return buildPagePreview(codeLanguage, code);
      if (previewKind === 'python') {
        return forRun
          ? buildPythonPreview(codeLanguage.file, code)
          : notePage(fillTokens(copy.preview.python_ready, { file: codeLanguage.file }));
      }
      if (previewKind === 'script') {
        if (codeLanguage.id !== 'typescript') return buildScriptPreview(codeLanguage.file, code);
        try {
          return buildScriptPreview(codeLanguage.file, await transpileTypeScript(code));
        } catch {
          return notePage(copy.preview.typescript_failed);
        }
      }
      return null;
    },
    // srcDocFor reads a ref, so it is not a dependency
    [mode, files, codeLanguage, previewKind]
  );

  // Live preview: refresh a moment after typing stops. Python waits for Run (it downloads ~10 MB);
  // its placeholder only changes when the language does.
  const autoPreviewKey = previewKind === 'python' ? `python:${codeLanguage.id}` : files;
  useEffect(() => {
    if (hydrating) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (previewKind === 'data') {
        const result = await parseDataFile(codeLanguage, files[codeLanguage.file] ?? '');
        if (!cancelled && mountedRef.current) setDataResult(result);
        return;
      }
      if (!usesFrame) return;
      const doc = await buildPreview(false);
      if (cancelled || !mountedRef.current || doc === null) return;
      setConsoleLogs([]);
      setDebouncedSrcDoc(doc);
    }, codeLanguage.id === 'typescript' ? 400 : 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // autoPreviewKey stands in for files when Python must not rerun on every edit
  }, [autoPreviewKey, hydrating, previewKind, usesFrame]);

  const handleCodeChange = (nextValue: string, fileName: string = resolvedActiveFile) => {
    if (hydrating) return;
    if (!currentFileKeys.includes(fileName)) return;
    const next = mode === 'code' ? { [fileName]: nextValue } : normalizeDraftFiles(mode, { ...files, [fileName]: nextValue });
    setFiles(next);
    scheduleDraftSave(next);
  };

  const handleCopyFile = async () => {
    if (mode === 'web' && activeItemId !== SCRATCH_ITEM_ID) void apiClient.logPortalActivity(activeItemId, 'copy');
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
    if (mode === 'web' && activeItemId !== SCRATCH_ITEM_ID) void apiClient.logPortalActivity(activeItemId, 'download');
    showToast(`Downloaded ${resolvedActiveFile}`, 'success');
  };

  const handleResetStarter = async () => {
    const label =
      mode === 'code'
        ? `Reset ${codeLanguage.file} back to the ${codeLanguage.label} starter?`
        : mode === 'web' && loadedAsset
          ? `Reset "${loadedAsset.title}" back to its unlocked source files?`
          : 'Reset your stylesheets back to the starter tokens?';

    const confirmed = await openConfirm({
      title: 'Reset Workspace Files?',
      message: label,
      confirmLabel: 'Reset Files',
      cancelLabel: 'Keep Edits',
      destructive: true,
    });
    if (!confirmed) return;

    const resetMap = mode === 'code' ? { [codeLanguage.file]: codeLanguage.starter } : baselineFiles();
    setFiles(resetMap);
    setConsoleLogs([]);
    setPreviewRunKey((prev) => prev + 1);
    scheduleDraftSave(resetMap);
    showToast('Workspace reset to starter files', 'info');
  };

  // Each language keeps its own file. Switching shows the target's code from last time or its starter,
  // and saves what was in the language being left, to this browser and the account.
  const handleLanguageChange = (id: string) => {
    const lang = IDE_LANGUAGES.find((l) => l.id === id);
    if (!lang || hydrating || lang.id === codeLanguage.id) return;
    const memory: Record<string, string> = { ...languageMemoryRef.current.files };
    const leaving = files[codeLanguage.file] ?? '';
    if (leaving.trim() === '' || leaving === codeLanguage.starter) delete memory[codeLanguage.file];
    else memory[codeLanguage.file] = leaving;
    const updatedAt = new Date().toISOString();
    languageMemoryRef.current = { files: memory, updatedAt };
    persistPortalIdeDraft(languagesScope, { itemId: LANGUAGES_DRAFT_ITEM_ID, mode: 'code', files: memory, updatedAt });
    void apiClient
      .savePortalDraft({ itemId: LANGUAGES_DRAFT_ITEM_ID, mode: 'code', files: memory })
      .then((res) => {
        if (!res.ok && mountedRef.current) setSaveStatus('local');
      })
      .catch(() => {
        if (mountedRef.current) setSaveStatus('local');
      });
    const remembered = memory[lang.file];
    const next = { [lang.file]: typeof remembered === 'string' ? remembered : lang.starter };
    setFiles(next);
    setActiveFile(lang.file);
    setDataResult(null);
    scheduleDraftSave(next);
  };

  const handleRunPreview = async () => {
    const doc = await buildPreview(true);
    if (doc === null || !mountedRef.current) return;
    setConsoleLogs([]);
    setDebouncedSrcDoc(doc);
    setPreviewRunKey((prev) => prev + 1);
  };

  const errorCount = consoleLogs.filter((l) => l.level === 'error').length;
  const warnCount = consoleLogs.filter((l) => l.level === 'warn').length;

  const heading =
    mode === 'stylesheet' ? copy.stylesheet.title : mode === 'web' && loadedAsset ? loadedAsset.title : copy.code.title;
  const description =
    mode === 'stylesheet'
      ? copy.stylesheet.description
      : mode === 'web'
        ? copy.marketplace.description
        : fillTokens(copy.code.description, { count: IDE_LANGUAGES.length });
  const previewTitle =
    mode === 'stylesheet'
      ? 'Token preview'
      : previewKind === 'data'
        ? copy.preview.data_title
        : previewKind === 'python'
          ? 'Python output'
          : 'Preview';

  return (
    <section className="space-y-4">
      {/* What this editor is for */}
      <div className="rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] p-3.5 sm:p-4 shadow-sm flex flex-wrap items-start justify-between gap-3">
        {showIntro ? (
        <div className="min-w-0 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-[var(--portal-ink)]">{heading}</h2>
            {mode === 'web' && loadedAsset && onClearLoadedAsset && (
              <button
                type="button"
                onClick={onClearLoadedAsset}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-[var(--portal-muted)] hover:text-[var(--portal-ink)] hover:bg-[var(--portal-surface-muted)] cursor-pointer min-h-10"
              >
                <X size={13} />
                <span>Close item, back to Live IDE</span>
              </button>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--portal-muted)]">{description}</p>
        </div>
        ) : null}

        {/* Autosave Status + Run */}
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              saveStatus === 'cloud'
                ? 'bg-[var(--portal-surface-muted)] text-[var(--success)] border-[var(--portal-border)]'
                : saveStatus === 'saving'
                  ? 'bg-violet-50 text-violet-700 border-violet-200'
                  : saveStatus === 'local'
                    ? 'bg-[var(--portal-surface-muted)] text-[var(--portal-accent)] border-[var(--portal-border)]'
                    : saveStatus === 'failed'
                      ? 'bg-[var(--portal-surface-muted)] text-[var(--portal-rose)] border-[var(--portal-border)]'
                      : 'bg-[var(--portal-surface-muted)] text-[var(--portal-muted)] border-[var(--portal-border)]'
            }`}
            aria-live="polite"
          >
            {saveStatus === 'local' || saveStatus === 'failed' ? <HardDrive size={12} /> : <Cloud size={12} />}
            <span>
              {hydrating
                ? 'Loading Draft...'
                : saveStatus === 'saving'
                  ? 'Autosaving...'
                  : saveStatus === 'cloud'
                    ? 'Saved to your account'
                    : saveStatus === 'local'
                      ? 'Saved in this browser'
                      : saveStatus === 'failed'
                        ? 'Not saved'
                      : 'Ready'}
            </span>
          </div>

          {usesFrame && (
            <button
              type="button"
              onClick={() => void handleRunPreview()}
              disabled={hydrating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--portal-accent)] text-[var(--color-field-ink)] text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer shadow-sm min-h-10 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Play size={13} />
              <span>{previewKind === 'python' ? `Run ${codeLanguage.file}` : 'Run preview'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split-Pane Editor & Isolated Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left Pane: Code Editor */}
        <div className={`${hasPreview ? 'xl:col-span-6' : 'xl:col-span-12'} rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm flex flex-col overflow-hidden min-h-[540px]`}>
          <div className="px-3.5 py-2.5 border-b border-[var(--portal-border)] bg-[var(--portal-surface-muted)] flex flex-wrap items-center justify-between gap-2">
            {/* File Tabs, or the language picker for a single-file draft */}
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
            <div className="flex flex-wrap items-center gap-1.5">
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

          {!hasPreview && (
            <p className="px-3.5 py-2 border-b border-[var(--portal-border)] text-xs leading-relaxed text-[var(--portal-muted)]">
              {fillTokens(copy.preview.no_preview, { language: codeLanguage.label })}
            </p>
          )}

          <MonacoCodeEditor
            namespace={mode}
            files={files}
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

        {/* Right Pane: the parsed-data tree */}
        {previewKind === 'data' && (
          <div className="xl:col-span-6 rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm flex flex-col overflow-hidden min-h-[540px]">
            <div className="px-3.5 py-2.5 border-b border-[var(--portal-border)] bg-[var(--portal-surface-muted)] min-h-[61px] flex items-center">
              <span className="text-xs font-bold text-[var(--portal-ink)]">{previewTitle}</span>
            </div>
            <div className="flex-1 overflow-auto" aria-live="polite">
              {dataResult === null ? null : dataResult.ok ? (
                <DataTreePreview value={dataResult.value} />
              ) : (
                <div className="p-3.5 text-xs text-[var(--portal-ink)]">
                  <p className="font-bold text-[var(--portal-rose)]">
                    {fillTokens(copy.preview.data_error, { language: codeLanguage.label })}
                  </p>
                  <pre className="prizm-portal-code mt-2 whitespace-pre-wrap break-words text-[var(--portal-ink)]">
                    {dataResult.error}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right Pane: Isolated Sandbox Preview + Console Drawer */}
        {usesFrame && (
          <div className="xl:col-span-6 rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-surface)] shadow-sm flex flex-col overflow-hidden min-h-[540px]">
            <div className="px-3.5 py-2.5 border-b border-[var(--portal-border)] bg-[var(--portal-surface-muted)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--portal-ink)]">{previewTitle}</span>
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
                  title={`${heading} preview`}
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
                  className="inline-flex items-center gap-2 text-xs font-medium text-[var(--portal-ink)] cursor-pointer min-h-10"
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
                <div className="prizm-portal-code max-h-36 overflow-y-auto divide-y divide-[var(--portal-border)]/60 bg-[var(--portal-surface)] text-xs" aria-live="polite">
                  {consoleLogs.length === 0 ? (
                    <div className="px-3.5 py-3 text-xs text-[var(--portal-muted)]">
                      {previewKind === 'python' ? (
                        <>Errors and warnings from Python appear here; printed output shows above.</>
                      ) : (
                        <>
                          Console output from <code>console.log</code>, <code>console.warn</code>, and{' '}
                          <code>console.error</code> appears here.
                        </>
                      )}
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
