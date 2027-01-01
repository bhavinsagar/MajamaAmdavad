const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const PRODUCTS_CACHE_KEY = "majama_products_cache_v1";
const REVIEWS_CACHE_KEY = "majama_reviews_cache_v1";
const CACHE_TTL_MS = 5 * 60 * 1000;

let inFlightProducts = null;
let inFlightReviews = null;

function readCache(key) {
  try {
    const raw =
      window.sessionStorage.getItem(key) || window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.data) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  const payload = JSON.stringify({ ts: Date.now(), data });
  try {
    window.sessionStorage.setItem(key, payload);
  } catch {
    // ignore sessionStorage quota
  }
  try {
    window.localStorage.setItem(key, payload);
  } catch {
    // If full products payload exceeds localStorage quota, store compact cover-only cache
    if (key === PRODUCTS_CACHE_KEY && Array.isArray(data?.products)) {
      try {
        const compact = {
          ...data,
          products: data.products.map((p) => ({
            ...p,
            images: p.listingImage
              ? [p.listingImage]
              : p.images?.[0]
                ? [p.images[0]]
                : [],
          })),
        };
        window.localStorage.setItem(
          key,
          JSON.stringify({ ts: Date.now(), data: compact }),
        );
      } catch {
        // Ignore if still over quota
      }
    }
  }
}

export function invalidateCatalogCache() {
  inFlightProducts = null;
  try {
    window.sessionStorage.removeItem(PRODUCTS_CACHE_KEY);
    window.localStorage.removeItem(PRODUCTS_CACHE_KEY);
  } catch {
    // ignore
  }
}

export function getCachedProducts() {
  const entry = readCache(PRODUCTS_CACHE_KEY);
  return entry?.data || null;
}

export function getCachedProduct(slug) {
  const cached = getCachedProducts();
  const list = cached?.products || [];
  return list.find((p) => p.slug === slug) || null;
}

export function getCachedReviews() {
  const entry = readCache(REVIEWS_CACHE_KEY);
  return entry?.data || null;
}

async function request(path, options = {}) {
  const { headers, ...restOptions } = options;
  const response = await fetch(`${API_BASE}${path}`, {
    ...restOptions,
    headers: {
      "Content-Type": "application/json",
      ...(headers || {}),
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    if (data?.detail) {
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail) && data.detail.length > 0) {
        message = data.detail[0].msg || message;
      }
    } else if (data?.message) {
      message = data.message;
    }
    throw new Error(message);
  }

  return data;
}

export const api = {
  health: () => request("/api/health"),
  getProducts: async ({ force = false } = {}) => {
    const cached = !force ? readCache(PRODUCTS_CACHE_KEY) : null;
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS && !inFlightProducts) {
      return cached.data;
    }
    if (!inFlightProducts) {
      inFlightProducts = request("/api/products")
        .then((res) => {
          writeCache(PRODUCTS_CACHE_KEY, res);
          return res;
        })
        .finally(() => {
          inFlightProducts = null;
        });
    }
    return inFlightProducts;
  },
  getProduct: (slug) => request(`/api/products/${encodeURIComponent(slug)}`),
  getReviews: async (product) => {
    if (product) {
      return request(`/api/reviews?product=${encodeURIComponent(product)}`);
    }
    const cached = readCache(REVIEWS_CACHE_KEY);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS && !inFlightReviews) {
      return cached.data;
    }
    if (!inFlightReviews) {
      inFlightReviews = request("/api/reviews")
        .then((res) => {
          writeCache(REVIEWS_CACHE_KEY, res);
          return res;
        })
        .finally(() => {
          inFlightReviews = null;
        });
    }
    return inFlightReviews;
  },
  getIngredients: () => request("/api/ingredients"),
  createOrder: (payload) =>
    request("/api/orders", { method: "POST", body: JSON.stringify(payload) }),
  getOrder: (orderRef) => request(`/api/orders/${encodeURIComponent(orderRef)}`),
  searchOrders: (query) =>
    request(`/api/orders?query=${encodeURIComponent(query)}`),
  createPaymentOrder: (orderNumber) =>
    request("/api/payments/create-order", {
      method: "POST",
      body: JSON.stringify({ orderNumber }),
    }),
  verifyPayment: (payload) =>
    request("/api/payments/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  sendContact: (payload) =>
    request("/api/contact", { method: "POST", body: JSON.stringify(payload) }),
  sendBulkInquiry: (payload) =>
    request("/api/bulk-inquiry", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  adminLogin: (username, password) =>
    request("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  adminGetOrders: (token) =>
    request("/api/admin/orders", {
      headers: { "X-Admin-Token": token },
    }),
  adminUpdateOrder: (token, orderNumber, payload) =>
    request(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
      method: "PATCH",
      headers: { "X-Admin-Token": token },
      body: JSON.stringify(payload),
    }),
  adminCreateProduct: async (token, payload) => {
    const res = await request("/api/admin/products", {
      method: "POST",
      headers: { "X-Admin-Token": token },
      body: JSON.stringify(payload),
    });
    invalidateCatalogCache();
    return res;
  },
  adminUpdateProduct: async (token, slug, payload) => {
    const res = await request(`/api/admin/products/${encodeURIComponent(slug)}`, {
      method: "PUT",
      headers: { "X-Admin-Token": token },
      body: JSON.stringify(payload),
    });
    invalidateCatalogCache();
    return res;
  },
  adminDeleteProduct: async (token, slug) => {
    const res = await request(`/api/admin/products/${encodeURIComponent(slug)}`, {
      method: "DELETE",
      headers: { "X-Admin-Token": token },
    });
    invalidateCatalogCache();
    return res;
  },
};
