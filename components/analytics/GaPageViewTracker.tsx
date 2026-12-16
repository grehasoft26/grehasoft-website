'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { resolveNextTrackedPageView } from '@/lib/analytics';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Emits a GA4 `page_view` event on client-side App Router route and query-string changes.
 * Initial page load is skipped here because `gtag('config', gaId)` records it once.
 */
export function GaPageViewTracker({ gaId }: { gaId: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? '';
  const previousPathRef = useRef<string | null>(null);

  useEffect(() => {
    const { nextPath, shouldSend } = resolveNextTrackedPageView(
      previousPathRef.current,
      pathname,
      search,
    );
    previousPathRef.current = nextPath;

    if (!shouldSend || typeof window.gtag !== 'function') {
      return;
    }

    window.gtag('event', 'page_view', {
      send_to: gaId,
      page_path: nextPath,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [gaId, pathname, search]);

  return null;
}
