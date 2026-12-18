import { ContentDocumentPage } from '../components/legal/LegalPage.tsx';
import doc from '../../content/pages/privacy.json';

/** /privacy. The wording is in content/pages/privacy.json, edited in Pages CMS; keep it true to what the site does. */
export function PrivacyPage() {
  return <ContentDocumentPage doc={doc} />;
}
