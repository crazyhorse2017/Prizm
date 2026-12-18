import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { EditorLoadingSkeleton } from './IdeEditorSkeleton.tsx';
import { registerExtraLanguages } from './monacoExtraLanguages.ts';
import { ideLanguageForFile } from '../../data/ideLanguages.ts';

/**
 * Monaco (the editor behind VS Code) for the Developer Portal IDE.
 *
 * Monaco is loaded at runtime from a pinned jsDelivr build instead of being bundled, so the
 * Worker build stays small and needs no extra npm packages. Language workers (HTML / CSS / JS
 * IntelliSense + formatting) run from a same-origin blob URL that importScripts the CDN worker.
 * If the CDN can't be reached, the IDE falls back to a plain textarea so nobody loses work.
 */

export const MONACO_VERSION = '0.52.2';
const MONACO_BASE = `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/min/`;
const LOAD_TIMEOUT_MS = 15000;
const THEME_ID = 'prizm-portal-light';
// Monaco paints the editor itself and only accepts hex colors: a CSS var() here makes editor.create throw.
// These are --portal-surface and --portal-surface-muted (src/styles/developerPortal.css) converted to hex.
const PORTAL_SURFACE = '#FDFCFA';
const PORTAL_SURFACE_MUTED = '#EDECE7';

let monacoPromise: Promise<any> | null = null;

export function languageForFile(fileName: string): string {
  const known = ideLanguageForFile(fileName);
  if (known) return known.monaco;
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'html':
    case 'htm':
      return 'html';
    case 'css':
      return 'css';
    case 'scss':
      return 'scss';
    case 'less':
      return 'less';
    case 'js':
    case 'mjs':
    case 'cjs':
    case 'jsx':
      return 'javascript';
    case 'ts':
    case 'mts':
    case 'cts':
    case 'tsx':
      return 'typescript';
    case 'json':
    case 'jsonc':
      return 'json';
    case 'md':
    case 'markdown':
      return 'markdown';
    case 'yaml':
    case 'yml':
      return 'yaml';
    case 'py':
      return 'python';
    case 'sql':
      return 'sql';
    case 'svg':
    case 'xml':
      return 'xml';
    default:
      return 'plaintext';
  }
}

/**
 * One-time language-service setup. JSX/TSX parse because models keep their real file extension
 * in the URI (".tsx" / ".jsx"); diagnostics stay on, minus "cannot find module" noise for imports
 * the sandbox can't resolve. The TS worker only starts when a JS/TS file is actually opened.
 */
function configureLanguages(monaco: any) {
  const ts = monaco.languages?.typescript;
  if (!ts) return;
  const compilerOptions = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    jsx: ts.JsxEmit.Preserve,
    allowJs: true,
    allowNonTsExtensions: true,
    esModuleInterop: true,
    strict: true,
    lib: ['esnext', 'dom', 'dom.iterable'],
  };
  // Unresolved module imports, plus "JSX element implicitly has type any" (the sandbox ships no
  // React type definitions, so every JSX tag would otherwise be flagged).
  const ignoredCodes = [2307, 2792, 7016, 7026];
  ts.typescriptDefaults.setCompilerOptions(compilerOptions);
  ts.javascriptDefaults.setCompilerOptions({ ...compilerOptions, strict: false, checkJs: false });
  ts.typescriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation: false,
    diagnosticCodesToIgnore: ignoredCodes,
  });
  ts.javascriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: true, // plain JS: syntax errors only, no type nagging
    noSyntaxValidation: false,
    diagnosticCodesToIgnore: ignoredCodes,
  });
  ts.typescriptDefaults.setEagerModelSync(true);
  ts.javascriptDefaults.setEagerModelSync(true);
}

let workerBootstrapUrl: string | null = null;

