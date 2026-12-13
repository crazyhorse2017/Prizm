import { useEffect } from 'react';
import { usePrizm } from '../context/PrizmContext.tsx';
import { MAX_PROJECT_BYTES, readProjectFile } from '../utils/prizmProject.ts';

/**
 * Opens .prizm projects the operating system hands to the installed web app
 * (manifest.webmanifest's file handler passes them through launchQueue, Chromium desktop browsers only).
 */
export default function ProjectFileHandler() {
  const { setActiveColor, setActivePalette, setPaletteColorNames, showToast } = usePrizm();

  useEffect(() => {
    const queue = (window as any).launchQueue;
    if (!queue?.setConsumer) return;
    queue.setConsumer(async (params: { files?: { getFile: () => Promise<File> }[] }) => {
      for (const handle of params.files || []) {
        const file = await handle.getFile();
        // Check the size before reading, so a huge file is never loaded into memory.
        if (file.size > MAX_PROJECT_BYTES) {
          showToast(`${file.name} is too large to be a Prizm project.`, 'error');
          continue;
        }
        const result = await readProjectFile(new Uint8Array(await file.arrayBuffer()));
        if (!result.ok) {
          showToast(result.error, 'error');
          continue;
        }
        setActiveColor(result.project.activeColor);
        setActivePalette(result.project.palette);
        setPaletteColorNames(result.project.paletteNames);
        showToast(`Opened ${file.name}`, 'success');
      }
    });
    // Register once; setters from context are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
