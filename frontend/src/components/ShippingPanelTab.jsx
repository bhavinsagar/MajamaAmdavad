import { useMemo, useState } from "react";
import { formatINR } from "../data/siteConfig.js";
import { saveSiteSettings, useSiteSettings } from "../hooks/useSiteSettings.js";

function toLocalDateKey(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getTodayKey() {
  return toLocalDateKey(new Date().toISOString());
}

function getAreaKey(order) {
  const landmark = (order.address?.landmark || "").trim();
  const city = (order.address?.city || "").trim();
  if (landmark && city) return `${landmark}, ${city}`;
  return landmark || city || "Unknown Area";
}

function OrderThumb({ order, products }) {
  const item = order.items?.[0];
  const live = products.find((p) => p.slug === item?.slug);
  const src = live?.listingImage || live?.images?.[0] || item?.image || "";
  const [failed, setFailed] = useState(false);

  return (
    <div
      style={{
        width: 56,
        height: 56,
        borderRadius: 6,
        overflow: "hidden",
        border: "1px solid var(--line)",
        background: "var(--surface)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 9,
        color: "var(--mute)",
        flexShrink: 0,
      }}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={item?.name || "Order"}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
          onError={() => setFailed(true)}
        />
      ) : (
        "No Img"
      )}
    </div>
  );
}

