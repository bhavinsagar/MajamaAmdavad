import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { UserIcon } from "../components/Icons.jsx";
import { OrderSkeleton } from "../components/Skeletons.jsx";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { isOrderDelivered } from "../utils/deliveryHelpers.js";

const LAST_LOOKUP_KEY = "rebikon_account_lookup_v1";

function formatAccountDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTotalExact(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getPaymentLabel(payment) {
  const status = payment?.status;
  if (status === "paid") return "Paid";
  if (status === "pending_cod") return "Pending (COD)";
  if (status === "voided" || status === "failed" || status === "refunded") {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }
  return "Pending";
}

function getFulfillmentLabel(order, settings) {
  const s = (order?.orderStatus || "").toLowerCase();
  if (isOrderDelivered(order, settings) || s === "fulfilled") return "Delivered";
  if (s === "shipped") return "Shipped";
  if (s === "processing") return "Ready to Ship";
  if (s === "cancelled") return "Cancelled";
  return "Pending";
}

function getUniqueAddresses(orders) {
  const seen = new Set();
  const list = [];
  for (const order of orders) {
    const addr = order.address;
    if (!addr) continue;
    const key = [
      addr.street,
      addr.landmark,
      addr.pincode,
      addr.city,
      addr.state,
    ]
      .map((part) => (part || "").trim().toLowerCase())
      .join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      name: order.customer?.fullName || "Customer",
      street: addr.street,
      landmark: addr.landmark,
      pincode: addr.pincode,
      city: addr.city,
      state: addr.state,
    });
  }
  return list;
}

