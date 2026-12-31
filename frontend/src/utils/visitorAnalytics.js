const VISITOR_ID_KEY = "site_visitor_uid_v1";
const SESSION_ID_KEY = "site_visitor_sid_v1";
const LOCAL_EVENTS_KEY = "site_visitor_events_v1";
const LAST_HIT_KEY = "site_visitor_last_hit_v1";

function getOrCreateId(storage, key, prefix) {
  try {
    const existing = storage.getItem(key);
    if (existing) return existing;
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? `${prefix}_${crypto.randomUUID().slice(0, 12)}`
        : `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    storage.setItem(key, id);
    return id;
  } catch {
    return `${prefix}_anon`;
  }
}

function detectDevice(ua) {
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    return "Tablet";
  }
  if (/Mobile|iPhone|iPod|Android|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return "Mobile";
  }
  return "Desktop";
}

function detectBrowser(ua) {
  if (/Instagram/i.test(ua)) return "Instagram App";
  if (/WhatsApp/i.test(ua)) return "WhatsApp";
  if (/FBAN|FBAV/i.test(ua)) return "Facebook App";
  if (/Edg\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return "Chrome";
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return "Safari";
  if (/Firefox\//i.test(ua)) return "Firefox";
  return "Other";
}

function detectOS(ua) {
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macOS";
  if (/Linux/i.test(ua)) return "Linux";
  return "Other";
}

function detectSource(referrer, utmSource) {
  if (utmSource) return utmSource;
  if (!referrer) return "Direct";
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
    if (!host || host === window.location.hostname.toLowerCase()) return "Direct";
    if (host.includes("google")) return "Google";
    if (host.includes("instagram") || host.includes("l.instagram")) return "Instagram";
    if (host.includes("whatsapp") || host.includes("wa.me")) return "WhatsApp";
    if (host.includes("facebook") || host.includes("fb.com") || host.includes("l.facebook")) return "Facebook";
    if (host.includes("youtube") || host.includes("youtu.be")) return "YouTube";
    return host;
  } catch {
    return "Direct";
  }
}

function saveLocalEvent(event) {
  try {
    const raw = window.localStorage.getItem(LOCAL_EVENTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = [...(Array.isArray(list) ? list : []), event].slice(-1500);
    window.localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalVisitorEvents() {
  try {
    const raw = window.localStorage.getItem(LOCAL_EVENTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const BOT_UA_PATTERN =
  /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|curl|wget|python-requests/i;

function buildBaseMeta() {
  const ua = navigator.userAgent || "";
  if (BOT_UA_PATTERN.test(ua)) return null;
  const params = new URLSearchParams(window.location.search || "");
  const utmSource = params.get("utm_source") || "";
  const utmCampaign = params.get("utm_campaign") || "";
  const referrer = document.referrer || "";

  return {
    title: document.title || "",
    source: detectSource(referrer, utmSource),
    referrer: referrer.slice(0, 200),
    device: detectDevice(ua),
    browser: detectBrowser(ua),
    os: detectOS(ua),
    screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
    language: navigator.language || "",
    visitorId: getOrCreateId(window.localStorage, VISITOR_ID_KEY, "v"),
    sessionId: getOrCreateId(window.sessionStorage, SESSION_ID_KEY, "s"),
    utmSource,
    utmCampaign,
  };
}

function dispatchAnalyticsEvent(payload) {
  saveLocalEvent({
    ...payload,
    id: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    ts: new Date().toISOString(),
    ipHash: "local",
  });

  fetch("/api/analytics/visit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // Local fallback already saved
  });
}

export function trackFunnelEvent(eventType, meta = {}) {
  if (typeof window === "undefined") return;
  const base = buildBaseMeta();
  if (!base) return;
  const cleanPath = meta.path || window.location.pathname || "/";
  if (cleanPath.startsWith("/admin") || cleanPath.endsWith(".html")) return;

  dispatchAnalyticsEvent({
    ...base,
    eventType,
    path: cleanPath,
    productSlug: meta.productSlug || "",
    productName: meta.productName || "",
    value: Number.isFinite(Number(meta.value)) ? Number(meta.value) : 0,
  });
}

export function identifyVisitorProfile(profile = {}) {
  if (typeof window === "undefined") return;
  const clean = {
    name: String(profile.name || "").trim().slice(0, 120),
    phone: String(profile.phone || "").trim().slice(0, 30),
    email: String(profile.email || "").trim().slice(0, 120),
    address: String(profile.address || "").trim().slice(0, 260),
    city: String(profile.city || "").trim().slice(0, 80),
    state: String(profile.state || "").trim().slice(0, 60),
    pincode: String(profile.pincode || "").trim().slice(0, 16),
    leadSource: String(profile.leadSource || "Website Form").trim().slice(0, 60),
  };
  if (!clean.name && !clean.phone && !clean.email) return;

  const sig = JSON.stringify(clean);
  try {
    if (window.sessionStorage.getItem("site_visitor_profile_sig_v1") === sig) {
      return;
    }
    window.sessionStorage.setItem("site_visitor_profile_sig_v1", sig);
  } catch {
    // ignore
  }

  const base = buildBaseMeta();
  if (!base) return;
  dispatchAnalyticsEvent({
    ...base,
    eventType: "visitor_profile",
    path: window.location.pathname || "/",
    profile: clean,
  });
}

export function trackPageVisit(pathname, search = "") {
  if (typeof window === "undefined") return;
  const cleanPath = pathname || "/";
  if (
    cleanPath.startsWith("/admin") ||
    cleanPath.endsWith(".html")
  ) {
    return;
  }

  // Deduplicate React StrictMode double-renders or quick reloads on the same path
  try {
    const now = Date.now();
    const rawLast = window.sessionStorage.getItem(LAST_HIT_KEY);
    if (rawLast) {
      const parsed = JSON.parse(rawLast);
      if (parsed.path === cleanPath && now - parsed.at < 8000) {
        return;
      }
    }
    window.sessionStorage.setItem(LAST_HIT_KEY, JSON.stringify({ path: cleanPath, at: now }));
  } catch {
    // continue
  }

  const base = buildBaseMeta();
  if (!base) return;
  const params = new URLSearchParams(search || "");
  const utmSource = params.get("utm_source") || base.utmSource;
  const utmCampaign = params.get("utm_campaign") || base.utmCampaign;

  dispatchAnalyticsEvent({
    ...base,
    eventType: "page_view",
    path: cleanPath,
    utmSource,
    utmCampaign,
  });
}

export async function fetchAdminAnalytics(token) {
  if (!token) throw new Error("Admin authentication required.");
  try {
    const res = await fetch("/api/admin/analytics", {
      headers: { "X-Admin-Token": token },
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error("Unauthorized: Please log in as Admin.");
    }
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.events)) {
        return { events: data.events, source: "server" };
      }
    }
  } catch (err) {
    if (err.message?.startsWith("Unauthorized")) throw err;
  }
  return { events: getLocalVisitorEvents(), source: "local" };
}

export async function clearAdminAnalytics(token, password = "") {
  if (!token) throw new Error("Admin authentication required.");
  const res = await fetch("/api/admin/analytics", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Token": token,
    },
    body: JSON.stringify({ password }),
  }).catch(() => null);
  if (res && !res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.detail || "Could not clear analytics.");
  }
  try {
    window.localStorage.removeItem(LOCAL_EVENTS_KEY);
  } catch {
    // ignore
  }
}

export function pad2(n) {
  return String(n).padStart(2, "0");
}

export function toLocalDateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toLocalMonthKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function getWeekStart(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  return d;
}

export function formatFriendlyPage(path, products = []) {
  if (!path || path === "/") return "Home Page (/)";
  if (path === "/products") return "All Products (/products)";
  if (path === "/cart") return "Shopping Cart (/cart)";
  if (path === "/checkout") return "Checkout (/checkout)";
  if (path === "/orders") return "Track Orders (/orders)";
  if (path === "/order-success") return "Order Confirmed (/order-success)";
  if (path === "/about") return "About Us (/about)";
  if (path === "/contact") return "Contact Us (/contact)";
  if (path.startsWith("/products/")) {
    const slug = path.replace("/products/", "");
    const match = products.find((p) => p.slug === slug);
    return match ? `${match.name}` : `Product: ${slug}`;
  }
  return path;
}