export default function ShippingPanelTab({
  orders = [],
  products = [],
  onUpdateOrder,
  onNotice,
}) {
  const siteSettings = useSiteSettings();
  const deliveryPayments = siteSettings.deliveryPayments || {};

  const [statusFilter, setStatusFilter] = useState("shipped"); // "shipped" | "delivered" | "all"
  const [groupMode, setGroupMode] = useState("pincode"); // "pincode" | "area" | "flat"
  const [dateFilter, setDateFilter] = useState("all"); // "all" | "today" | "custom"
  const [customDate, setCustomDate] = useState(() => getTodayKey());
  const [searchText, setSearchText] = useState("");
  const [busyOrder, setBusyOrder] = useState("");

  // Orders relevant to Shipping work (shipped + delivered; exclude pending/cancelled)
  const shippingOrders = useMemo(
    () =>
      orders.filter((o) =>
        ["shipped", "delivered", "processing"].includes(
          (o.orderStatus || "").toLowerCase(),
        ),
      ),
    [orders],
  );

  // Resolve effective payment mode for an order (cash | online | pending)
  function getRecordedPaymentMode(order) {
    const rec = deliveryPayments[order.orderNumber];
    if (rec?.method === "cash" || rec?.method === "online") {
      return rec.method;
    }
    if ((order.payment?.status || "").toLowerCase() === "paid") {
      return order.payment?.method === "online" ? "online" : "cash";
    }
    if ((order.orderStatus || "").toLowerCase() === "delivered") {
      return order.payment?.method === "online" ? "online" : "cash";
    }
    return "pending";
  }

  // Date-filtered orders for KPI Totals
  const dateScopedOrders = useMemo(() => {
    if (dateFilter === "all") return shippingOrders;
    const targetKey = dateFilter === "today" ? getTodayKey() : customDate;
    return shippingOrders.filter((o) => {
      const rec = deliveryPayments[o.orderNumber];
      const dateStr = rec?.collectedAt || o.updatedAt || o.createdAt;
      return toLocalDateKey(dateStr) === targetKey;
    });
  }, [shippingOrders, dateFilter, customDate, deliveryPayments]);

  // Live Cash & Online Calculation
  const totals = useMemo(() => {
    let cashTotal = 0;
    let cashCount = 0;
    let onlineTotal = 0;
    let onlineCount = 0;
    let pendingTotal = 0;
    let pendingCount = 0;

    dateScopedOrders.forEach((o) => {
      const amount = Number(o.pricing?.total || 0);
      const mode = getRecordedPaymentMode(o);
      if (mode === "cash") {
        cashTotal += amount;
        cashCount += 1;
      } else if (mode === "online") {
        onlineTotal += amount;
        onlineCount += 1;
      } else {
        pendingTotal += amount;
        pendingCount += 1;
      }
    });

    return {
      cashTotal,
      cashCount,
      onlineTotal,
      onlineCount,
      pendingTotal,
      pendingCount,
      grandCollected: cashTotal + onlineTotal,
      totalCount: dateScopedOrders.length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateScopedOrders, deliveryPayments]);

  // Visible orders after Status + Search filter
  const visibleOrders = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return dateScopedOrders.filter((o) => {
      const st = (o.orderStatus || "").toLowerCase();
      if (statusFilter === "shipped" && st !== "shipped") return false;
      if (statusFilter === "delivered" && st !== "delivered") return false;
      if (!q) return true;
      return [
        o.orderNumber,
        o.customer?.fullName,
        o.customer?.phone,
        o.address?.street,
        o.address?.landmark,
        o.address?.city,
        o.address?.pincode,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [dateScopedOrders, statusFilter, searchText]);

  // Grouped view (Same PIN code OR Same Area)
  const groupedSections = useMemo(() => {
    if (groupMode === "flat") {
      const sorted = [...visibleOrders].sort((a, b) =>
        String(a.address?.pincode || "").localeCompare(
          String(b.address?.pincode || ""),
        ),
      );
      return [{ key: "All Dispatched Orders", orders: sorted }];
    }

    const map = new Map();
    visibleOrders.forEach((o) => {
      const rawKey =
        groupMode === "pincode"
          ? `PIN: ${o.address?.pincode || "Unknown"}`
          : `Area: ${getAreaKey(o)}`;
      if (!map.has(rawKey)) map.set(rawKey, []);
      map.get(rawKey).push(o);
    });

    return Array.from(map.entries())
      .map(([key, list]) => ({ key, orders: list }))
      .sort((a, b) => b.orders.length - a.orders.length || a.key.localeCompare(b.key));
  }, [visibleOrders, groupMode]);

  async function handleCollectAndDeliver(order, method) {
    setBusyOrder(order.orderNumber);
    try {
      const nextPayments = {
        ...(siteSettings.deliveryPayments || {}),
        [order.orderNumber]: {
          method, // "cash" | "online"
          amount: Number(order.pricing?.total || 0),
          collectedAt: new Date().toISOString(),
        },
      };
      saveSiteSettings({
        ...siteSettings,
        deliveryPayments: nextPayments,
      });

      if ((order.orderStatus || "").toLowerCase() !== "delivered" || order.payment?.status !== "paid") {
        await onUpdateOrder?.(order.orderNumber, {
          orderStatus: "delivered",
          paymentStatus: "paid",
        });
      }
      onNotice?.(
        `Order ${order.orderNumber} marked Delivered (${method === "cash" ? "CASH" : "ONLINE"} ${formatINR(order.pricing?.total)})!`,
      );
    } finally {
      setBusyOrder("");
    }
  }

  const shippedCount = dateScopedOrders.filter(
    (o) => (o.orderStatus || "").toLowerCase() === "shipped",
  ).length;
  const deliveredCount = dateScopedOrders.filter(
    (o) => (o.orderStatus || "").toLowerCase() === "delivered",
  ).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Live Cash & Online Calculation KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 14,
        }}
      >
        <div
          className="panel"
          style={{ padding: 16, borderTop: "4px solid #16a34a" }}
        >
          <p className="form-note" style={{ margin: 0, fontWeight: 600 }}>
            💵 Total Cash Collected
          </p>
          <strong style={{ fontSize: 26, color: "#15803d", display: "block", marginTop: 4 }}>
            {formatINR(totals.cashTotal)}
          </strong>
          <span className="form-note">{totals.cashCount} order(s)</span>
        </div>

        <div
          className="panel"
          style={{ padding: 16, borderTop: "4px solid #142D4E" }}
        >
          <p className="form-note" style={{ margin: 0, fontWeight: 600 }}>
            📱 Total Online Collected
          </p>
          <strong style={{ fontSize: 26, color: "#142D4E", display: "block", marginTop: 4 }}>
            {formatINR(totals.onlineTotal)}
          </strong>
          <span className="form-note">{totals.onlineCount} order(s)</span>
        </div>

        <div
          className="panel"
          style={{ padding: 16, borderTop: "4px solid #d97706" }}
        >
          <p className="form-note" style={{ margin: 0, fontWeight: 600 }}>
            ⏳ Pending Collection
          </p>
          <strong style={{ fontSize: 26, color: "#b45309", display: "block", marginTop: 4 }}>
            {formatINR(totals.pendingTotal)}
          </strong>
          <span className="form-note">{totals.pendingCount} order(s)</span>
        </div>

        <div
          className="panel"
          style={{ padding: 16, background: "#142D4E", color: "#FFFFFF" }}
        >
          <p style={{ margin: 0, fontSize: 12, opacity: 0.85, fontWeight: 600 }}>
            💰 Grand Total Collected
          </p>
          <strong style={{ fontSize: 26, color: "#FFFFFF", display: "block", marginTop: 4 }}>
            {formatINR(totals.grandCollected)}
          </strong>
          <span style={{ fontSize: 12, opacity: 0.78 }}>
            Cash + Online ({totals.cashCount + totals.onlineCount} orders)
          </span>
        </div>
      </div>

      {/* Controls Bar: Date, Status, Grouping & Print */}
      <div
        className="panel"
        style={{
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {[
              { id: "shipped", label: `Shipped (${shippedCount})` },
              { id: "delivered", label: `Delivered (${deliveredCount})` },
              { id: "all", label: `All (${dateScopedOrders.length})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={`btn btn-sm ${statusFilter === item.id ? "btn-primary" : "btn-outline"}`}
                onClick={() => setStatusFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <select
              className="select"
              style={{ padding: "6px 10px", fontSize: 12, width: "auto" }}
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="custom">Select Date</option>
            </select>
            {dateFilter === "custom" && (
              <input
                type="date"
                className="input"
                style={{ padding: "5px 8px", fontSize: 12, width: "auto" }}
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
              />
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => window.print()}
            >
              🖨 Print Sheet
            </button>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className="form-note" style={{ margin: "auto 4px auto 0", fontWeight: 600 }}>
              Group by:
            </span>
            {[
              { id: "pincode", label: "📍 Same PIN Code" },
              { id: "area", label: "🏘 Same Area / City" },
              { id: "flat", label: "All List" },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                className={`btn btn-sm ${groupMode === g.id ? "btn-primary" : "btn-outline"}`}
                style={{ padding: "5px 12px", fontSize: 12 }}
                onClick={() => setGroupMode(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            className="input"
            style={{ maxWidth: 320, padding: "7px 12px", fontSize: 13 }}
            placeholder="Search PIN, Area, Name, Phone..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
      </div>

      {/* Grouped Orders by PIN Code / Area */}
      {visibleOrders.length === 0 ? (
        <div className="empty-state">
          <h3>No orders in this Shipping view</h3>
          <p>
            Move orders from <strong>Orders → Ready to Ship → Mark Shipped</strong> to manage delivery routes and cash/online collections here.
          </p>
        </div>
      ) : (
        groupedSections.map((group) => {
          const groupTotal = group.orders.reduce(
            (sum, o) => sum + Number(o.pricing?.total || 0),
            0,
          );
          const groupCash = group.orders.reduce(
            (sum, o) =>
              getRecordedPaymentMode(o) === "cash"
                ? sum + Number(o.pricing?.total || 0)
                : sum,
            0,
          );
          const groupOnline = group.orders.reduce(
            (sum, o) =>
              getRecordedPaymentMode(o) === "online"
                ? sum + Number(o.pricing?.total || 0)
                : sum,
            0,
          );

          return (
            <section
              key={group.key}
              className="panel"
              style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}
            >
              {/* Route / Cluster Header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  paddingBottom: 10,
                  borderBottom: "2px solid #142D4E",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 16, color: "#142D4E" }}>
                    {group.key}
                  </strong>
                  <span
                    style={{
                      background: "#142D4E",
                      color: "#FFFFFF",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "3px 10px",
                      borderRadius: 999,
                    }}
                  >
                    {group.orders.length} order{group.orders.length > 1 ? "s" : ""}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
                  <span>
                    Total: <strong>{formatINR(groupTotal)}</strong>
                  </span>
                  {groupCash > 0 && (
                    <span style={{ color: "#15803d", fontWeight: 600 }}>
                      Cash: {formatINR(groupCash)}
                    </span>
                  )}
                  {groupOnline > 0 && (
                    <span style={{ color: "#142D4E", fontWeight: 600 }}>
                      Online: {formatINR(groupOnline)}
                    </span>
                  )}
                </div>
              </div>

              {/* Orders in this PIN / Area Group */}
              {group.orders.map((order) => {
                const mode = getRecordedPaymentMode(order);
                const isDelivered =
                  (order.orderStatus || "").toLowerCase() === "delivered";
                const phone10 = String(order.customer?.phone || "")
                  .replace(/\D/g, "")
                  .slice(-10);

                return (
                  <div
                    key={order.orderNumber}
                    style={{
                      border: "1px solid var(--line)",
                      borderRadius: 8,
                      padding: 12,
                      background: isDelivered ? "#f8fafc" : "#FFFFFF",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: 12,
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      <OrderThumb order={order} products={products} />

                      <div style={{ flex: 1, minWidth: 210 }}>
                        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                          <strong style={{ fontSize: 14, color: "#142D4E" }}>
                            {order.customer?.fullName || "Customer"}
                          </strong>
                          <span className="form-note" style={{ margin: 0 }}>
                            {order.orderNumber}
                          </span>
                          {mode === "cash" && (
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                padding: "2px 8px",
                                borderRadius: 999,
                                background: "#dcfce7",
                                color: "#15803d",
                              }}
                            >
                              ✓ CASH
                            </span>
                          )}
                          {mode === "online" && (
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                padding: "2px 8px",
                                borderRadius: 999,
                                background: "#e0e7ff",
                                color: "#142D4E",
                              }}
                            >
                              ✓ ONLINE
                            </span>
                          )}
                        </div>
                        <p style={{ margin: "3px 0 0", fontSize: 13, color: "var(--mute)" }}>
                          {(order.items || [])
                            .map((i) => `${i.name} × ${i.quantity}`)
                            .join(", ")}
                        </p>
                        <p style={{ margin: "3px 0 0", fontSize: 12, color: "var(--mute)" }}>
                          📍 {order.address?.street}
                          {order.address?.landmark ? `, ${order.address.landmark}` : ""},{" "}
                          {order.address?.city} — <strong>{order.address?.pincode}</strong>
                        </p>
                      </div>

                      <div style={{ textAlign: "right", minWidth: 90 }}>
                        <strong style={{ fontSize: 18, color: "#142D4E" }}>
                          {formatINR(order.pricing?.total)}
                        </strong>
                        <p className="form-note" style={{ margin: 0 }}>
                          {isDelivered ? "DELIVERED" : (order.orderStatus || "").toUpperCase()}
                        </p>
                      </div>
                    </div>

                    {/* Action Row: Call / WhatsApp + Mark Delivered Cash or Online */}
                    <div
                      className="no-print"
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        paddingTop: 10,
                        borderTop: "1px solid var(--line)",
                      }}
                    >
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {phone10 && (
                          <>
                            <a
                              href={`tel:+91${phone10}`}
                              className="btn btn-outline btn-sm"
                              style={{ textDecoration: "none", padding: "5px 10px", fontSize: 12 }}
                            >
                              📞 {order.customer.phone}
                            </a>
                            <a
                              href={`https://wa.me/91${phone10}?text=${encodeURIComponent(`Hi ${order.customer?.fullName || ""}, your order ${order.orderNumber} (${formatINR(order.pricing?.total)}) is out for delivery!`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                padding: "5px 10px",
                                borderRadius: 4,
                                background: "#16a34a",
                                color: "#FFFFFF",
                                fontSize: 12,
                                fontWeight: 600,
                                textDecoration: "none",
                              }}
                            >
                              WhatsApp
                            </a>
                          </>
                        )}
                      </div>

                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          disabled={busyOrder === order.orderNumber}
                          className={`btn btn-sm ${mode === "cash" && isDelivered ? "btn-primary" : "btn-outline"}`}
                          style={
                            mode === "cash" && isDelivered
                              ? { background: "#15803d", borderColor: "#15803d", color: "#FFFFFF" }
                              : { borderColor: "#15803d", color: "#15803d" }
                          }
                          onClick={() => handleCollectAndDeliver(order, "cash")}
                        >
                          💵 {isDelivered ? "Cash ✓" : "Deliver (Cash)"}
                        </button>
                        <button
                          type="button"
                          disabled={busyOrder === order.orderNumber}
                          className={`btn btn-sm ${mode === "online" && isDelivered ? "btn-primary" : "btn-outline"}`}
                          onClick={() => handleCollectAndDeliver(order, "online")}
                        >
                          📱 {isDelivered ? "Online ✓" : "Deliver (Online)"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          );
        })
      )}
    </div>
  );
}