export default function OrdersPage() {
  const settings = useSiteSettings();
  const [query, setQuery] = useState(() => {
    try {
      return window.localStorage.getItem(LAST_LOOKUP_KEY) || "";
    } catch {
      return "";
    }
  });
  const [activeQuery, setActiveQuery] = useState("");
  const [orders, setOrders] = useState([]);
  const [searched, setSearched] = useState(false);
  const [showAddresses, setShowAddresses] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runLookup(searchValue) {
    const cleaned = searchValue.trim();
    if (cleaned.length < 3) {
      setError("Enter your Order ID, email address, or 10-digit phone number.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await api.searchOrders(cleaned);
      setOrders(res.orders || []);
      setActiveQuery(cleaned);
      setSearched(true);
      setShowAddresses(false);
      try {
        window.localStorage.setItem(LAST_LOOKUP_KEY, cleaned);
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (query.trim().length >= 3) {
      runLookup(query);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    runLookup(query);
  }

  function handleLogout() {
    setOrders([]);
    setSearched(false);
    setActiveQuery("");
    setQuery("");
    setShowAddresses(false);
    setError("");
    try {
      window.localStorage.removeItem(LAST_LOOKUP_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  const addresses = useMemo(() => getUniqueAddresses(orders), [orders]);
  const primaryCustomer = orders[0]?.customer || null;
  const primaryAddress = addresses[0] || null;

  return (
    <section className="account-page">
      <div className="container">
        <div className="account-header">
          <h1 className="account-title">Account</h1>

          {searched && (
            <button
              type="button"
              className="account-logout"
              onClick={handleLogout}
            >
              <UserIcon />
              <span>Log out</span>
            </button>
          )}
        </div>

        {!searched ? (
          <div className="account-lookup-card">
            <h2 className="account-section-heading">Track your order history</h2>
            <p className="form-note" style={{ fontSize: 14, marginTop: 8 }}>
              Enter your Order ID (e.g. RBK-2026-XXXXXX), email address, or
              10-digit mobile number to view your orders and saved address details.
            </p>
            <form onSubmit={handleSearch} className="search-bar" style={{ marginTop: 22 }}>
              <input
                className="input"
                placeholder="Order ID, email, or mobile number"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? "Loading..." : "View Account"}
              </button>
            </form>
            {error && (
              <div className="form-error" style={{ marginTop: 14 }}>
                {error}
              </div>
            )}
          </div>
        ) : (
          <div className="account-grid">
            {/* Left column: Order history table */}
            <div>
              <h2 className="account-section-heading">Order history</h2>

              {loading ? (
                <OrderSkeleton />
              ) : orders.length === 0 ? (
                <div className="empty-state" style={{ marginTop: 18 }}>
                  <h3>No orders found</h3>
                  <p>
                    We couldn&apos;t find any orders matching “{activeQuery}”.
                  </p>
                  <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={handleLogout}
                    >
                      Try Another Lookup
                    </button>
                    <Link to="/products" className="btn btn-primary">
                      Shop Products →
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="order-history-scroll">
                  <table className="order-history-table">
                    <thead>
                      <tr>
                        <th>ORDER</th>
                        <th>DATE</th>
                        <th>PAYMENT STATUS</th>
                        <th>FULFILLMENT STATUS</th>
                        <th className="align-right">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => {
                        const statusLabel = getFulfillmentLabel(order, settings);
                        const isDeliv = statusLabel === "Delivered";
                        const canRate =
                          isDeliv &&
                          settings.ratingSystemEnabled === true &&
                          settings.reviewPage?.showOnTracking !== false;
                        const p10 = String(order.customer?.phone || "").replace(/\D/g, "").slice(-10);
                        const reviewUrl = `/review.html?order=${encodeURIComponent(order.orderNumber)}${p10 ? `&phone=${p10}` : ""}`;
                        return (
                          <tr key={order.orderNumber}>
                            <td>
                              <Link
                                to={`/order-success/${order.orderNumber}`}
                                className="order-pill-link"
                              >
                                #{order.orderNumber}
                              </Link>
                            </td>
                            <td>{formatAccountDate(order.createdAt)}</td>
                            <td>{getPaymentLabel(order.payment)}</td>
                            <td>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                <span
                                  style={
                                    isDeliv
                                      ? {
                                          display: "inline-block",
                                          padding: "3px 10px",
                                          borderRadius: 999,
                                          background: "#142D4E",
                                          color: "#FFFFFF",
                                          fontSize: 12,
                                          fontWeight: 700,
                                        }
                                      : undefined
                                  }
                                >
                                  {isDeliv ? "✓ Delivered" : statusLabel}
                                </span>
                                {canRate && (
                                  <a
                                    href={reviewUrl}
                                    style={{
                                      display: "inline-block",
                                      padding: "3px 9px",
                                      borderRadius: 999,
                                      border: "1px solid #800020",
                                      color: "#800020",
                                      fontSize: 11.5,
                                      fontWeight: 700,
                                      textDecoration: "none",
                                    }}
                                  >
                                    ⭐ Rate
                                  </a>
                                )}
                              </div>
                            </td>
                            <td className="align-right order-total-cell">
                              {formatTotalExact(order.pricing?.total)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Right column: Account details */}
            <aside>
              <h2 className="account-section-heading">Account details</h2>

              {primaryAddress ? (
                <div className="account-details-body">
                  <p>{primaryCustomer?.fullName || primaryAddress.name}</p>
                  <p>{primaryAddress.street}</p>
                  {primaryAddress.landmark && <p>{primaryAddress.landmark}</p>}
                  <p>
                    {primaryAddress.pincode} {primaryAddress.city}{" "}
                    {primaryAddress.state}
                  </p>
                  <p>India</p>

                  {addresses.length > 0 && (
                    <button
                      type="button"
                      className="account-addresses-link"
                      onClick={() => setShowAddresses((prev) => !prev)}
                    >
                      {showAddresses
                        ? "Hide addresses"
                        : `View addresses (${addresses.length})`}
                    </button>
                  )}

                  {showAddresses && (
                    <div className="account-address-list">
                      {addresses.map((addr, i) => (
                        <div key={i} className="account-address-item">
                          <strong>{addr.name}</strong>
                          <p>{addr.street}</p>
                          {addr.landmark && <p>{addr.landmark}</p>}
                          <p>
                            {addr.pincode} {addr.city}, {addr.state}
                          </p>
                          <p>India</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="account-details-body">
                  <p className="form-note">
                    No saved address details found for this lookup yet.
                  </p>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
