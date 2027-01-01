import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import { OrderSkeleton } from "../components/Skeletons.jsx";
import { formatINR } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function OrderSuccessPage() {
  const { orderNumber } = useParams();
  const settings = useSiteSettings();
  const cp = settings.checkoutPage || {};
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    api
      .getOrder(orderNumber)
      .then((res) => {
        if (mounted) setOrder(res.order);
      })
      .catch((err) => {
        if (mounted) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [orderNumber]);

  if (loading) {
    return (
      <section className="page-hero">
        <div className="container">
          <OrderSkeleton />
        </div>
      </section>
    );
  }

  if (error || !order) {
    return (
      <section className="page-hero">
        <div className="container">
          <div className="empty-state">
            <h2>Order Not Found</h2>
            <p>{error || "We could not locate this order."}</p>
            <Link to="/orders" className="btn btn-primary">
              Track Orders
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const isPaid = order.payment?.status === "paid";
  const isCod = order.payment?.method === "cod";
  const realEmail =
    order.customer?.email && !/^customer\.\d+@example\.com$/i.test(order.customer.email)
      ? order.customer.email
      : "";

  return (
    <section className="page-hero" style={{ borderBottom: "none", paddingBottom: 88 }}>
      <div className="container">
        <div className="success-hero">
          <div>
            <p className="eyebrow">Order Confirmed</p>
            <h1 className="page-title" style={{ marginTop: 8 }}>
              Thank you, {order.customer?.fullName}!
            </h1>
            <p className="page-subtitle" style={{ marginTop: 10 }}>
              Order ID: <strong>{order.orderNumber}</strong> · Placed on{" "}
              {formatDate(order.createdAt)}
            </p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
            <span className={`status-badge ${isPaid ? "paid" : "cod"}`}>
              {isPaid ? "Paid Online" : "Cash on Delivery"}
            </span>
            <strong style={{ fontSize: 22 }}>{formatINR(order.pricing?.total)}</strong>
          </div>
        </div>

        <div className="order-success-sections">
        <div className="shop-layout">
          <div className="panel">
            <h2 className="panel-title">Items Ordered</h2>
            {order.items.map((item) => (
              <div key={item.slug} className="checkout-item-mini" style={{ padding: "14px 0" }}>
                <img src={item.image} alt={item.name} />
                <div>
                  <p className="name">{item.name}</p>
                  <p className="qty">
                    {item.volume} · Qty {item.quantity} × {formatINR(item.price)}
                  </p>
                </div>
                <strong>{formatINR(item.lineTotal)}</strong>
              </div>
            ))}

            <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatINR(order.pricing?.subtotal)}</span>
              </div>
              {order.pricing?.savings > 0 && (
                <div className="summary-row savings">
                  <span>Discount Savings</span>
                  <span>−{formatINR(order.pricing.savings)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Delivery</span>
                <span>
                  {order.pricing?.shippingFee === 0
                    ? "FREE"
                    : formatINR(order.pricing?.shippingFee)}
                </span>
              </div>
              <div className="summary-row total">
                <span>Total Amount</span>
                <span>{formatINR(order.pricing?.total)}</span>
              </div>
            </div>
          </div>

          <aside className="summary-box">
            <div>
              <p className="eyebrow">Shipping Address</p>
              <p style={{ marginTop: 8, fontSize: 14, lineHeight: 1.65 }}>
                <strong>{order.customer?.fullName}</strong>
                <br />
                {order.address?.street}
                {order.address?.landmark ? `, ${order.address.landmark}` : ""}
                <br />
                {order.address?.city}, {order.address?.state} — {order.address?.pincode}
                <br />
                Phone: +91 {order.customer?.phone}
                {realEmail && (
                  <>
                    <br />
                    Email: {realEmail}
                  </>
                )}
              </p>
            </div>

            <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
              <p className="eyebrow">Payment Details</p>
              <p style={{ marginTop: 8, fontSize: 14, lineHeight: 1.65 }}>
                Method:{" "}
                <strong>
                  {order.payment?.method === "cod" ? "Cash on Delivery" : "Online Payment"}
                </strong>
                {order.payment?.channel && (
                  <>
                    <br />
                    Channel: <strong>{order.payment.channel.toUpperCase()}</strong>
                  </>
                )}
                {order.payment?.detail && (
                  <>
                    <br />
                    Info: {order.payment.detail}
                  </>
                )}
                {order.payment?.transactionId && (
                  <>
                    <br />
                    Txn ID: <strong>{order.payment.transactionId}</strong>
                  </>
                )}
                {cp.estimatedDeliveryText !== "" && (
                  <>
                    <br />
                    Estimated Delivery:{" "}
                    <strong>{cp.estimatedDeliveryText || "3–5 business days"}</strong>
                  </>
                )}
              </p>
            </div>

            {order.notes && (
              <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
                <p className="eyebrow">Notes</p>
                <p style={{ marginTop: 6, fontSize: 13 }}>{order.notes}</p>
              </div>
            )}

            <div className="no-print" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {!isCod && (
                <button
                  type="button"
                  className="btn btn-outline btn-block"
                  onClick={() => window.print()}
                >
                  Print Receipt
                </button>
              )}
              <Link to="/orders" className="btn btn-outline btn-block">
                Track My Orders
              </Link>
              <Link to="/products" className="btn btn-primary btn-block">
                Continue Shopping →
              </Link>
            </div>
          </aside>
        </div>

        {isCod && (
          <div
            className="order-success-cod-box"
            style={{
              marginTop: 28,
              padding: "28px 24px",
              borderRadius: 12,
              border: "1px solid var(--line)",
              background: "#FFFFFF",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <img
              src={settings.logoUrl || "/logo.png"}
              alt={settings.brandName || "Majama Amdavad"}
              style={{ height: 88, width: "auto", objectFit: "contain", display: "block" }}
            />
            <p
              style={{
                margin: 0,
                fontSize: 20,
                fontWeight: 700,
                color: "#142D4E",
              }}
            >
              {cp.codThankYouText || "Thank you for choosing our Majama Amdavad!"}
            </p>
            <p className="form-note" style={{ margin: 0 }}>
              {(
                cp.codThankYouSubtext ||
                "Please keep {amount} ready (Cash / UPI) at the time of delivery."
              ).replace(/\{amount\}/g, formatINR(order.pricing?.total))}
            </p>
          </div>
        )}
        </div>
      </div>
    </section>
  );
}

