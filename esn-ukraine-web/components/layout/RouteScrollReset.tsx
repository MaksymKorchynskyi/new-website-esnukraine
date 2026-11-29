'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Every new page opens at its very top, instantly.
 *
 * Next.js only scrolls on navigation when the top of the new page is outside the
 * viewport, so after a click near the bottom of a long page (e.g. a footer link on
 * mobile) the next page could open part-way down. Back/forward keeps the browser's
 * own scroll restoration, and links to an #anchor are left to the browser.
 */
export default function RouteScrollReset() {
  const pathname = usePathname();
  const isFirstRender = useRef(true);
  const isHistoryNavigation = useRef(false);

  useEffect(() => {
    const onPopState = () => {
      isHistoryNavigation.current = true;
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (isHistoryNavigation.current) {
      isHistoryNavigation.current = false;
      return;
    }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}
