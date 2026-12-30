import { useMemo, useState } from "react";
import { formatINR } from "../data/siteConfig.js";
import { saveSiteSettings, useSiteSettings } from "../hooks/useSiteSettings.js";
import { brandConfirm, brandPrompt } from "../utils/brandDialog.js";
import {
  calcPartnerStats,
  doesPartnerMatchOrder,
  findMatchingPartner,
  getAssignedPartnerId,
  getOrderActionDate,
  getOrderAreaLabel,
  getOrderPaymentMode,
  getTodayKey,
  getTodayMonth,
  isOrderDelivered,
  normalizeList,
  normalizePin,
  toDateKey,
} from "../utils/deliveryHelpers.js";

function makePartnerId() {
  return `dp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function makeLoginId(name, seq = 1) {
  const base = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 14);
  if (!base) return `dp${String(seq).padStart(2, "0")}`;
  return `${base}${Math.floor(10 + Math.random() * 90)}`;
}

function makeRandomPassword(name = "") {
  const base = String(name || "")
    .toLowerCase()
    .replace(/[^a-z]+/g, "")
    .slice(0, 4);
  const num = Math.floor(1000 + Math.random() * 9000);
  return base ? `${base}@${num}` : String(num);
}

export default function DeliveryPartnersTab({ orders, onNotice, onError }) {
  const settings = useSiteSettings();
  const partners = Array.isArray(settings.deliveryPartners)
    ? settings.deliveryPartners
    : [];
  const assignments = settings.orderAssignments || {};

  const [dateFilter, setDateFilter] = useState("all"); // all | today | month | custom
  const [customMonth, setCustomMonth] = useState(getTodayMonth);
  const [customDate, setCustomDate] = useState(getTodayKey);
  const [expandedPartnerId, setExpandedPartnerId] = useState("");
  const [shownPins, setShownPins] = useState({});

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    loginId: "",
    loginPin: "",
    pincodesText: "",
    areasText: "",
    active: true,
  });

  // Active non-cancelled orders for PIN/area chips & bulk matching
  const nonCancelledOrders = useMemo(
    () => (orders || []).filter((o) => (o.orderStatus || "").toLowerCase() !== "cancelled"),
    [orders],
  );

  // Date-scoped orders for KPI / Hisab report
  const dateScopedOrders = useMemo(() => {
    if (dateFilter === "all") return nonCancelledOrders;
    return nonCancelledOrders.filter((o) => {
      const dk = toDateKey(getOrderActionDate(o, settings));
      if (dateFilter === "today") return dk === getTodayKey();
      if (dateFilter === "month") return dk.slice(0, 7) === customMonth;
      return dk === customDate;
    });
  }, [nonCancelledOrders, dateFilter, customMonth, customDate, settings]);

  const overallStats = useMemo(
    () => calcPartnerStats(dateScopedOrders, settings),
    [dateScopedOrders, settings],
  );

  // Unique PIN codes & areas from live orders to help admin tap-add quickly
  const suggestedPins = useMemo(() => {
    const s = new Set();
    nonCancelledOrders.forEach((o) => {
      const pin = normalizePin(o.address?.pincode);
      if (pin) s.add(pin);
    });
    return Array.from(s).sort();
  }, [nonCancelledOrders]);

  const suggestedAreas = useMemo(() => {
    const s = new Set();
    nonCancelledOrders.forEach((o) => {
      const lm = String(o.address?.landmark || "").trim();
      const ct = String(o.address?.city || "").trim();
      if (lm) s.add(lm);
      if (ct) s.add(ct);
    });
    return Array.from(s).sort();
  }, [nonCancelledOrders]);

  // Unassigned active (not delivered, not cancelled) orders
  const unassignedActiveOrders = useMemo(
    () =>
      nonCancelledOrders.filter(
        (o) => !isOrderDelivered(o, settings) && !getAssignedPartnerId(o, settings),
      ),
    [nonCancelledOrders, settings],
  );

  const autoMatchableCount = useMemo(
    () =>
      unassignedActiveOrders.filter((o) => Boolean(findMatchingPartner(partners, o)))
        .length,
    [unassignedActiveOrders, partners],
  );

  function resetForm() {
    setEditingId(null);
    setForm({
      name: "",
      phone: "",
      loginId: "",
      loginPin: "",
      pincodesText: "",
      areasText: "",
      active: true,
    });
  }

  function handleSavePartner(e) {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      onError?.("Delivery partner name is required.");
      return;
    }
    const phone = form.phone.replace(/\D/g, "").slice(-10);
    if (form.phone.trim() && phone.length !== 10) {
      onError?.("Please enter a valid 10-digit mobile number (or leave blank).");
      return;
    }
    const loginId = (form.loginId.trim() || makeLoginId(name, partners.length + 1))
      .toLowerCase()
      .replace(/\s+/g, "");
    const duplicate = partners.find(
      (p) =>
        p.id !== editingId &&
        String(p.loginId || "").trim().toLowerCase() === loginId,
    );
    if (duplicate) {
      onError?.(`Login ID "${loginId}" is already used by ${duplicate.name}. Choose a different ID.`);
      return;
    }
    const loginPassword = String(form.loginPin || "").trim();
    if (loginPassword && loginPassword.length < 4) {
      onError?.("Password / PIN must be at least 4 characters.");
      return;
    }
    const loginPin = loginPassword;
    const pincodes = Array.from(
      new Set(normalizeList(form.pincodesText).map(normalizePin).filter(Boolean)),
    );
    const areas = Array.from(new Set(normalizeList(form.areasText)));

    const nextPartners = editingId
      ? partners.map((p) =>
          p.id === editingId
            ? { ...p, name, phone, loginId, loginPin, loginPassword, pincodes, areas, active: form.active }
            : p,
        )
      : [
          ...partners,
          {
            id: makePartnerId(),
            name,
            phone,
            loginId,
            loginPin,
            loginPassword,
            pincodes,
            areas,
            active: form.active,
            createdAt: new Date().toISOString(),
          },
        ];

    try {
      saveSiteSettings({ ...settings, deliveryPartners: nextPartners });
      onNotice?.(
        editingId
          ? `Updated delivery partner "${name}" (ID: ${loginId}${loginPassword ? ` · Password: ${loginPassword}` : ""}).`
          : `Created delivery partner "${name}" (ID: ${loginId}${loginPassword ? ` · Password: ${loginPassword}` : ""}).`,
      );
      resetForm();
    } catch (err) {
      onError?.(err.message);
    }
  }

  function startEdit(p) {
    setEditingId(p.id);
    setForm({
      name: p.name || "",
      phone: p.phone || "",
      loginId: p.loginId || makeLoginId(p.name, partners.length + 1),
      loginPin: p.loginPassword || p.loginPin || "",
      pincodesText: (p.pincodes || []).join(", "),
      areasText: (p.areas || []).join(", "),
      active: p.active !== false,
    });
    window.scrollTo({ top: 180, behavior: "smooth" });
  }

  async function handleDelete(p) {
    const ok = await brandConfirm(
      `Delete delivery partner "${p.name}"? Their past order history will remain safely in Orders.`,
      { title: "Delete Delivery Partner", confirmText: "Delete" },
    );
    if (!ok) return;
    const nextPartners = partners.filter((x) => x.id !== p.id);
    try {
      saveSiteSettings({ ...settings, deliveryPartners: nextPartners });
      onNotice?.(`Removed delivery partner "${p.name}".`);
      if (editingId === p.id) resetForm();
    } catch (err) {
      onError?.(err.message);
    }
  }

  function appendChip(field, value) {
    const current = normalizeList(form[field]);
    if (current.some((x) => x.toLowerCase() === value.toLowerCase())) return;
    setForm((prev) => ({
      ...prev,
      [field]: [...current, value].join(", "),
    }));
  }

  function assignOrder(orderNumber, partnerId) {
    const nextAssignments = { ...assignments };
    if (!partnerId) {
      delete nextAssignments[orderNumber];
    } else {
      nextAssignments[orderNumber] = {
        partnerId,
        assignedAt: new Date().toISOString(),
      };
    }
    try {
      saveSiteSettings({ ...settings, orderAssignments: nextAssignments });
      const pName = partners.find((p) => p.id === partnerId)?.name;
      onNotice?.(
        partnerId
          ? `Assigned ${orderNumber} to ${pName || "Delivery Partner"}.`
          : `Unassigned ${orderNumber}.`,
      );
    } catch (err) {
      onError?.(err.message);
    }
  }

  function handleAutoAssignAll() {
    const nextAssignments = { ...assignments };
    let count = 0;
    unassignedActiveOrders.forEach((o) => {
      const m = findMatchingPartner(partners, o);
      if (m) {
        nextAssignments[o.orderNumber] = {
          partnerId: m.partner.id,
          assignedAt: new Date().toISOString(),
        };
        count++;
      }
    });
    if (count === 0) {
      onError?.("No unassigned orders matched any partner's PIN code or Area.");
      return;
    }
    try {
      saveSiteSettings({ ...settings, orderAssignments: nextAssignments });
      onNotice?.(`Auto-assigned ${count} order(s) by matching PIN code / Area!`);
    } catch (err) {
      onError?.(err.message);
    }
  }

  function handleAssignMatchingForPartner(partner) {
    const matching = unassignedActiveOrders.filter((o) =>
      Boolean(doesPartnerMatchOrder(partner, o)),
    );
    if (matching.length === 0) {
      onError?.(`No unassigned orders match ${partner.name}'s PINs / Areas.`);
      return;
    }
    const nextAssignments = { ...assignments };
    const now = new Date().toISOString();
    matching.forEach((o) => {
      nextAssignments[o.orderNumber] = { partnerId: partner.id, assignedAt: now };
    });
    try {
      saveSiteSettings({ ...settings, orderAssignments: nextAssignments });
      onNotice?.(`Assigned ${matching.length} matching order(s) to ${partner.name}!`);
    } catch (err) {
      onError?.(err.message);
    }
  }

  function copyPartnerLink(partner) {
    const url = `${window.location.origin}/delivery.html?partner=${encodeURIComponent(partner.id)}`;
    const details = partner.loginId && partner.loginPin
      ? `Delivery App: ${url}\nPartner ID: ${partner.loginId}\nPIN: ${partner.loginPin}`
      : url;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(details).then(
        () =>
          onNotice?.(
            partner.loginId && partner.loginPin
              ? `Copied Login ID, PIN & App link for ${partner.name}!`
              : `Copied Delivery App link for ${partner.name}!`,
          ),
        () => brandPrompt("Copy partner login details:", details),
      );
    } else {
      brandPrompt("Copy partner login details:", details);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      {/* Date Filter + Overall Hisab KPIs */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid var(--line)",
          borderRadius: 12,
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
          }}
        >
          <div>
            <h3 style={{ margin: 0, color: "#142D4E", fontSize: 18 }}>
              Delivery Partners &amp; Hisab
            </h3>
            <p className="form-note" style={{ margin: "2px 0 0" }}>
              See Cash, Online, Delivered &amp; Pending collection for every partner.
            </p>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {[
              { id: "all", label: "All Dates" },
              { id: "today", label: "Today" },
              { id: "month", label: "Month" },
              { id: "custom", label: "Day" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={dateFilter === item.id ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm"}
                style={{ padding: "6px 12px", borderRadius: 999 }}
                onClick={() => setDateFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
            {dateFilter === "month" && (
              <input
                type="month"
                className="input"
                style={{ width: "auto", padding: "5px 10px" }}
                value={customMonth}
                onChange={(e) => setCustomMonth(e.target.value)}
              />
            )}
            {dateFilter === "custom" && (
              <input
                type="date"
                className="input"
                style={{ width: "auto", padding: "5px 10px" }}
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
              />
            )}
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 10,
          }}
        >
          <div
            style={{
              background: "#142D4E",
              color: "#FFFFFF",
              borderRadius: 12,
              padding: "14px 16px",
            }}
          >
            <div style={{ fontSize: 12, opacity: 0.85, fontWeight: 600 }}>💵 Total Cash</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
              {formatINR(overallStats.cash)}
            </div>
            <div style={{ fontSize: 11, opacity: 0.8 }}>{overallStats.cashN} order(s)</div>
          </div>

          <div
            style={{
              background: "#800020",
              color: "#FFFFFF",
              borderRadius: 12,
              padding: "14px 16px",
            }}
          >
            <div style={{ fontSize: 12, opacity: 0.85, fontWeight: 600 }}>📱 Total Online</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
              {formatINR(overallStats.online)}
            </div>
            <div style={{ fontSize: 11, opacity: 0.8 }}>{overallStats.onlineN} order(s)</div>
          </div>

          <div
            style={{
              background: "#FFFFFF",
              color: "#142D4E",
              border: "1.5px solid #142D4E",
              borderTop: "4px solid #800020",
              borderRadius: 12,
              padding: "12px 16px",
            }}
          >
            <div style={{ fontSize: 12, color: "#800020", fontWeight: 700 }}>✅ Delivered</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: "#142D4E" }}>
              {overallStats.deliveredN}
            </div>
            <div style={{ fontSize: 11, color: "#142D4E", opacity: 0.75, fontWeight: 600 }}>
              Total: {formatINR(overallStats.totalCollected)}
            </div>
          </div>

          <div
            style={{
              background: "#FFFFFF",
              color: "#142D4E",
              border: "1.5px solid #142D4E",
              borderTop: "4px solid #142D4E",
              borderRadius: 12,
              padding: "12px 16px",
            }}
          >
            <div style={{ fontSize: 12, color: "#142D4E", fontWeight: 700 }}>⏳ Pending</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: "#142D4E" }}>
              {formatINR(overallStats.pending)}
            </div>
            <div style={{ fontSize: 11, color: "#142D4E", opacity: 0.75, fontWeight: 600 }}>
              {overallStats.pendingN} active · {unassignedActiveOrders.length} unassigned
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <a
            href="/delivery.html"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
          >
            Open Delivery App (All) ↗
          </a>
          {autoMatchableCount > 0 && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ borderColor: "#800020", color: "#800020" }}
              onClick={handleAutoAssignAll}
            >
              ⚡ Auto-Assign {autoMatchableCount} Matching Order(s) by PIN / Area
            </button>
          )}
        </div>
      </div>

      {/* Add / Edit Partner Form */}
      <form
        onSubmit={handleSavePartner}
        style={{
          background: "#FFFFFF",
          border: "1px solid var(--line)",
          borderRadius: 12,
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h4 style={{ margin: 0, color: "#142D4E", fontSize: 16 }}>
            {editingId ? "Edit Delivery Partner" : "+ Add New Delivery Partner"}
          </h4>
          {editingId && (
            <button type="button" className="btn btn-outline btn-sm" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>

        <div className="form-grid-2">
          <div>
            <label className="field-label">Partner Name *</label>
            <input
              className="input"
              placeholder="e.g. Rameshbhai"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="field-label">Mobile Number (10 digits)</label>
            <input
              className="input"
              placeholder="e.g. 9876543210"
              value={form.phone}
              maxLength={10}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                }))
              }
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div>
            <label className="field-label">Delivery Login ID (Name / Number / Both)</label>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                className="input"
                placeholder="e.g. bhavin01 or 101 or ramesh12"
                value={form.loginId}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    loginId: e.target.value.replace(/\s+/g, "").toLowerCase(),
                  }))
                }
              />
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ whiteSpace: "nowrap" }}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    loginId: makeLoginId(prev.name, partners.length + 1),
                  }))
                }
              >
                Auto ID
              </button>
            </div>
          </div>
          <div>
            <label className="field-label">Password / PIN (min 4 chars)</label>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                className="input"
                placeholder="e.g. bhavin@123 or 1234"
                value={form.loginPin}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    loginPin: e.target.value,
                  }))
                }
              />
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ whiteSpace: "nowrap" }}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    loginPin: makeRandomPassword(prev.name),
                  }))
                }
              >
                Auto Pass
              </button>
            </div>
          </div>
        </div>

        <div className="form-grid-2">
          <div>
            <label className="field-label">Assigned PIN Codes (comma-separated)</label>
            <input
              className="input"
              placeholder="e.g. 380024, 380049, 382346"
              value={form.pincodesText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, pincodesText: e.target.value }))
              }
            />
            {suggestedPins.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
                <span style={{ fontSize: 11, color: "var(--mute)" }}>Tap to add:</span>
                {suggestedPins.map((pin) => (
                  <button
                    key={pin}
                    type="button"
                    onClick={() => appendChip("pincodesText", pin)}
                    style={{
                      border: "1px solid var(--line)",
                      background: "#f6f8fb",
                      color: "#142D4E",
                      borderRadius: 999,
                      padding: "2px 8px",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    + {pin}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="field-label">Assigned Areas / Landmarks (comma-separated)</label>
            <input
              className="input"
              placeholder="e.g. Nikol, Rakhial, Naroda"
              value={form.areasText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, areasText: e.target.value }))
              }
            />
            {suggestedAreas.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
                <span style={{ fontSize: 11, color: "var(--mute)" }}>Tap to add:</span>
                {suggestedAreas.slice(0, 10).map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => appendChip("areasText", area)}
                    style={{
                      border: "1px solid var(--line)",
                      background: "#f6f8fb",
                      color: "#142D4E",
                      borderRadius: 999,
                      padding: "2px 8px",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    + {area}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
            />
            Active (available for order assignment)
          </label>
          <button type="submit" className="btn btn-primary btn-sm">
            {editingId ? "Save Changes" : "Add Delivery Partner"}
          </button>
        </div>
      </form>

      {/* Partner List with Per-Partner Hisab */}
      {partners.length === 0 ? (
        <div className="empty-state">
          <h3>No delivery partners added yet</h3>
          <p>
            Add your delivery partners above with their PIN codes &amp; areas to assign orders and track each partner&apos;s Cash, Online &amp; Delivered count.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {partners.map((partner) => {
            const pOrders = dateScopedOrders.filter(
              (o) => getAssignedPartnerId(o, settings) === partner.id,
            );
            const st = calcPartnerStats(pOrders, settings);
            const matchUnassigned = unassignedActiveOrders.filter((o) =>
              Boolean(doesPartnerMatchOrder(partner, o)),
            );
            const isExpanded = expandedPartnerId === partner.id;
            const appUrl = `/delivery.html?partner=${encodeURIComponent(partner.id)}`;

            return (
              <article
                key={partner.id}
                style={{
                  background: "#FFFFFF",
                  border: "1px solid var(--line)",
                  borderRadius: 14,
                  padding: 16,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 17, color: "#142D4E" }}>
                        🚚 {partner.name}
                      </strong>
                      {partner.active === false && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: "#f1f5f9",
                            color: "#475569",
                          }}
                        >
                          Inactive
                        </span>
                      )}
                    </div>
                    {partner.phone && (
                      <div style={{ fontSize: 13, color: "var(--mute)", marginTop: 2 }}>
                        📞{" "}
                        <a href={`tel:+91${partner.phone}`} style={{ color: "#142D4E", fontWeight: 600 }}>
                          {partner.phone}
                        </a>
                      </div>
                    )}
                    {(() => {
                      const pw = partner.loginPassword || partner.loginPin || "";
                      const idLabel = partner.loginId || partner.phone || partner.name;
                      return (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            flexWrap: "wrap",
                            marginTop: 6,
                            fontSize: 12,
                          }}
                        >
                          {pw ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                padding: "3px 10px",
                                borderRadius: 8,
                                background: "#f8fafc",
                                border: "1px solid var(--line)",
                                color: "#142D4E",
                                fontWeight: 600,
                              }}
                            >
                              🔐 ID: <strong>{idLabel}</strong> · Pass:{" "}
                              <strong>{shownPins[partner.id] ? pw : "••••••"}</strong>
                              <button
                                type="button"
                                onClick={() =>
                                  setShownPins((prev) => ({
                                    ...prev,
                                    [partner.id]: !prev[partner.id],
                                  }))
                                }
                                style={{
                                  border: "none",
                                  background: "none",
                                  color: "#800020",
                                  fontWeight: 700,
                                  fontSize: 11,
                                  cursor: "pointer",
                                  padding: 0,
                                }}
                              >
                                {shownPins[partner.id] ? "Hide" : "Show"}
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startEdit(partner)}
                              style={{
                                border: "1px solid #800020",
                                padding: "3px 10px",
                                borderRadius: 8,
                                background: "#FFFFFF",
                                color: "#800020",
                                fontWeight: 700,
                                fontSize: 11,
                                cursor: "pointer",
                              }}
                            >
                              Set ID &amp; Password
                            </button>
                          )}
                        </div>
                      );
                    })()}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                      {(partner.pincodes || []).map((pin) => (
                        <span
                          key={pin}
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: "#eef2f7",
                            color: "#142D4E",
                          }}
                        >
                          PIN {pin}
                        </span>
                      ))}
                      {(partner.areas || []).map((area) => (
                        <span
                          key={area}
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: "#fdf2f4",
                            color: "#800020",
                          }}
                        >
                          {area}
                        </span>
                      ))}
                      {(!partner.pincodes || partner.pincodes.length === 0) &&
                        (!partner.areas || partner.areas.length === 0) && (
                          <span style={{ fontSize: 12, color: "var(--mute)" }}>
                            No PIN code / area set yet
                          </span>
                        )}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <a
                      href={appUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                    >
                      Open App ↗
                    </a>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => copyPartnerLink(partner)}
                    >
                      Copy Link
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => startEdit(partner)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ color: "#800020", borderColor: "#800020" }}
                      onClick={() => handleDelete(partner)}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Partner 3-Color KPI Grid */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
                    gap: 8,
                  }}
                >
                  <div style={{ background: "#142D4E", color: "#FFFFFF", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ fontSize: 11, opacity: 0.85, fontWeight: 600 }}>💵 Cash</div>
                    <div style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>{formatINR(st.cash)}</div>
                    <div style={{ fontSize: 10, opacity: 0.8 }}>{st.cashN} order(s)</div>
                  </div>

                  <div style={{ background: "#800020", color: "#FFFFFF", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ fontSize: 11, opacity: 0.85, fontWeight: 600 }}>📱 Online</div>
                    <div style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>{formatINR(st.online)}</div>
                    <div style={{ fontSize: 10, opacity: 0.8 }}>{st.onlineN} order(s)</div>
                  </div>

                  <div style={{ background: "#FFFFFF", color: "#142D4E", border: "1.5px solid #142D4E", borderTop: "3px solid #800020", borderRadius: 10, padding: "9px 12px" }}>
                    <div style={{ fontSize: 11, color: "#800020", fontWeight: 700 }}>✅ Delivered</div>
                    <div style={{ fontSize: 18, fontWeight: 800, marginTop: 2, color: "#142D4E" }}>{st.deliveredN}</div>
                    <div style={{ fontSize: 10, color: "#142D4E", opacity: 0.75, fontWeight: 600 }}>{formatINR(st.totalCollected)}</div>
                  </div>

                  <div style={{ background: "#FFFFFF", color: "#142D4E", border: "1.5px solid #142D4E", borderTop: "3px solid #142D4E", borderRadius: 10, padding: "9px 12px" }}>
                    <div style={{ fontSize: 11, color: "#142D4E", fontWeight: 700 }}>⏳ Pending</div>
                    <div style={{ fontSize: 18, fontWeight: 800, marginTop: 2, color: "#142D4E" }}>{st.pendingN}</div>
                    <div style={{ fontSize: 10, color: "#142D4E", opacity: 0.75, fontWeight: 600 }}>{formatINR(st.pending)}</div>
                  </div>
                </div>

                {/* Actions Row */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      setExpandedPartnerId(isExpanded ? "" : partner.id)
                    }
                  >
                    {isExpanded ? "Hide Orders ▲" : `View Orders (${pOrders.length}) ▼`}
                  </button>
                  {matchUnassigned.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ borderColor: "#800020", color: "#800020" }}
                      onClick={() => handleAssignMatchingForPartner(partner)}
                    >
                      + Assign {matchUnassigned.length} Matching PIN/Area Order(s)
                    </button>
                  )}
                </div>

                {/* Expanded Orders List */}
                {isExpanded && (
                  <div
                    style={{
                      borderTop: "1px solid var(--line)",
                      paddingTop: 12,
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    {pOrders.length === 0 ? (
                      <p className="form-note" style={{ margin: 0 }}>
                        No orders assigned to {partner.name} in this date range.
                      </p>
                    ) : (
                      pOrders.map((o) => {
                        const deliv = isOrderDelivered(o, settings);
                        const mode = getOrderPaymentMode(o, settings);
                        return (
                          <div
                            key={o.orderNumber}
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              padding: "10px 12px",
                              border: "1px solid var(--line)",
                              borderRadius: 10,
                              background: "#f8fafc",
                            }}
                          >
                            <div>
                              <strong style={{ fontSize: 13, color: "#142D4E" }}>
                                {o.customer?.fullName || "Customer"}
                              </strong>
                              <span style={{ fontSize: 12, color: "var(--mute)", marginLeft: 8 }}>
                                {o.orderNumber} · PIN {o.address?.pincode || "-"} · {getOrderAreaLabel(o)}
                              </span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <strong style={{ fontSize: 14, color: "#142D4E" }}>
                                {formatINR(o.pricing?.total)}
                              </strong>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: "2px 9px",
                                  borderRadius: 999,
                                  background: !deliv
                                    ? "#f1f5f9"
                                    : mode === "online"
                                      ? "#800020"
                                      : "#142D4E",
                                  color: !deliv ? "#334155" : "#FFFFFF",
                                }}
                              >
                                {!deliv ? "PENDING" : `${mode.toUpperCase()} ✓`}
                              </span>
                              <button
                                type="button"
                                style={{
                                  border: "none",
                                  background: "none",
                                  color: "#b91c1c",
                                  fontSize: 12,
                                  cursor: "pointer",
                                }}
                                onClick={() => assignOrder(o.orderNumber, "")}
                                title="Unassign order"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Unassigned Active Orders Quick Assignment */}
      {unassignedActiveOrders.length > 0 && (
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid var(--line)",
            borderRadius: 12,
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <h4 style={{ margin: 0, color: "#142D4E", fontSize: 15 }}>
            Unassigned Active Orders ({unassignedActiveOrders.length})
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {unassignedActiveOrders.map((o) => {
              const match = findMatchingPartner(partners, o);
              return (
                <div
                  key={o.orderNumber}
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    border: "1px solid var(--line)",
                    borderRadius: 10,
                    background: "#f8fafc",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13, color: "#142D4E" }}>
                      {o.customer?.fullName || "Customer"}
                    </strong>{" "}
                    <span style={{ fontSize: 12, color: "var(--mute)" }}>
                      ({o.orderNumber}) · {formatINR(o.pricing?.total)}
                    </span>
                    <div style={{ fontSize: 12, color: "var(--mute)", marginTop: 2 }}>
                      PIN <strong>{o.address?.pincode || "-"}</strong> · {getOrderAreaLabel(o)}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    {match && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ padding: "5px 10px", fontSize: 11, borderColor: "#142D4E", color: "#142D4E" }}
                        onClick={() => assignOrder(o.orderNumber, match.partner.id)}
                      >
                        ★ Assign {match.partner.name} ({match.reason})
                      </button>
                    )}
                    <select
                      className="input"
                      style={{ width: "auto", minWidth: 165, padding: "5px 10px", fontSize: 12 }}
                      value=""
                      onChange={(e) => assignOrder(o.orderNumber, e.target.value)}
                    >
                      <option value="">Select partner...</option>
                      {partners.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {doesPartnerMatchOrder(p, o) ? ` (${doesPartnerMatchOrder(p, o)})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
