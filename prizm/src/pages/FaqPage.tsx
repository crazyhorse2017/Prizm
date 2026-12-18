import { ContentDocumentPage } from '../components/legal/LegalPage.tsx';
import doc from '../../content/pages/faq.json';

/** /faq. The wording is in content/pages/faq.json, edited in Pages CMS; keep it true to what the site does. */
export function FaqPage() {
  return <ContentDocumentPage doc={doc} />;
}