/** Loads Monaco once per page. Rejects (and allows a retry) when the CDN is unreachable. */
export function loadMonaco(): Promise<any> {
  const w = window as any;
  if (w.monaco?.editor) return Promise.resolve(w.monaco);
  if (monacoPromise) return monacoPromise;

  monacoPromise = new Promise<any>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Monaco load timed out')), LOAD_TIMEOUT_MS);
    const done = (fn: () => void) => {
      window.clearTimeout(timer);
      fn();
    };

    // Workers are created lazily by Monaco (per language service, on first use). They all share one
    // same-origin bootstrap that pulls the versioned, browser-cached worker script from the CDN.
    w.MonacoEnvironment = {
      getWorkerUrl: () => {
        if (!workerBootstrapUrl) {
          const bootstrap =
            `self.MonacoEnvironment = { baseUrl: '${MONACO_BASE}' };\n` +
            `importScripts('${MONACO_BASE}vs/base/worker/workerMain.js');`;
          workerBootstrapUrl = URL.createObjectURL(new Blob([bootstrap], { type: 'text/javascript' }));
        }
        return workerBootstrapUrl;
      },
    };

    const startEditor = () => {
      const amdRequire = w.require;
      if (typeof amdRequire !== 'function' || typeof amdRequire.config !== 'function') {
        done(() => reject(new Error('Monaco loader missing')));
        return;
      }
      amdRequire.config({ paths: { vs: `${MONACO_BASE}vs` } });
      amdRequire(
        ['vs/editor/editor.main'],
        () =>
          done(() => {
            try {
              registerExtraLanguages(w.monaco);
            } catch {
              // extra highlighting is an enhancement; those files show as plain text without it
            }
            try {
              configureLanguages(w.monaco);
            } catch {
              // language defaults are an enhancement; the editor still works without them
            }
            resolve(w.monaco);
          }),
        (err: unknown) => done(() => reject(err instanceof Error ? err : new Error('Monaco failed to load')))
      );
    };

    const existing = document.querySelector('script[data-prizm-monaco-loader]');
    if (existing && typeof w.require?.config === 'function') {
      startEditor();
      return;
    }
    const script = document.createElement('script');
    script.src = `${MONACO_BASE}vs/loader.js`;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.prizmMonacoLoader = 'true';
    script.onload = startEditor;
    script.onerror = () => {
      script.remove(); // so a retry starts clean instead of stacking dead tags
      done(() => reject(new Error('Monaco loader failed to load')));
    };
    document.head.appendChild(script);
  }).catch((err) => {
    monacoPromise = null;
    throw err;
  });

  return monacoPromise;
}

let transpileCounter = 0;

/**
 * Compiles TypeScript to JavaScript with Monaco's own TypeScript worker, for the IDE preview.
 * Type errors don't stop it (the editor already underlines them). Rejects when Monaco can't load.
 */
export async function transpileTypeScript(source: string): Promise<string> {
  const monaco = await loadMonaco();
  const ts = monaco.languages?.typescript;
  if (!ts) throw new Error('TypeScript support is missing from the editor');
  const uri = monaco.Uri.parse(`inmemory://prizm-transpile/${++transpileCounter}.ts`);
  const model = monaco.editor.createModel(source, 'typescript', uri);
  try {
    const getWorker = await ts.getTypeScriptWorker();
    const worker = await getWorker(uri);
    const output = await worker.getEmitOutput(uri.toString());
    const js = output?.outputFiles?.find((f: { name: string }) => f.name.endsWith('.js'));
    if (!js) throw new Error('TypeScript produced no output');
    return String(js.text);
  } finally {
    model.dispose();
  }
}

