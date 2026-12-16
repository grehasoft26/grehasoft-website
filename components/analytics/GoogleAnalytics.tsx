import { Suspense } from 'react';
import Script from 'next/script';
import {
  buildGaInitScript,
  buildGtagScriptUrl,
  normalizeGaMeasurementId,
} from '@/lib/analytics';
import { GaPageViewTracker } from './GaPageViewTracker';

/**
 * Site-wide Google Analytics 4 (GA4) loader for the App Router root layout.
 * Renders nothing when `NEXT_PUBLIC_GA_ID` is absent or invalid.
 */
export default function GoogleAnalytics({
  measurementId,
}: {
  measurementId?: string;
}) {
  const gaId = normalizeGaMeasurementId(measurementId);
  if (!gaId) {
    return null;
  }

  return (
    <>
      <Script
        id="ga4-gtag-js"
        src={buildGtagScriptUrl(gaId)}
        strategy="afterInteractive"
      />
      <Script
        id="ga4-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: buildGaInitScript(gaId) }}
      />
      <Suspense fallback={null}>
        <GaPageViewTracker gaId={gaId} />
      </Suspense>
    </>
  );
}
