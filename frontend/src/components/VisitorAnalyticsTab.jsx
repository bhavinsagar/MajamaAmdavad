import { useCallback, useEffect, useMemo, useState } from "react";
import { brandPrompt } from "../utils/brandDialog.js";
import {
  clearAdminAnalytics,
  fetchAdminAnalytics,
  formatFriendlyPage,
  getWeekStart,
  pad2,
  toLocalDateKey,
  toLocalMonthKey,
} from "../utils/visitorAnalytics.js";

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function countBy(items, getter) {
  const map = new Map();
  for (const item of items) {
    const key = getter(item) || "Unknown";
    map.set(key, (map.get(key) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export default function VisitorAnalyticsTab({ token, products = [], orders = [], onNotice }) {
  const [events, setEvents] = useState([]);
  const [sourceType, setSourceType] = useState("server");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("daily"); // daily | weekly | monthly | yearly
  const [selectedDay, setSelectedDay] = useState(() => toLocalDateKey(new Date()));
  const [selectedMonth, setSelectedMonth] = useState(() => toLocalMonthKey(new Date()));
  const [selectedYear, setSelectedYear] = useState(() => String(new Date().getFullYear()));
  const [filterPeriodOnly, setFilterPeriodOnly] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [leadSearch, setLeadSearch] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminAnalytics(token);
      setEvents(Array.isArray(res.events) ? res.events : []);
      setSourceType(res.source || "server");
    } catch (err) {
      setError(err.message || "Could not load visitor analytics.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const id = window.setInterval(() => {
      setNowTick(Date.now());
      loadAnalytics();
    }, 15000);
    return () => window.clearInterval(id);
  }, [autoRefresh, loadAnalytics]);

  const parsedAllEvents = useMemo(() => {
    return events
      .map((ev) => {
        const d = new Date(ev.ts);
        if (Number.isNaN(d.getTime())) return null;
        return {
          ...ev,
          eventType: ev.eventType || "page_view",
          dateObj: d,
          dayKey: toLocalDateKey(d),
          monthKey: toLocalMonthKey(d),
          yearKey: String(d.getFullYear()),
          weekKey: toLocalDateKey(getWeekStart(d)),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.dateObj - a.dateObj);
  }, [events]);

  const parsedEvents = useMemo(
    () => parsedAllEvents.filter((ev) => ev.eventType === "page_view"),
    [parsedAllEvents],
  );

  // Real-time Active Visitors in last 5 minutes
  const activeVisitorsNow = useMemo(() => {
    const cutoff = nowTick - 5 * 60 * 1000;
    const activeSet = new Set();
    for (const ev of parsedAllEvents) {
      if (ev.dateObj.getTime() >= cutoff) {
        activeSet.add(ev.visitorId || ev.ipHash || ev.id);
      }
    }
    return activeSet.size;
  }, [parsedAllEvents, nowTick]);

  const availableYears = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    for (const ev of parsedEvents) set.add(ev.yearKey);
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [parsedEvents]);

  // Events filtered when "Filter details to selected date/month/year" is enabled
  const scopedEvents = useMemo(() => {
    if (!filterPeriodOnly) return parsedEvents;
    if (period === "daily") {
      return parsedEvents.filter((ev) => ev.dayKey === selectedDay);
    }
    if (period === "weekly") {
      const weekKey = toLocalDateKey(getWeekStart(new Date(`${selectedDay}T00:00:00`)));
      return parsedEvents.filter((ev) => ev.weekKey === weekKey);
    }
    if (period === "monthly") {
      return parsedEvents.filter((ev) => ev.monthKey === selectedMonth);
    }
    return parsedEvents.filter((ev) => ev.yearKey === selectedYear);
  }, [parsedEvents, filterPeriodOnly, period, selectedDay, selectedMonth, selectedYear]);

  // Build chart buckets for Daily (last 14 days ending on selectedDay), Weekly (last 12 weeks), Monthly (12 months of selectedYear), Yearly (all years)
  const chartBuckets = useMemo(() => {
    const buckets = [];
    const now = new Date();

    if (period === "daily") {
      const endDate = selectedDay ? new Date(`${selectedDay}T00:00:00`) : now;
      for (let i = 13; i >= 0; i -= 1) {
        const d = new Date(endDate);
        d.setDate(d.getDate() - i);
        const key = toLocalDateKey(d);
        const dayEvents = parsedEvents.filter((e) => e.dayKey === key);
        const unique = new Set(dayEvents.map((e) => e.visitorId || e.ipHash)).size;
        buckets.push({
          key,
          label: `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`,
          visits: dayEvents.length,
          unique,
          active: key === selectedDay,
        });
      }
      return buckets;
    }

    if (period === "weekly") {
      const thisWeekStart = getWeekStart(now);
      for (let i = 11; i >= 0; i -= 1) {
        const start = new Date(thisWeekStart);
        start.setDate(start.getDate() - i * 7);
        const key = toLocalDateKey(start);
        const weekEvents = parsedEvents.filter((e) => e.weekKey === key);
        const unique = new Set(weekEvents.map((e) => e.visitorId || e.ipHash)).size;
        buckets.push({
          key,
          label: `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]}`,
          visits: weekEvents.length,
          unique,
          active: i === 0,
        });
      }
      return buckets;
    }

    if (period === "monthly") {
      const yr = Number(selectedYear) || now.getFullYear();
      for (let m = 0; m < 12; m += 1) {
        const key = `${yr}-${pad2(m + 1)}`;
        const monthEvents = parsedEvents.filter((e) => e.monthKey === key);
        const unique = new Set(monthEvents.map((e) => e.visitorId || e.ipHash)).size;
        buckets.push({
          key,
          label: MONTHS_SHORT[m],
          visits: monthEvents.length,
          unique,
          active: key === selectedMonth,
        });
      }
      return buckets;
    }

    // Yearly
    const years = [...availableYears].sort();
    for (const yr of years) {
      const yearEvents = parsedEvents.filter((e) => e.yearKey === yr);
      const unique = new Set(yearEvents.map((e) => e.visitorId || e.ipHash)).size;
      buckets.push({
        key: yr,
        label: yr,
        visits: yearEvents.length,
        unique,
        active: yr === selectedYear,
      });
    }
    return buckets;
  }, [parsedEvents, period, selectedDay, selectedMonth, selectedYear, availableYears]);

  const maxBucketVisits = useMemo(
    () => Math.max(1, ...chartBuckets.map((b) => b.visits)),
    [chartBuckets],
  );

  // KPI metrics
  const kpis = useMemo(() => {
    const totalVisits = scopedEvents.length;
    const uniqueVisitors = new Set(scopedEvents.map((e) => e.visitorId || e.ipHash)).size;
    const todayKey = toLocalDateKey(new Date());
    const todayVisits = parsedEvents.filter((e) => e.dayKey === todayKey).length;
    const mobileCount = scopedEvents.filter((e) => e.device === "Mobile").length;
    const mobilePct = totalVisits > 0 ? Math.round((mobileCount / totalVisits) * 100) : 0;

    // Selected bucket summary
    const thisWeekKey = toLocalDateKey(getWeekStart(new Date()));
    const thisMonthKey = toLocalMonthKey(new Date());
    const weekVisits = parsedEvents.filter((e) => e.weekKey === thisWeekKey).length;
    const monthVisits = parsedEvents.filter((e) => e.monthKey === thisMonthKey).length;

    return {
      totalVisits,
      uniqueVisitors,
      todayVisits,
      mobilePct,
      weekVisits,
      monthVisits,
    };
  }, [scopedEvents, parsedEvents]);

  const topPages = useMemo(() => {
    const map = new Map();
    for (const ev of scopedEvents) {
      const p = ev.path || "/";
      if (!map.has(p)) {
        map.set(p, { path: p, visits: 0, visitors: new Set() });
      }
      const entry = map.get(p);
      entry.visits += 1;
      entry.visitors.add(ev.visitorId || ev.ipHash);
    }
    return Array.from(map.values())
      .map((item) => ({
        path: item.path,
        label: formatFriendlyPage(item.path, products),
        visits: item.visits,
        unique: item.visitors.size,
      }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 10);
  }, [scopedEvents, products]);

  const deviceBreakdown = useMemo(
    () => countBy(scopedEvents, (e) => e.device).slice(0, 5),
    [scopedEvents],
  );
  const browserBreakdown = useMemo(
    () => countBy(scopedEvents, (e) => e.browser).slice(0, 5),
    [scopedEvents],
  );
  const osBreakdown = useMemo(
    () => countBy(scopedEvents, (e) => e.os).slice(0, 5),
    [scopedEvents],
  );
  const sourceBreakdown = useMemo(
    () => countBy(scopedEvents, (e) => e.source || "Direct").slice(0, 6),
    [scopedEvents],
  );

  // Conversion Funnel (scoped by same filterPeriodOnly flag)
  const scopedAllEvents = useMemo(() => {
    if (!filterPeriodOnly) return parsedAllEvents;
    if (period === "daily") return parsedAllEvents.filter((ev) => ev.dayKey === selectedDay);
    if (period === "weekly") {
      const weekKey = toLocalDateKey(getWeekStart(new Date(`${selectedDay}T00:00:00`)));
      return parsedAllEvents.filter((ev) => ev.weekKey === weekKey);
    }
    if (period === "monthly") return parsedAllEvents.filter((ev) => ev.monthKey === selectedMonth);
    return parsedAllEvents.filter((ev) => ev.yearKey === selectedYear);
  }, [parsedAllEvents, filterPeriodOnly, period, selectedDay, selectedMonth, selectedYear]);

  const funnelStats = useMemo(() => {
    const visitors = new Set(
      scopedAllEvents
        .filter((e) => e.eventType === "page_view")
        .map((e) => e.visitorId || e.ipHash),
    ).size;
    const cartSessions = new Set(
      scopedAllEvents
        .filter((e) => e.eventType === "add_to_cart")
        .map((e) => e.sessionId || e.visitorId || e.id),
    ).size;
    const checkoutSessions = new Set(
      scopedAllEvents
        .filter((e) => e.eventType === "page_view" && e.path === "/checkout")
        .map((e) => e.sessionId || e.visitorId || e.id),
    ).size;
    const trackedOrders = scopedAllEvents.filter((e) => e.eventType === "order_placed").length;
    const liveOrdersCount = Math.max(
      trackedOrders,
      filterPeriodOnly ? trackedOrders : orders.filter((o) => o.orderStatus !== "cancelled").length,
    );
    const pct = (num, den) => (den > 0 ? Math.min(100, Math.round((num / den) * 100)) : 0);

    return {
      visitors,
      cartAdds: cartSessions,
      checkoutVisits: checkoutSessions,
      ordersPlaced: liveOrdersCount,
      cartRate: pct(cartSessions, visitors),
      checkoutRate: pct(checkoutSessions, visitors),
      orderRate: pct(liveOrdersCount, visitors),
    };
  }, [scopedAllEvents, orders, filterPeriodOnly]);

  // Product Views vs. Orders Report
  const productComparison = useMemo(() => {
    const viewMap = new Map();
    const cartMap = new Map();
    const orderMap = new Map();

    for (const ev of scopedAllEvents) {
      if (ev.eventType === "page_view" && ev.path?.startsWith("/products/")) {
        const slug = ev.path.replace("/products/", "");
        viewMap.set(slug, (viewMap.get(slug) || 0) + 1);
      } else if (ev.eventType === "add_to_cart" && ev.productSlug) {
        cartMap.set(ev.productSlug, (cartMap.get(ev.productSlug) || 0) + 1);
      }
    }

    for (const ord of orders) {
      if (ord.orderStatus === "cancelled") continue;
      for (const item of ord.items || []) {
        const slug = item.slug || item.productSlug;
        if (!slug) continue;
        orderMap.set(slug, (orderMap.get(slug) || 0) + (Number(item.quantity) || 1));
      }
    }

    return products
      .map((p) => {
        const views = viewMap.get(p.slug) || 0;
        const carts = cartMap.get(p.slug) || 0;
        const orderedQty = orderMap.get(p.slug) || 0;
        const conv = views > 0 ? ((orderedQty / views) * 100).toFixed(1) : "0.0";
        return {
          slug: p.slug,
          name: p.name,
          views,
          carts,
          orderedQty,
          conv,
        };
      })
      .filter((row) => row.views > 0 || row.carts > 0 || row.orderedQty > 0)
      .sort((a, b) => b.views - a.views || b.orderedQty - a.orderedQty)
      .slice(0, 12);
  }, [scopedAllEvents, products, orders]);

  // Identified Visitors & Customer Details Directory (Name, Phone, Email, Address)
  const identifiedVisitors = useMemo(() => {
    const map = new Map();

    function upsertPerson(key, entry) {
      if (!key) return;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, entry);
        return;
      }
      map.set(key, {
        ...existing,
        name: entry.name || existing.name,
        phone: entry.phone || existing.phone,
        email: entry.email || existing.email,
        address: entry.address || existing.address,
        city: entry.city || existing.city,
        state: entry.state || existing.state,
        pincode: entry.pincode || existing.pincode,
        leadSource: entry.leadSource || existing.leadSource,
        device: entry.device || existing.device,
        source: entry.source || existing.source,
        lastSeen:
          entry.lastSeenDate > existing.lastSeenDate
            ? entry.lastSeen
            : existing.lastSeen,
        lastSeenDate:
          entry.lastSeenDate > existing.lastSeenDate
            ? entry.lastSeenDate
            : existing.lastSeenDate,
      });
    }

    for (const ev of scopedAllEvents) {
      if (ev.eventType !== "visitor_profile" || !ev.profile) continue;
      const p = ev.profile;
      const key =
        (p.phone || "").replace(/\D/g, "").slice(-10) ||
        (p.email || "").toLowerCase() ||
        ev.visitorId;
      upsertPerson(key, {
        key,
        name: p.name || "",
        phone: p.phone || "",
        email: p.email || "",
        address: p.address || "",
        city: p.city || "",
        state: p.state || "",
        pincode: p.pincode || "",
        leadSource: p.leadSource || "Website Form",
        device: `${ev.device || "Unknown"} · ${ev.browser || ""}`.trim(),
        source: ev.source || "Direct",
        lastSeen: ev.dateObj,
        lastSeenDate: ev.dateObj.getTime(),
      });
    }

    for (const ord of orders) {
      const c = ord.customer || {};
      const a = ord.shippingAddress || ord.address || {};
      const d = ord.createdAt ? new Date(ord.createdAt) : new Date(0);
      if (filterPeriodOnly && !Number.isNaN(d.getTime())) {
        const dk = toLocalDateKey(d);
        const mk = toLocalMonthKey(d);
        const yk = String(d.getFullYear());
        const wk = toLocalDateKey(getWeekStart(d));
        const targetWk = toLocalDateKey(getWeekStart(new Date(`${selectedDay}T00:00:00`)));
        if (period === "daily" && dk !== selectedDay) continue;
        if (period === "weekly" && wk !== targetWk) continue;
        if (period === "monthly" && mk !== selectedMonth) continue;
        if (period === "yearly" && yk !== selectedYear) continue;
      }
      const key =
        (c.phone || "").replace(/\D/g, "").slice(-10) ||
        (c.email || "").toLowerCase() ||
        ord.orderNumber;
      const addrLine = [a.line1, a.line2].filter(Boolean).join(", ");
      upsertPerson(key, {
        key,
        name: c.fullName || c.name || "",
        phone: c.phone || "",
        email: c.email || "",
        address: addrLine,
        city: a.city || "",
        state: a.state || "",
        pincode: a.pincode || "",
        leadSource: `Order #${ord.orderNumber}`,
        device: "Website Order",
        source: ord.paymentMethod === "cod" ? "COD" : "Online",
        lastSeen: d,
        lastSeenDate: d.getTime(),
      });
    }

    const q = leadSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((item) => {
        if (!q) return true;
        return [
          item.name,
          item.phone,
          item.email,
          item.address,
          item.city,
          item.pincode,
          item.leadSource,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => b.lastSeenDate - a.lastSeenDate);
  }, [scopedAllEvents, orders, leadSearch, filterPeriodOnly, period, selectedDay, selectedMonth, selectedYear]);

  function handleExportVisitorsCsv() {
    if (identifiedVisitors.length === 0) return;
    const header = [
      "Name",
      "Phone",
      "Email",
      "Address",
      "City",
      "State",
      "Pincode",
      "Source",
      "Device",
      "LastSeen",
    ];
    const rows = identifiedVisitors.map((v) => [
      v.name,
      v.phone,
      v.email,
      v.address,
      v.city,
      v.state,
      v.pincode,
      v.leadSource,
      v.device,
      v.lastSeen ? v.lastSeen.toISOString() : "",
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `visitor-contacts-${toLocalDateKey(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotice?.("Visitor contact details CSV exported.");
  }

  function handleExportCsv() {
    if (scopedEvents.length === 0) return;
    const header = [
      "Timestamp",
      "Date",
      "Path",
      "Device",
      "OS",
      "Browser",
      "Screen",
      "Source",
      "VisitorID",
      "MaskedIPHash",
    ];
    const rows = scopedEvents.map((ev) => [
      ev.ts,
      ev.dayKey,
      ev.path,
      ev.device,
      ev.os,
      ev.browser,
      ev.screen || "",
      ev.source || "Direct",
      ev.visitorId || "",
      ev.ipHash || "",
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `visitor-analytics-${toLocalDateKey(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotice?.("Visitor analytics CSV exported.");
  }

  async function handleClear() {
    const password = await brandPrompt(
      "Enter your Admin Password to permanently clear all visitor analytics logs:",
      "",
      {
        title: "Admin Password Required",
        confirmText: "Clear Logs",
        cancelText: "Cancel",
        inputType: "password",
      },
    );
    if (password === null) return;
    if (!password) {
      setError("Please enter your Admin Password to clear logs.");
      return;
    }
    setError("");
    try {
      await clearAdminAnalytics(token, password);
      setEvents([]);
      onNotice?.("Visitor analytics logs cleared.");
    } catch (err) {
      setError(err.message || "Could not clear analytics.");
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Security & Action Bar */}
      <div
        className="admin-panel-card"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          borderLeft: "5px solid #800020",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: 18, color: "#142D4E" }}>
              Website Visitor Analytics
            </h2>
            <span
              style={{
                background: "#142D4E",
                color: "#FFFFFF",
                fontSize: 11,
                fontWeight: 700,
                padding: "3px 9px",
                borderRadius: 999,
              }}
            >
              🔒 Admin-Only · Bots Filtered
            </span>
            <span
              style={{
                background: "#800020",
                color: "#FFFFFF",
                fontSize: 11,
                fontWeight: 700,
                padding: "3px 9px",
                borderRadius: 999,
              }}
            >
              🟢 Active Now (5m): {activeVisitorsNow}
            </span>
            <span
              style={{
                background: "#f8f4f5",
                color: "#800020",
                border: "1px solid #800020",
                fontSize: 11,
                fontWeight: 700,
                padding: "3px 9px",
                borderRadius: 999,
              }}
            >
              {sourceType === "server" ? "Live Server Logs" : "Local Browser Logs"}
            </span>
          </div>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 12.5 }}>
            Securely tracks website visits across Daily, Weekly, Monthly, and Yearly views with hashed IP privacy.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 12,
              fontWeight: 600,
              color: "#142D4E",
              cursor: "pointer",
              marginRight: 4,
            }}
          >
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Live 15s
          </label>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={loadAnalytics}
            disabled={loading}
          >
            ↻ Refresh
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleExportCsv}
            disabled={scopedEvents.length === 0}
          >
            ⬇ Export CSV
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleClear}
            style={{
              background: "#800020",
              color: "#FFFFFF",
              borderColor: "#800020",
            }}
          >
            🗑 Clear Logs
          </button>
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      {/* Period Switcher + Date Filter */}
      <div
        className="admin-panel-card"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {[
            { id: "daily", label: "Daily" },
            { id: "weekly", label: "Weekly" },
            { id: "monthly", label: "Monthly" },
            { id: "yearly", label: "Yearly" },
          ].map((item) => {
            const active = period === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 999,
                  border: active ? "1px solid #800020" : "1px solid #cbd5e1",
                  background: active ? "#800020" : "#FFFFFF",
                  color: active ? "#FFFFFF" : "#142D4E",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          {(period === "daily" || period === "weekly") && (
            <input
              type="date"
              className="input"
              style={{ width: "auto", padding: "6px 10px", fontSize: 13 }}
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
            />
          )}
          {period === "monthly" && (
            <div style={{ display: "flex", gap: 8 }}>
              <select
                className="input"
                style={{ width: "auto", padding: "6px 10px", fontSize: 13 }}
                value={selectedYear}
                onChange={(e) => {
                  setSelectedYear(e.target.value);
                  setSelectedMonth(`${e.target.value}-${selectedMonth.slice(5, 7)}`);
                }}
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <input
                type="month"
                className="input"
                style={{ width: "auto", padding: "6px 10px", fontSize: 13 }}
                value={selectedMonth}
                onChange={(e) => {
                  setSelectedMonth(e.target.value);
                  if (e.target.value) setSelectedYear(e.target.value.slice(0, 4));
                }}
              />
            </div>
          )}
          {period === "yearly" && (
            <select
              className="input"
              style={{ width: "auto", padding: "6px 10px", fontSize: 13 }}
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          )}

          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12.5,
              fontWeight: 600,
              color: "#142D4E",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={filterPeriodOnly}
              onChange={(e) => setFilterPeriodOnly(e.target.checked)}
            />
            Filter tables to selected {period === "daily" ? "day" : period === "weekly" ? "week" : period === "monthly" ? "month" : "year"}
          </label>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card kpi-burgundy">
          <span className="admin-kpi-label">
            {filterPeriodOnly ? "Selected Visits" : "Total Visits"}
          </span>
          <strong className="admin-kpi-value">{kpis.totalVisits}</strong>
          <span className="admin-kpi-sub">Page views recorded</span>
        </div>

        <div className="admin-kpi-card kpi-navy">
          <span className="admin-kpi-label">Unique Visitors</span>
          <strong className="admin-kpi-value">{kpis.uniqueVisitors}</strong>
          <span className="admin-kpi-sub">Distinct browsers / devices</span>
        </div>

        <div className="admin-kpi-card kpi-white-navy">
          <span className="admin-kpi-label">Today / This Week</span>
          <strong className="admin-kpi-value">
            {kpis.todayVisits} / {kpis.weekVisits}
          </strong>
          <span className="admin-kpi-sub">This month: {kpis.monthVisits} visits</span>
        </div>

        <div className="admin-kpi-card kpi-white-burgundy">
          <span className="admin-kpi-label">Mobile Traffic</span>
          <strong className="admin-kpi-value">{kpis.mobilePct}%</strong>
          <span className="admin-kpi-sub">
            {100 - kpis.mobilePct}% Desktop / Tablet
          </span>
        </div>
      </div>

      {/* Conversion Funnel */}
      <div className="admin-panel-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 15.5, color: "#142D4E" }}>
              Shopping Conversion Funnel
            </h3>
            <p className="muted" style={{ margin: "2px 0 0", fontSize: 12 }}>
              Website Visitors → Added to Cart → Visited Checkout → Orders Placed
            </p>
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: 12,
          }}
        >
          {[
            {
              step: "1. Unique Visitors",
              value: funnelStats.visitors,
              pct: "100%",
              bg: "#142D4E",
              color: "#FFFFFF",
            },
            {
              step: "2. Added to Cart",
              value: funnelStats.cartAdds,
              pct: `${funnelStats.cartRate}% of visitors`,
              bg: "#FFFFFF",
              color: "#142D4E",
              border: "2px solid #142D4E",
            },
            {
              step: "3. Visited Checkout",
              value: funnelStats.checkoutVisits,
              pct: `${funnelStats.checkoutRate}% of visitors`,
              bg: "#FFFFFF",
              color: "#800020",
              border: "2px solid #800020",
            },
            {
              step: "4. Orders Placed",
              value: funnelStats.ordersPlaced,
              pct: `${funnelStats.orderRate}% conversion`,
              bg: "#800020",
              color: "#FFFFFF",
            },
          ].map((stage) => (
            <div
              key={stage.step}
              style={{
                background: stage.bg,
                color: stage.color,
                border: stage.border || "1px solid transparent",
                borderRadius: 12,
                padding: "12px 14px",
                display: "grid",
                gap: 4,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.9 }}>
                {stage.step}
              </span>
              <strong style={{ fontSize: 24, lineHeight: 1.15 }}>
                {stage.value}
              </strong>
              <span style={{ fontSize: 11.5, fontWeight: 600, opacity: 0.85 }}>
                {stage.pct}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Bar Chart */}
      <div className="admin-panel-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 14,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 16, color: "#142D4E" }}>
              {period === "daily" && "Daily Visits (Last 14 Days)"}
              {period === "weekly" && "Weekly Visits (Last 12 Weeks)"}
              {period === "monthly" && `Monthly Visits (${selectedYear})`}
              {period === "yearly" && "Yearly Visits"}
            </h3>
            <p className="muted" style={{ margin: "2px 0 0", fontSize: 12 }}>
              Burgundy = Total Visits · Navy = Unique Visitors
            </p>
          </div>
        </div>

        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 8, alignItems: "end", height: 170, padding: "12px 8px" }}>
            {[45, 72, 38, 88, 60, 95, 52, 78, 64, 82, 49, 90].map((h, idx) => (
              <div key={idx} className="skeleton-shimmer" style={{ height: `${h}%`, borderRadius: "6px 6px 0 0" }} />
            ))}
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${Math.max(1, chartBuckets.length)}, minmax(34px, 1fr))`,
              gap: 8,
              alignItems: "end",
              minHeight: 190,
              padding: "12px 8px 6px",
              overflowX: "auto",
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            {chartBuckets.map((b) => {
              const visitH = Math.max(4, Math.round((b.visits / maxBucketVisits) * 140));
              const uniqH = Math.max(b.unique > 0 ? 4 : 0, Math.round((b.unique / maxBucketVisits) * 140));
              return (
                <div
                  key={b.key}
                  title={`${b.label}: ${b.visits} visits (${b.unique} unique)`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#142D4E" }}>
                    {b.visits}
                  </span>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-end",
                      gap: 3,
                      height: 144,
                    }}
                  >
                    <div
                      style={{
                        width: 12,
                        height: visitH,
                        background: b.active ? "#800020" : "#a3334d",
                        borderRadius: "4px 4px 0 0",
                      }}
                    />
                    <div
                      style={{
                        width: 10,
                        height: uniqH,
                        background: "#142D4E",
                        borderRadius: "4px 4px 0 0",
                      }}
                    />
                  </div>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: b.active ? 800 : 600,
                      color: b.active ? "#800020" : "#475569",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Breakdowns Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 16,
        }}
      >
        {/* Top Pages */}
        <div className="admin-panel-card">
          <h3 style={{ margin: "0 0 12px", fontSize: 15, color: "#142D4E" }}>
            Top Pages &amp; Products Viewed
          </h3>
          {topPages.length === 0 ? (
            <p className="muted" style={{ fontSize: 13 }}>No visits recorded yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {topPages.map((p) => (
                <div
                  key={p.path}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    paddingBottom: 6,
                    borderBottom: "1px dashed #e2e8f0",
                    fontSize: 13,
                  }}
                >
                  <span
                    style={{
                      color: "#142D4E",
                      fontWeight: 600,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                    title={p.path}
                  >
                    {p.label}
                  </span>
                  <span style={{ color: "#800020", fontWeight: 700, flexShrink: 0 }}>
                    {p.visits} ({p.unique} uniq)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Devices & OS */}
        <div className="admin-panel-card">
          <h3 style={{ margin: "0 0 12px", fontSize: 15, color: "#142D4E" }}>
            Devices &amp; Operating Systems
          </h3>
          <div style={{ display: "grid", gap: 10 }}>
            <div>
              <p className="muted" style={{ fontSize: 11.5, fontWeight: 700, margin: "0 0 6px" }}>
                DEVICES
              </p>
              {deviceBreakdown.length === 0 ? (
                <p className="muted" style={{ fontSize: 13 }}>No data yet.</p>
              ) : (
                deviceBreakdown.map((d) => (
                  <div
                    key={d.label}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 13,
                      padding: "3px 0",
                    }}
                  >
                    <span style={{ color: "#142D4E", fontWeight: 600 }}>{d.label}</span>
                    <span style={{ color: "#800020", fontWeight: 700 }}>{d.count}</span>
                  </div>
                ))
              )}
            </div>
            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 10 }}>
              <p className="muted" style={{ fontSize: 11.5, fontWeight: 700, margin: "0 0 6px" }}>
                OPERATING SYSTEMS
              </p>
              {osBreakdown.map((o) => (
                <div
                  key={o.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    padding: "3px 0",
                  }}
                >
                  <span style={{ color: "#142D4E", fontWeight: 600 }}>{o.label}</span>
                  <span style={{ color: "#800020", fontWeight: 700 }}>{o.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Traffic Sources & Browsers */}
        <div className="admin-panel-card">
          <h3 style={{ margin: "0 0 12px", fontSize: 15, color: "#142D4E" }}>
            Traffic Sources &amp; Browsers
          </h3>
          <div style={{ display: "grid", gap: 10 }}>
            <div>
              <p className="muted" style={{ fontSize: 11.5, fontWeight: 700, margin: "0 0 6px" }}>
                SOURCES
              </p>
              {sourceBreakdown.length === 0 ? (
                <p className="muted" style={{ fontSize: 13 }}>No data yet.</p>
              ) : (
                sourceBreakdown.map((s) => (
                  <div
                    key={s.label}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 13,
                      padding: "3px 0",
                    }}
                  >
                    <span style={{ color: "#142D4E", fontWeight: 600 }}>{s.label}</span>
                    <span style={{ color: "#800020", fontWeight: 700 }}>{s.count}</span>
                  </div>
                ))
              )}
            </div>
            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 10 }}>
              <p className="muted" style={{ fontSize: 11.5, fontWeight: 700, margin: "0 0 6px" }}>
                BROWSERS
              </p>
              {browserBreakdown.map((b) => (
                <div
                  key={b.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    padding: "3px 0",
                  }}
                >
                  <span style={{ color: "#142D4E", fontWeight: 600 }}>{b.label}</span>
                  <span style={{ color: "#800020", fontWeight: 700 }}>{b.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Identified Visitors & Customer Details (Name, Phone, Email, Address) */}
      <div className="admin-panel-card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 15.5, color: "#142D4E" }}>
              Visitor &amp; Customer Details ({identifiedVisitors.length})
            </h3>
            <p className="muted" style={{ margin: "2px 0 0", fontSize: 12 }}>
              Visitors who entered Name, Phone, Email, or Address via Checkout, Contact, Bulk Inquiry, or Orders.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <input
              type="search"
              className="input"
              placeholder="Search name, phone, email, city..."
              style={{ width: 220, padding: "7px 10px", fontSize: 12.5 }}
              value={leadSearch}
              onChange={(e) => setLeadSearch(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleExportVisitorsCsv}
              disabled={identifiedVisitors.length === 0}
            >
              ⬇ Export Contacts CSV
            </button>
          </div>
        </div>

        {identifiedVisitors.length === 0 ? (
          <p className="muted" style={{ fontSize: 13 }}>
            No visitor contact details recorded in this range yet. Details appear here automatically whenever a visitor fills Checkout, Contact, or Bulk Inquiry forms or places an order.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 12.5,
                textAlign: "left",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "2px solid #142D4E", color: "#142D4E" }}>
                  <th style={{ padding: "8px 10px" }}>Name</th>
                  <th style={{ padding: "8px 10px" }}>Phone</th>
                  <th style={{ padding: "8px 10px" }}>Email</th>
                  <th style={{ padding: "8px 10px" }}>Address / City / PIN</th>
                  <th style={{ padding: "8px 10px" }}>Source</th>
                  <th style={{ padding: "8px 10px" }}>Last Seen</th>
                </tr>
              </thead>
              <tbody>
                {identifiedVisitors.slice(0, 100).map((v) => {
                  const cleanDigits = (v.phone || "").replace(/\D/g, "").slice(-10);
                  const fullAddressText = [v.address, v.city, v.state, v.pincode]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <tr key={v.key} style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "8px 10px", fontWeight: 700, color: "#142D4E" }}>
                        {v.name || "—"}
                      </td>
                      <td style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>
                        {v.phone ? (
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <a
                              href={`tel:${v.phone}`}
                              style={{ color: "#142D4E", fontWeight: 600, textDecoration: "none" }}
                            >
                              {v.phone}
                            </a>
                            {cleanDigits.length === 10 && (
                              <a
                                href={`https://wa.me/91${cleanDigits}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: "#800020",
                                  border: "1px solid #800020",
                                  borderRadius: 999,
                                  padding: "2px 7px",
                                  textDecoration: "none",
                                }}
                              >
                                WA
                              </a>
                            )}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td style={{ padding: "8px 10px", color: "#334155" }}>
                        {v.email ? (
                          <a href={`mailto:${v.email}`} style={{ color: "#142D4E" }}>
                            {v.email}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td style={{ padding: "8px 10px", color: "#334155", maxWidth: 260 }}>
                        {fullAddressText || "—"}
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <span
                          style={{
                            background: "#f8f4f5",
                            color: "#800020",
                            border: "1px solid #800020",
                            borderRadius: 999,
                            padding: "2px 8px",
                            fontSize: 11,
                            fontWeight: 700,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {v.leadSource}
                        </span>
                      </td>
                      <td style={{ padding: "8px 10px", whiteSpace: "nowrap", color: "#475569" }}>
                        {v.lastSeen && v.lastSeenDate > 0
                          ? v.lastSeen.toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product Views vs Orders Report */}
      <div className="admin-panel-card">
        <h3 style={{ margin: "0 0 4px", fontSize: 15.5, color: "#142D4E" }}>
          Product Views vs. Orders Report
        </h3>
        <p className="muted" style={{ margin: "0 0 12px", fontSize: 12 }}>
          Compare how often each product page is viewed vs. added to cart and ordered.
        </p>
        {productComparison.length === 0 ? (
          <p className="muted" style={{ fontSize: 13 }}>
            No product views or orders recorded yet.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 12.5,
                textAlign: "left",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "2px solid #142D4E", color: "#142D4E" }}>
                  <th style={{ padding: "8px 10px" }}>Product</th>
                  <th style={{ padding: "8px 10px" }}>Page Views</th>
                  <th style={{ padding: "8px 10px" }}>Cart Adds</th>
                  <th style={{ padding: "8px 10px" }}>Units Ordered</th>
                  <th style={{ padding: "8px 10px" }}>View → Order %</th>
                </tr>
              </thead>
              <tbody>
                {productComparison.map((row) => (
                  <tr
                    key={row.slug}
                    style={{ borderBottom: "1px solid #e2e8f0" }}
                  >
                    <td style={{ padding: "8px 10px", fontWeight: 600, color: "#142D4E" }}>
                      {row.name}
                    </td>
                    <td style={{ padding: "8px 10px", fontWeight: 700, color: "#334155" }}>
                      {row.views}
                    </td>
                    <td style={{ padding: "8px 10px", fontWeight: 700, color: "#142D4E" }}>
                      {row.carts}
                    </td>
                    <td style={{ padding: "8px 10px", fontWeight: 700, color: "#800020" }}>
                      {row.orderedQty}
                    </td>
                    <td style={{ padding: "8px 10px", fontWeight: 700, color: "#142D4E" }}>
                      {row.conv}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Visitor Activity Table */}
      <div className="admin-panel-card">
        <h3 style={{ margin: "0 0 12px", fontSize: 15, color: "#142D4E" }}>
          Recent Visitor Activity (Latest 50)
        </h3>
        {scopedEvents.length === 0 ? (
          <p className="muted" style={{ fontSize: 13 }}>
            No visitor logs in this range yet. Open the store page to test live tracking!
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 12.5,
                textAlign: "left",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "2px solid #142D4E", color: "#142D4E" }}>
                  <th style={{ padding: "8px 10px" }}>Date &amp; Time</th>
                  <th style={{ padding: "8px 10px" }}>Page Visited</th>
                  <th style={{ padding: "8px 10px" }}>Device / OS</th>
                  <th style={{ padding: "8px 10px" }}>Browser</th>
                  <th style={{ padding: "8px 10px" }}>Source</th>
                  <th style={{ padding: "8px 10px" }}>Visitor ID (Masked)</th>
                </tr>
              </thead>
              <tbody>
                {scopedEvents.slice(0, 50).map((ev, idx) => (
                  <tr
                    key={ev.id || `${ev.ts}_${idx}`}
                    style={{ borderBottom: "1px solid #e2e8f0" }}
                  >
                    <td style={{ padding: "8px 10px", whiteSpace: "nowrap", color: "#334155" }}>
                      {ev.dateObj.toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td style={{ padding: "8px 10px", fontWeight: 600, color: "#142D4E" }}>
                      {formatFriendlyPage(ev.path, products)}
                    </td>
                    <td style={{ padding: "8px 10px", color: "#334155" }}>
                      {ev.device} · {ev.os}
                    </td>
                    <td style={{ padding: "8px 10px", color: "#334155" }}>
                      {ev.browser}
                    </td>
                    <td style={{ padding: "8px 10px", color: "#800020", fontWeight: 600 }}>
                      {ev.source || "Direct"}
                    </td>
                    <td style={{ padding: "8px 10px", fontFamily: "monospace", color: "#475569" }}>
                      {(ev.visitorId || "anon").slice(0, 14)} · #{ev.ipHash || "local"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