function defineTheme(monaco: any) {
  monaco.editor.defineTheme(THEME_ID, {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '6B7385', fontStyle: 'italic' },
      { token: 'keyword', foreground: '6B4FBB' },
      { token: 'string', foreground: '0F7B5F' },
      { token: 'number', foreground: 'B4561B' },
      { token: 'tag', foreground: '1F5FBF' },
      { token: 'attribute.name', foreground: '8A4C9E' },
      { token: 'attribute.value', foreground: '0F7B5F' },
    ],
    colors: {
      'editor.background': PORTAL_SURFACE,
      'editor.lineHighlightBackground': '#F4F2FB',
      'editor.lineHighlightBorder': '#00000000',
      'editorLineNumber.foreground': '#9AA3B2',
      'editorLineNumber.activeForeground': '#3B4252',
      'editor.selectionBackground': '#D9D0F5',
      'editor.inactiveSelectionBackground': PORTAL_SURFACE_MUTED,
      'editorIndentGuide.background1': '#E6E9F0',
      'editorIndentGuide.activeBackground1': '#C3BAE6',
      'editorCursor.foreground': '#6B4FBB',
      'editorWidget.background': '#FFFFFF',
      'editorWidget.border': '#DDE1EA',
      'editorSuggestWidget.selectedBackground': PORTAL_SURFACE_MUTED,
    },
  });
}

export interface MonacoEditorApi {
  /** Runs "Format Document" on the active file (HTML / CSS / JS formatters). */
  format: () => void;
  focus: () => void;
}

export interface MonacoCodeEditorProps {
  /** Separates models of different workspaces (e.g. "web" vs "stylesheet" mode). */
  namespace: string;
  files: Record<string, string>;
  activeFile: string;
  readOnly?: boolean;
  onChange: (fileName: string, value: string) => void;
  onReady?: (api: MonacoEditorApi | null) => void;
  onCursorChange?: (position: { line: number; column: number }) => void;
  /** Basic editor rendered when Monaco cannot load (offline / CDN blocked), so no work is lost. */
  fallback: ReactNode;
  className?: string;
}

