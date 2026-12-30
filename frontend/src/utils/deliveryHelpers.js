export function normalizeList(strOrArr) {
  if (Array.isArray(strOrArr)) {
    return strOrArr
      .map((s) => String(s || "").trim())
      .filter(Boolean);
  }
  return String(strOrArr || "")
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function normalizePin(pin) {
  return String(pin || "").replace(/\D/g, "").slice(0, 6);
}

export function getOrderAreaText(order) {
  return [
    order?.address?.landmark,
    order?.address?.street,
    order?.address?.city,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function getOrderAreaLabel(order) {
  return (
    [order?.address?.landmark, order?.address?.city]
      .filter(Boolean)
      .join(", ") ||
    order?.address?.city ||
    order?.address?.street ||
    "Other Area"
  );
}

export function doesPartnerMatchOrder(partner, order) {
  if (!partner || !order) return null;
  const orderPin = normalizePin(order?.address?.pincode);
  const partnerPins = (partner.pincodes || []).map(normalizePin).filter(Boolean);
  if (orderPin && partnerPins.includes(orderPin)) {
    return "PIN match";
  }

  const areaText = getOrderAreaText(order);
  const partnerAreas = (partner.areas || [])
    .map((a) => String(a || "").trim().toLowerCase())
    .filter(Boolean);
  if (areaText && partnerAreas.some((a) => areaText.includes(a))) {
    return "Area match";
  }
  return null;
}

export function findMatchingPartner(partners, order) {
  const active = (partners || []).filter((p) => p && p.active !== false);
  // First priority: exact PIN code match
  for (const p of active) {
    if (doesPartnerMatchOrder(p, order) === "PIN match") {
      return { partner: p, reason: "PIN match" };
    }
  }
  // Second priority: area / landmark / city match
  for (const p of active) {
    if (doesPartnerMatchOrder(p, order) === "Area match") {
      return { partner: p, reason: "Area match" };
    }
  }
  return null;
}

export function getAssignedPartnerId(order, settings) {
  const num = order?.orderNumber;
  if (!num) return "";
  return (
    settings?.orderAssignments?.[num]?.partnerId ||
    settings?.deliveryPayments?.[num]?.partnerId ||
    ""
  );
}

export function isOrderDelivered(order, settings) {
  const status = (order?.orderStatus || "").toLowerCase();
  // If Admin explicitly moved the order back to Pending / Ready / Cancelled, it is NOT delivered
  if (["cancelled", "payment_pending", "confirmed", "processing"].includes(status)) {
    return false;
  }
  if (status === "delivered") return true;
  const rec = settings?.deliveryPayments?.[order?.orderNumber];
  if (status === "shipped" && (rec?.method === "cash" || rec?.method === "online")) {
    return true;
  }
  return false;
}

export function getOrderPaymentMode(order, settings) {
  const status = (order?.orderStatus || "").toLowerCase();
  if (["cancelled", "payment_pending", "confirmed", "processing"].includes(status)) {
    if ((order?.payment?.status || "").toLowerCase() === "paid") {
      return order?.payment?.method === "online" ? "online" : "cash";
    }
    return "pending";
  }
  const rec = settings?.deliveryPayments?.[order?.orderNumber];
  if (rec?.method === "cash" || rec?.method === "online") return rec.method;
  if ((order?.payment?.status || "").toLowerCase() === "paid") {
    return order?.payment?.method === "online" ? "online" : "cash";
  }
  if (status === "delivered") {
    return order?.payment?.method === "online" ? "online" : "cash";
  }
  return "pending";
}

export function getOrderActionDate(order, settings) {
  const rec = settings?.deliveryPayments?.[order?.orderNumber];
  return rec?.collectedAt || order?.updatedAt || order?.createdAt || "";
}

export function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function getTodayMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function toDateKey(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function calcPartnerStats(list, settings) {
  let cash = 0;
  let cashN = 0;
  let online = 0;
  let onlineN = 0;
  let pending = 0;
  let pendingN = 0;
  let deliveredN = 0;

  (list || []).forEach((o) => {
    const status = (o?.orderStatus || "").toLowerCase();
    if (status === "cancelled") return;
    const amt = Number(o?.pricing?.total || 0);
    const deliv = isOrderDelivered(o, settings);
    const m = getOrderPaymentMode(o, settings);
    if (deliv) {
      deliveredN++;
      if (m === "online") {
        online += amt;
        onlineN++;
      } else {
        cash += amt;
        cashN++;
      }
    } else {
      pending += amt;
      pendingN++;
    }
  });

  return {
    cash,
    cashN,
    online,
    onlineN,
    pending,
    pendingN,
    deliveredN,
    totalCollected: cash + online,
  };
}
