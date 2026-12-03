'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';

import { trackPageView } from '@lib/meta-pixel';

/**
 * App Router navigations don't reload the page, so the base code's PageView
 * only covers the first load. Track every later route change here.
 */
export function MetaPixelPageView() {
  const pathname = usePathname();
  const lastPath = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (lastPath.current === null) {
      lastPath.current = pathname; // first load: the base code already sent PageView
      return;
    }
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackPageView();
  }, [pathname]);

  return null;
}