export function MonacoCodeEditor({
  namespace,
  files,
  activeFile,
  readOnly = false,
  onChange,
  onReady,
  onCursorChange,
  fallback,
  className = '',
}: MonacoCodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const modelsRef = useRef<Map<string, any>>(new Map());
  const applyingExternalRef = useRef(false);
  const onChangeRef = useRef(onChange);
  const onCursorRef = useRef(onCursorChange);
  const onReadyRef = useRef(onReady);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  /** 'load': the editor's files never arrived (network); 'start': they did, but the editor threw while starting. */
  const [failure, setFailure] = useState<'load' | 'start'>('load');
  /** Bumped by "Try again" after a failed load. */
  const [attempt, setAttempt] = useState(0);

  onChangeRef.current = onChange;
  onCursorRef.current = onCursorChange;
  onReadyRef.current = onReady;

  // Create the editor once per mount (file switches reuse it via models).
  useEffect(() => {
    let disposed = false;
    const disposables: any[] = [];
    setStatus('loading');
    let loaded = false;
    loadMonaco()
      .then((monaco) => {
        loaded = true;
        if (disposed || !hostRef.current) return;
        monacoRef.current = monaco;
        defineTheme(monaco);
        const editor = monaco.editor.create(hostRef.current, {
          model: null,
          theme: THEME_ID,
          automaticLayout: true,
          fixedOverflowWidgets: true,
          fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
          fontSize: 13,
          lineHeight: 21,
          tabSize: 2,
          insertSpaces: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          padding: { top: 12, bottom: 12 },
          renderLineHighlight: 'all',
          bracketPairColorization: { enabled: true },
          guides: { bracketPairs: 'active', indentation: true },
          matchBrackets: 'always',
          autoClosingBrackets: 'languageDefined',
          autoClosingQuotes: 'languageDefined',
          autoIndent: 'full',
          formatOnPaste: true,
          folding: true,
          foldingHighlight: true,
          showFoldingControls: 'mouseover',
          stickyScroll: { enabled: true },
          linkedEditing: true,
          suggest: { showWords: true },
          quickSuggestions: { other: true, comments: false, strings: true },
          wordWrap: 'off',
          ariaLabel: 'Code editor',
        });
        editorRef.current = editor;

        const formatNow = () => {
          void editor.getAction('editor.action.formatDocument')?.run();
        };
        // Ctrl/Cmd+S formats the file (drafts already autosave) instead of opening the browser's save dialog.
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, formatNow);

        disposables.push(
          editor.onDidChangeModelContent(() => {
            if (applyingExternalRef.current) return;
            const model = editor.getModel();
            if (!model) return;
            const fileName = String(model.__prizmFile || '');
            if (fileName) onChangeRef.current(fileName, model.getValue());
          }),
          editor.onDidChangeCursorPosition((e: any) => {
            onCursorRef.current?.({ line: e.position.lineNumber, column: e.position.column });
          })
        );
        setStatus('ready');
        onReadyRef.current?.({ format: formatNow, focus: () => editor.focus() });
      })
      .catch((err: unknown) => {
        console.error('[Prizm IDE] Code editor failed to start:', err);
        if (disposed) return;
        setFailure(loaded ? 'start' : 'load');
        setStatus('failed');
      });

    return () => {
      disposed = true;
      onReadyRef.current?.(null);
      for (const d of disposables) d?.dispose?.();
      editorRef.current?.dispose?.();
      editorRef.current = null;
      for (const model of modelsRef.current.values()) model?.dispose?.();
      modelsRef.current.clear();
    };
  }, [attempt]);

  // Keep one model per file (own undo history), sync external changes (hydration / reset), switch tabs.
  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (status !== 'ready' || !monaco || !editor) return;

    applyingExternalRef.current = true;
    try {
      for (const [fileName, value] of Object.entries(files)) {
        const key = `${namespace}/${fileName}`;
        let model = modelsRef.current.get(key);
        if (!model || model.isDisposed?.()) {
          model = monaco.editor.createModel(
            value,
            languageForFile(fileName),
            monaco.Uri.parse(`inmemory://prizm-portal/${encodeURIComponent(namespace)}/${encodeURIComponent(fileName)}`)
          );
          model.__prizmFile = fileName;
          model.updateOptions({ tabSize: 2, insertSpaces: true });
          modelsRef.current.set(key, model);
        } else if (model.getValue() !== value) {
          // External replacement (draft hydration or reset): keep it undoable.
          model.pushEditOperations([], [{ range: model.getFullModelRange(), text: value }], () => null);
        }
      }
      const activeModel = modelsRef.current.get(`${namespace}/${activeFile}`);
      if (activeModel && editor.getModel() !== activeModel) {
        editor.setModel(activeModel);
        const pos = editor.getPosition();
        if (pos) onCursorRef.current?.({ line: pos.lineNumber, column: pos.column });
      }
    } finally {
      applyingExternalRef.current = false;
    }
  }, [status, namespace, files, activeFile]);

  useEffect(() => {
    editorRef.current?.updateOptions({ readOnly });
  }, [readOnly, status]);

  // The wrapper always reserves the editor's full size, so loading -> ready causes no layout shift.
  return (
    <div className={`relative ${className}`}>
      <div ref={hostRef} className={`absolute inset-0 ${status === 'ready' ? '' : 'invisible'}`} />
      {status === 'loading' ? <EditorLoadingSkeleton /> : null}
      {status === 'failed' ? (
        <div className="absolute inset-0 flex flex-col">
          <div
            role="alert"
            className="flex items-center justify-between gap-3 px-3.5 py-2 border-b border-[var(--portal-border)] bg-[var(--portal-surface-muted)] text-xs text-amber-900"
          >
            <span>
              {failure === 'load'
                ? "The full editor couldn't load (offline or blocked network)."
                : 'The full editor ran into an error while starting.'}{' '}
              You're on the basic editor; your work still autosaves.
            </span>
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="shrink-0 px-2.5 py-1 rounded-md border border-amber-300 bg-[var(--portal-surface)] font-medium hover:bg-[var(--portal-surface-muted)] cursor-pointer min-h-10"
            >
              Try again
            </button>
          </div>
          {fallback}
        </div>
      ) : null}
    </div>
  );
}
