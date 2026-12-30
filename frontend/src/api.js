const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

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
  getProducts: () => request("/api/products"),
  getProduct: (slug) => request(`/api/products/${encodeURIComponent(slug)}`),
  getReviews: (product) =>
    request(product ? `/api/reviews?product=${encodeURIComponent(product)}` : "/api/reviews"),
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
  adminCreateProduct: (token, payload) =>
    request("/api/admin/products", {
      method: "POST",
      headers: { "X-Admin-Token": token },
      body: JSON.stringify(payload),
    }),
  adminUpdateProduct: (token, slug, payload) =>
    request(`/api/admin/products/${encodeURIComponent(slug)}`, {
      method: "PUT",
      headers: { "X-Admin-Token": token },
      body: JSON.stringify(payload),
    }),
  adminDeleteProduct: (token, slug) =>
    request(`/api/admin/products/${encodeURIComponent(slug)}`, {
      method: "DELETE",
      headers: { "X-Admin-Token": token },
    }),
};

