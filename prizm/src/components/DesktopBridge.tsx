import { useEffect, useRef } from 'react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { MAX_PROJECT_BYTES, buildProjectFile, readProjectFile } from '../utils/prizmProject.ts';

/** The narrow API desktop/preload.cjs exposes. Absent on the website, so this component renders nothing there. */
interface PrizmDesktopApi {
  saveProject: (bytes: Uint8Array, options: { saveAs: boolean }) => Promise<{ ok: boolean; name?: string; canceled?: boolean; error?: string }>;
  takePendingProject: () => Promise<OpenedProject | null>;
  onMenuCommand: (cb: (command: string) => void) => () => void;
  onProjectOpened: (cb: (opened: OpenedProject) => void) => () => void;
}
interface OpenedProject {
  ok: boolean;
  name?: string;
  bytes?: Uint8Array;
  error?: string;
}

export function getDesktopApi(): PrizmDesktopApi | null {
  return typeof window !== 'undefined' ? ((window as any).prizmDesktop as PrizmDesktopApi) || null : null;
}

/**
 * Opens .prizm projects: from the desktop app's File menu, and from the operating system when Prizm is
 * installed from the browser (manifest.webmanifest's file handler hands files over through launchQueue).
 */
export default function DesktopBridge() {
  const { activeColor, activePalette, paletteColorNames, setActiveColor, setActivePalette, setPaletteColorNames, showToast } = usePrizm();
  // Menu events outlive renders, so they read the latest state through a ref.
  const latest = useRef({ activeColor, activePalette, paletteColorNames });
  latest.current = { activeColor, activePalette, paletteColorNames };
  const api = getDesktopApi();

  const apply = async (opened: OpenedProject | null) => {
    if (!opened) return;
    if (!opened.ok || !opened.bytes) {
      showToast(opened.error || 'Could not open that project.', 'error');
      return;
    }
    const result = await readProjectFile(opened.bytes);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    setActiveColor(result.project.activeColor);
    setActivePalette(result.project.palette);
    setPaletteColorNames(result.project.paletteNames);
    showToast(`Opened ${opened.name}`, 'success');
  };

  // Installed web app: files the OS opens with Prizm arrive here (Chromium desktop browsers).
  useEffect(() => {
    const queue = (window as any).launchQueue;
    if (api || !queue?.setConsumer) return;
    queue.setConsumer(async (params: { files?: { getFile: () => Promise<File> }[] }) => {
      for (const handle of params.files || []) {
        const file = await handle.getFile();
        // Check the size before reading, so a huge file is never loaded into memory.
        if (file.size > MAX_PROJECT_BYTES) {
          await apply({ ok: false, error: `${file.name} is too large to be a Prizm project.` });
          continue;
        }
        await apply({ ok: true, name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!api) return;
    const save = async (saveAs: boolean) => {
      const s = latest.current;
      const bytes = buildProjectFile({ activeColor: s.activeColor, palette: s.activePalette, paletteNames: s.paletteColorNames });
      const res = await api.saveProject(bytes, { saveAs });
      if (res.ok) showToast(`Saved ${res.name}`, 'success');
      else if (!res.canceled) showToast(res.error || 'Could not save the project.', 'error');
    };
    const offMenu = api.onMenuCommand((command) => {
      if (command === 'save-project') void save(false);
      if (command === 'save-project-as') void save(true);
    });
    const offOpen = api.onProjectOpened((opened) => void apply(opened));
    void api.takePendingProject().then(apply);
    return () => {
      offMenu();
      offOpen();
    };
    // Subscribe once; setters from context are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
