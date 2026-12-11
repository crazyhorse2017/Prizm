# Prizm desktop (Electron)

The Windows app. It runs the same React app as prizmstudios.app, loaded from local files, so the interface works without the website being up.

## How it fits together

- `main.mjs` (main process): windows, menus, dialogs, project files, and the `prizm://app` address.
  - Files under `prizm://app/` come from `renderer/` (the website build, `dist/client`). App routes such as `/explorer` get `index.html`. Paths outside the folder get a 404.
  - `prizm://app/api/*` is forwarded to `https://prizmstudios.app/api/*`, so signing in, saved work and the Marketplace use the live Worker. The sign-in cookie is kept by the main process, encrypted with Windows DPAPI (`safeStorage`) in `session.bin` under the app's user data folder, and never reaches the page. Offline, API calls get a 503 with `code: OFFLINE`.
  - HTML is served with the website's own Content-Security-Policy, read from `public/_headers`.
- `preload.cjs`: the only bridge. The page gets `window.prizmDesktop` with `saveProject`, `takePendingProject`, `onMenuCommand` and `onProjectOpened`, and no Node, `ipcRenderer` or file paths.
- `src/components/DesktopBridge.tsx` connects the File menu to the workspace; it renders nothing on the website.
- `src/utils/prizmProject.ts` writes and reads `.prizm` files (tests: `tests/suites/desktopProject.test.ts`).

## Security settings

`contextIsolation`, `sandbox` and `webSecurity` on and `nodeIntegration` off. IPC handlers accept only the main frame at `prizm://app`. The window can't navigate away from `prizm://app`: other links, Stripe Checkout included, open in the default browser (https and mailto only). New windows and `<webview>` are refused. Only the clipboard-write and fullscreen permissions are granted. DevTools are left out of packaged builds.

## .prizm projects

A ZIP with `manifest.json` (`{ "format": "prizm-project", "version": 1, "savedAt" }`) and `project.json` (`activeColor`, `palette`, `paletteNames`). Opened files are untrusted: size caps (50 MB file, 2 MB per JSON entry), stored or deflated entries only, every field validated, and files from a newer version are refused with a message. Saves go to a temporary file first, which then replaces the original, so a failed save never damages a project. File > Open, Save and Save As use Ctrl+O, Ctrl+S and Ctrl+Shift+S. Double-clicking a `.prizm` file opens it (installer file association), and a second launch hands the file to the open window.

## Build

The dev PC can't run unsigned Electron binaries (Smart App Control), so building and testing happen in GitHub Actions (`.github/workflows/desktop.yml`, Windows). The workflow:

1. Builds the website.
2. Copies `dist/client` to `desktop/renderer`.
3. Packages an NSIS installer with electron-builder.
4. Launches the packaged `Prizm.exe` with `PRIZM_SMOKE_OUT` set. The app checks that it rendered from disk, that the bridge is there and Node isn't, that `/api/health` returns 200 and that a route resolves. It then writes the result and exits.
5. Uploads the installer as the `Prizm-Setup-windows` artifact.

On a PC that can run Electron: build the site (`npm run build` in `prizm/`), then in `prizm/desktop/` run `npm ci`, `npm run renderer` and `npm start`.

Electron Forge was considered, but electron-builder needs one package and one config block for an NSIS installer with file associations, and the website build stays untouched.

## Not done yet

- Code signing. Until then, Windows SmartScreen warns about the installer, and Smart App Control blocks it.
- Automatic updates. These need signing and a release feed.
- App icon. It is the Electron default.
- Recent projects menu, notifications and crash reporting.
- Sign-up when Turnstile is on. The Turnstile widget is tied to the website's domain, so accounts are created on the website. Signing in works in the app.
- The workspaces shell (Color, Design, Developer) and the command palette. These are the next slice.
