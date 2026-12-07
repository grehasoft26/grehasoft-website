import { serializeJsonLd, type JsonLdDocument } from '@/lib/schema/serialize';

/**
 * One `<script type="application/ld+json">` tag. Renders nothing for null, so a missing or rejected schema never
 * produces an empty or broken block. The data is serialized with `serializeJsonLd` (script-safe escaping).
 */
export default function JsonLd({ data }: { data: JsonLdDocument | null | undefined }) {
  if (!data) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}

/** One script tag per document, for pages that render several (e.g. an ACF schema and a generated FAQPage). */
export function JsonLdList({ documents }: { documents: readonly (JsonLdDocument | null | undefined)[] }) {
  return (
    <>
      {documents.map((data, index) => (
        <JsonLd key={index} data={data} />
      ))}
    </>
  );
}
