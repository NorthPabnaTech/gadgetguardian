/**
 * Meta (Facebook) Pixel helpers. The base code is injected once by
 * `components/common/meta-pixel.tsx` in the root layout; everything here is
 * browser-only and a safe no-op during SSR or when the pixel is blocked.
 */

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() || '2065137340772546';

const TRACKED_PURCHASES_KEY = 'rfc_fbq_purchases';
const MAX_REMEMBERED_PURCHASES = 50;

type Fbq = (...args: unknown[]) => void;

declare global {
  interface Window {
    fbq?: Fbq;
  }
}

function getFbq(): Fbq | null {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return null;
  return window.fbq;
}

/** Fire a PageView (client-side route changes; the first one comes from the base code). */
export function trackPageView(): void {
  getFbq()?.('track', 'PageView');
}

function readTrackedPurchases(): string[] {
  try {
    const raw = window.localStorage.getItem(TRACKED_PURCHASES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Fire `Purchase` once per order number. The order number is remembered in
 * localStorage (and sent as `eventID`, so Meta also de-duplicates it), so a
 * double submit, reload or back-navigation never reports the same order twice.
 */
export function trackPurchase({
  orderNumber,
  value,
  currency = 'BDT',
}: {
  orderNumber: string;
  value: number;
  currency?: string;
}): void {
  const fbq = getFbq();
  const key = orderNumber.trim().toUpperCase();
  if (!fbq || !key || !Number.isFinite(value)) return;

  const tracked = readTrackedPurchases();
  if (tracked.includes(key)) return;

  try {
    window.localStorage.setItem(
      TRACKED_PURCHASES_KEY,
      JSON.stringify([...tracked, key].slice(-MAX_REMEMBERED_PURCHASES)),
    );
  } catch {
    // Storage unavailable: still track; Meta de-duplicates by eventID.
  }

  fbq('track', 'Purchase', { value, currency }, { eventID: `purchase-${key}` });
}
