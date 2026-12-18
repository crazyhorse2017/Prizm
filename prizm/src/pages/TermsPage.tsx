import { ContentDocumentPage } from '../components/legal/LegalPage.tsx';
import doc from '../../content/pages/terms.json';

/** /terms. The wording is in content/pages/terms.json, edited in Pages CMS; keep it true to what the site does. */
export function TermsPage() {
  return <ContentDocumentPage doc={doc} />;
}
