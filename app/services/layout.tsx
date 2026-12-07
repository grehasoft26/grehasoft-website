import type { Metadata } from 'next';
import JsonLd from '@/components/seo/JsonLd';
import { breadcrumbId, webPageNode } from '@/lib/schema';
import { absoluteUrl, buildPageMetadata } from '@/lib/seo';

const SERVICES_TITLE = 'Our Services - IT & Creative Solutions | Grehasoft';
const SERVICES_DESCRIPTION =
  'Grehasoft combines custom software, digital marketing and visual branding services. Explore the full directory of our IT and creative services.';

// The page is a client component, so its metadata lives here.
// Title and description approved in Phase 4 (PHASE_4_METADATA_DRAFTS.md).
export const metadata: Metadata = buildPageMetadata({
  path: '/services',
  fallbackTitle: SERVICES_TITLE,
  fallbackOgTitle: 'Our Services - IT & Creative Solutions',
  fallbackDescription: SERVICES_DESCRIPTION,
});

const servicesCollectionJsonLd = {
  '@context': 'https://schema.org',
  ...webPageNode({
    type: 'CollectionPage',
    url: absoluteUrl('/services'),
    name: SERVICES_TITLE,
    description: SERVICES_DESCRIPTION,
    breadcrumbId: breadcrumbId(absoluteUrl('/services')),
  }),
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={servicesCollectionJsonLd} />
      {children}
    </>
  );
}
