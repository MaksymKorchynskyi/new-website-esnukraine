'use client';

import { Suspense, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { getConsent, subscribeToConsent } from '@/lib/cookies';
import { capturePageview, startAnalytics, stopAnalytics } from '@/lib/analytics';

function currentUrl(pathname: string, query: string) {
  return window.location.origin + pathname + (query ? `?${query}` : '');
}

function AnalyticsLoaderImpl() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const lastTracked = useRef<string | null>(null);
  const route = useRef({ pathname, query });
  useEffect(() => {
    route.current = { pathname, query };
  }, [pathname, query]);

  // Load / unload PostHog whenever the analytics consent changes
  useEffect(() => {
    const apply = async () => {
      if (getConsent()?.analytics) {
        const ph = await startAnalytics();
        const url = currentUrl(route.current.pathname, route.current.query);
        // First page view of the visit (or right after consent): the route-change
        // effect already ran while PostHog was still loading and could not send it
        if (ph && lastTracked.current !== url && capturePageview(url)) {
          lastTracked.current = url;
        }
      } else {
        stopAnalytics();
        lastTracked.current = null;
      }
    };

    void apply();
    return subscribeToConsent(() => void apply());
  }, []);

  // Page views on client-side navigation
  useEffect(() => {
    const url = currentUrl(pathname, query);
    if (lastTracked.current === url) return;
    // Only marked as tracked once it was really sent, so the consent effect
    // above sends it when PostHog finishes loading
    if (capturePageview(url)) lastTracked.current = url;
  }, [pathname, query]);

  return null;
}

export default function AnalyticsLoader() {
  return (
    <Suspense fallback={null}>
      <AnalyticsLoaderImpl />
    </Suspense>
  );
}
