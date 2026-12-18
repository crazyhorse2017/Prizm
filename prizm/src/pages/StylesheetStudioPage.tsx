import { Suspense, lazy } from 'react';
import { LogIn } from 'lucide-react';
import { usePrizm } from '../context/PrizmContext.tsx';
import copy from '../../content/pages/live-ide.json';
import { IdeWorkspaceSkeleton } from './developer-portal/IdeEditorSkeleton.tsx';
import '../styles/developerPortal.css';

// The editor (and Monaco, which it loads from the CDN) is fetched only once someone is signed in.
const DeveloperPortalIde = lazy(() =>
  import('./developer-portal/DeveloperPortalIde.tsx').then((m) => ({ default: m.DeveloperPortalIde }))
);

/**
 * /design/stylesheets: design tokens written as CSS, SCSS and a Tailwind theme, previewed on sample
 * components. Free with an account (drafts save to it). The editor keeps the Developer Portal's light
 * code theme, since Monaco paints its own colours.
 */
export function StylesheetStudioPage() {
  const { user, requireAuth, showToast } = usePrizm();

  return (
    <div className="space-y-6">
      <header className="max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] prizm-ui-noselect">{copy.stylesheet.title}</h1>
        <p className="mt-2 text-base text-[var(--text-secondary)]">{copy.stylesheet.description}</p>
      </header>

      {user ? (
        <div className="prizm-portal-theme border border-[var(--border)] p-3 sm:p-4">
          <Suspense fallback={<IdeWorkspaceSkeleton />}>
            <DeveloperPortalIde user={user} workspace="stylesheet" showToast={showToast} showIntro={false} />
          </Suspense>
        </div>
      ) : (
        <div className="border border-[var(--border)] bg-[var(--surface)] p-5 max-w-3xl">
          <p className="text-sm text-[var(--text)]">{copy.stylesheet.sign_in}</p>
          <button
            type="button"
            onClick={() => requireAuth(copy.stylesheet.sign_in)}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 min-h-11 bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <LogIn size={16} aria-hidden="true" />
            <span>Sign in or create an account</span>
          </button>
        </div>
      )}
    </div>
  );
}
