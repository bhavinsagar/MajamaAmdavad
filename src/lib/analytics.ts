"use client";

type EventParams = Record<string, string | number | boolean | undefined>;

function canTrack(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
}

/**
 * Safe GA4 event helper. No-ops when the measurement ID is unset.
 * Never send emails, phone numbers, message bodies, or other PII.
 */
export function trackEvent(eventName: string, params: EventParams = {}) {
  if (!canTrack() || typeof window === "undefined") return;

  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    cleaned[key] = value;
  }

  try {
    // Prefer @next/third-parties helper when available after hydration.
    void import("@next/third-parties/google")
      .then(({ sendGAEvent }) => {
        sendGAEvent("event", eventName, cleaned);
      })
      .catch(() => {
        const gtag = (
          window as Window & {
            gtag?: (...args: unknown[]) => void;
          }
        ).gtag;
        gtag?.("event", eventName, cleaned);
      });
  } catch {
    // Tracking must never break UX.
  }
}

export function trackMarketplaceClick(input: {
  itemId: string;
  itemName: string;
  marketplace: string;
  destination: string;
  price?: number;
}) {
  trackEvent("marketplace_click", {
    item_id: input.itemId,
    item_name: input.itemName,
    marketplace: input.marketplace,
    destination: input.destination,
    currency: "INR",
    value: input.price,
  });
}

export function trackWhatsAppClick(placement: string) {
  trackEvent("whatsapp_click", {
    placement,
  });
}

export function trackContactClick(channel: "email" | "phone" | "whatsapp") {
  trackEvent("contact_click", {
    channel,
  });
}

export function trackGenerateLead(method: "contact_form" | "bulk_whatsapp") {
  trackEvent("generate_lead", {
    method,
    currency: "INR",
  });
}

export function trackViewItem(product: {
  id: string;
  name: string;
  price: number;
}) {
  trackEvent("view_item", {
    currency: "INR",
    value: product.price,
    item_id: product.id,
    item_name: product.name,
  });
}

export function trackSelectItem(product: {
  id: string;
  name: string;
  price: number;
  listName?: string;
}) {
  trackEvent("select_item", {
    item_list_name: product.listName ?? "product_list",
    item_id: product.id,
    item_name: product.name,
    currency: "INR",
    value: product.price,
  });
}

export function trackViewItemList(
  listName: string,
  items: { id: string; name: string; price: number }[],
) {
  trackEvent("view_item_list", {
    item_list_name: listName,
    items_count: items.length,
  });
}
