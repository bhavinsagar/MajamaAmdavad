import { GoogleAnalytics } from "@next/third-parties/google";

/**
 * Loads GA4 only when NEXT_PUBLIC_GA_MEASUREMENT_ID is set.
 * Page views for App Router navigations rely on GA4 Enhanced Measurement
 * (“Page changes based on browser history events”).
 */
export function Analytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  if (!gaId) return null;
  return <GoogleAnalytics gaId={gaId} />;
}
