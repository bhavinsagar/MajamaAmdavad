import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { calculateTotals, useCart } from "../context/CartContext.jsx";
import { formatINR, INDIAN_BANKS } from "../data/siteConfig.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { identifyVisitorProfile, trackFunnelEvent } from "../utils/visitorAnalytics.js";

function maskCard(value) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isBuyNow = searchParams.get("mode") === "buynow";
  const settings = useSiteSettings();
  const cp = settings.checkoutPage || {};

  const { items, buyNowItem, clearCart, clearBuyNow } = useCart();

  const checkoutItems = useMemo(() => {
    if (isBuyNow && buyNowItem) return [buyNowItem];
    return items;
  }, [isBuyNow, buyNowItem, items]);

  const totals = useMemo(() => calculateTotals(checkoutItems), [checkoutItems]);

  const countdownTotalSec = Math.max(
    60,
    Math.round(Number(cp.countdownMinutes || 10) * 60),
  );
  const [secondsLeft, setSecondsLeft] = useState(countdownTotalSec);

  useEffect(() => {
    setSecondsLeft(countdownTotalSec);
  }, [countdownTotalSec]);

  useEffect(() => {
    if (cp.showCountdownTimer === false) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? countdownTotalSec : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cp.showCountdownTimer, countdownTotalSec]);

  const timerMM = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const timerSS = String(secondsLeft % 60).padStart(2, "0");

  const [paymentModeInfo, setPaymentModeInfo] = useState("demo");
  const [customer, setCustomer] = useState({
    fullName: "",
    email: "",
    phone: "",
  });
  const allowedStates = useMemo(() => {
    const raw = Array.isArray(cp.allowedStates) ? cp.allowedStates : [];
    const cleaned = raw.map((s) => String(s || "").trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ["Gujarat"];
  }, [cp.allowedStates]);

  const [address, setAddress] = useState({
    street: "",
    landmark: "",
    city: "",
    state: "Gujarat",
    pincode: "",
  });

  useEffect(() => {
    if (!allowedStates.includes(address.state)) {
      setAddress((prev) => ({ ...prev, state: allowedStates[0] }));
    }
  }, [allowedStates, address.state]);
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(() => {
    if (cp.codEnabled === false && cp.onlineEnabled !== false) return "online";
    return "cod";
  });
  const [onlineChannel, setOnlineChannel] = useState("upi");

  useEffect(() => {
    if (cp.codEnabled === false && cp.onlineEnabled !== false && paymentMethod === "cod") {
      setPaymentMethod("online");
    } else if (cp.onlineEnabled === false && cp.codEnabled !== false && paymentMethod === "online") {
      setPaymentMethod("cod");
    }
  }, [cp.codEnabled, cp.onlineEnabled, paymentMethod]);

  // Online payment demo inputs (card number & CVV are never sent to the server!)
  const [upiId, setUpiId] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [selectedBank, setSelectedBank] = useState(INDIAN_BANKS[0]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .health()
      .then((res) => {
        if (res?.paymentMode) setPaymentModeInfo(res.paymentMode);
      })
      .catch(() => {});
  }, []);

  function updateCustomer(field, value) {
    setCustomer((prev) => ({ ...prev, [field]: value }));
  }

  function updateAddress(field, value) {
    setAddress((prev) => ({ ...prev, [field]: value }));
  }

  function validateOnlineFields() {
    if (paymentMethod !== "online" || paymentModeInfo === "razorpay") return "";

    if (onlineChannel === "upi") {
      if (!upiId.trim() || !upiId.includes("@")) {
        return "Please enter a valid UPI ID (for example: name@upi).";
      }
      return "";
    }

    if (onlineChannel === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      if (cardName.trim().length < 2) {
        return "Please enter the cardholder name.";
      }
      if (digits.length < 12) {
        return "Please enter a valid card number.";
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        return "Please enter card expiry in MM/YY format.";
      }
      if (cardCvv.replace(/\D/g, "").length < 3) {
        return "Please enter a valid 3 or 4 digit CVV.";
      }
      return "";
    }

    if (onlineChannel === "netbanking" && !selectedBank) {
      return "Please select your bank.";
    }
    return "";
  }

  function getSafePaymentDetail() {
    if (onlineChannel === "upi") {
      return `UPI: ${upiId.trim()}`;
    }
    if (onlineChannel === "card") {
      const last4 = cardNumber.replace(/\D/g, "").slice(-4);
      return `Card ending •••• ${last4}`;
    }
    return `Net Banking: ${selectedBank}`;
  }

  function finishOrder(orderNumber) {
    const fullAddr = [address.line1, address.line2].filter(Boolean).join(", ");
    identifyVisitorProfile({
      name: customer.fullName,
      phone: customer.phone,
      email: customer.email,
      address: fullAddr,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      leadSource: "Order Placed",
    });
    if (customer.email?.includes("@")) {
      fetch("/api/orders/notify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: customer.email.trim(),
          name: customer.fullName.trim(),
          orderNumber,
          total: Number(activeTotals?.total || 0),
          items: checkoutItems || [],
        }),
        keepalive: true,
      }).catch(() => {});
    }
    trackFunnelEvent("order_placed", {
      path: "/checkout",
      productSlug: checkoutItems?.[0]?.slug || "",
      productName: checkoutItems?.[0]?.name || "",
      value: Number(activeTotals?.total || 0),
    });
    if (isBuyNow) {
      clearBuyNow();
    } else {
      clearCart();
    }
    navigate(`/order-success/${orderNumber}`, { replace: true });
  }

  const phoneDigits = customer.phone.replace(/\D/g, "");
  const isPhoneValid = phoneDigits.length === 10;
  const pinDigits = address.pincode.replace(/\D/g, "");
  const isPinValid = pinDigits.length === 6;

  // Capture checkout lead details if user fills name + valid phone/email even before submitting
  useEffect(() => {
    if (!customer.fullName?.trim() || (!isPhoneValid && !customer.email?.includes("@"))) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      const fullAddr = [address.line1, address.line2].filter(Boolean).join(", ");
      identifyVisitorProfile({
        name: customer.fullName,
        phone: customer.phone,
        email: customer.email,
        address: fullAddr,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        leadSource: "Checkout Details",
      });
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [
    customer.fullName,
    customer.phone,
    customer.email,
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.pincode,
    isPhoneValid,
  ]);

  function focusMissingField(fieldId, message) {
    setError(message);
    const el = document.getElementById(fieldId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => el.focus(), 220);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!customer.fullName.trim()) {
      focusMissingField("fullName", "Please enter your Full Name.");
      return;
    }

    if (!isPhoneValid) {
      focusMissingField("phone", "Please enter a valid 10-digit mobile number to proceed.");
      return;
    }

    const emailValue = customer.email.trim();
    if (cp.showEmail !== false && cp.emailRequired && !emailValue) {
      focusMissingField("email", "Please enter your email address.");
      return;
    }
    if (emailValue && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
      focusMissingField("email", "Please enter a valid email address or leave it empty.");
      return;
    }

    if (!address.street.trim()) {
      focusMissingField("street", "Please enter your House / Flat No. & Street Address.");
      return;
    }

    if (!address.city.trim()) {
      focusMissingField("city", "Please enter your City.");
      return;
    }

    if (!isPinValid) {
      focusMissingField("pincode", "Please enter a valid 6-digit PIN code to proceed.");
      return;
    }

    const onlineError = validateOnlineFields();
    if (onlineError) {
      setError(onlineError);
      return;
    }

    const safeEmail = emailValue || `customer.${phoneDigits}@example.com`;

    setSubmitting(true);
    try {
      // Auto-heal stale >60-char slugs from older Cart/BuyNow items
      let orderItems = checkoutItems.map((item) => ({
        slug: item.slug,
        quantity: item.quantity,
      }));
      if (orderItems.some((it) => (it.slug || "").length > 55)) {
        try {
          const catalogRes = await api.getProducts();
          const liveList = catalogRes.products || [];
          orderItems = checkoutItems.map((item) => {
            if ((item.slug || "").length <= 55) {
              return { slug: item.slug, quantity: item.quantity };
            }
            const byExact = liveList.find((p) => p.slug === item.slug);
            const byPrefix = liveList.find(
              (p) => item.slug.startsWith(p.slug) || p.slug.startsWith(item.slug.slice(0, 40)),
            );
            const byName = liveList.find(
              (p) => (p.name || "").toLowerCase() === (item.name || "").toLowerCase(),
            );
            const match = byExact || byPrefix || byName;
            return { slug: match ? match.slug : item.slug, quantity: item.quantity };
          });
        } catch {
          // Proceed with original items if lookup fails
        }
      }

      // 1. Create order in MongoDB (server calculates final prices & shipping)
      const orderRes = await api.createOrder({
        items: orderItems,
        customer: {
          fullName: customer.fullName.trim(),
          email: safeEmail,
          phone: phoneDigits,
        },
        address: {
          street: address.street.trim(),
          landmark: address.landmark.trim(),
          city: address.city.trim(),
          state: address.state,
          pincode: pinDigits,
        },
        paymentMethod,
        onlineChannel: paymentMethod === "online" ? onlineChannel : null,
        orderSource: isBuyNow ? "buynow" : "cart",
        notes: notes.trim(),
      });

      const orderNumber = orderRes.order.orderNumber;

      // 2. If Cash on Delivery, order is immediately confirmed
      if (paymentMethod === "cod") {
        finishOrder(orderNumber);
        return;
      }

      // 3. Online Payment: initialize payment session
      const paymentSession = await api.createPaymentOrder(orderNumber);

      if (paymentSession.mode === "razorpay" && window.Razorpay) {
        const razorpay = new window.Razorpay({
          key: paymentSession.keyId,
          amount: paymentSession.amountPaise,
          currency: paymentSession.currency,
          name: "Majama Amdavad",
          description: `Order ${orderNumber}`,
          order_id: paymentSession.gatewayOrderId,
          prefill: {
            name: customer.fullName,
            email: customer.email,
            contact: phoneDigits,
          },
          handler: async (response) => {
            try {
              await api.verifyPayment({
                orderNumber,
                paymentChannel: onlineChannel,
                paymentDetail: "Razorpay Verified Payment",
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
              finishOrder(orderNumber);
            } catch (err) {
              setError(err.message);
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              setError(`Payment was cancelled for order ${orderNumber}. You can retry below.`);
              setSubmitting(false);
            },
          },
        });
        razorpay.open();
        return;
      }

      // 4. Built-in Demo / Test online payment verification (stores only safe label, never card/CVV)
      await api.verifyPayment({
        orderNumber,
        paymentChannel: onlineChannel,
        paymentDetail: getSafePaymentDetail(),
      });
      finishOrder(orderNumber);
    } catch (err) {
      const msg = err.message || "";
      if (msg.toLowerCase().includes("at most 60 characters")) {
        setError(
          "A product in your cart has an ID longer than 60 characters. Please open Admin Panel → Products and click 'Fix Now' on that product.",
        );
      } else {
        setError(msg);
      }
      setSubmitting(false);
    }
  }

  if (checkoutItems.length === 0) {
    return (
      <section className="page-hero" style={{ borderBottom: "none", paddingBottom: 100 }}>
        <div className="container">
          <div className="empty-state">
            <h2>No items to checkout</h2>
            <p>Add a product to your cart or click Buy Now on any product page.</p>
            <Link to="/products" className="btn btn-primary">
              Browse Products →
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">{isBuyNow ? "Express Buy Now" : (cp.eyebrow || "Secure Checkout")}</p>
          <h1 className="page-title">{cp.title || "Checkout"}</h1>
          <p className="page-subtitle">
            {cp.subtitle ||
              "Complete your delivery details and choose Cash on Delivery or Online Payment."}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {cp.showTopTrustBox !== false && (
            <div
              style={{
                marginBottom: 22,
                padding: "16px 20px",
                background: "#FFFFFF",
                border: "1px solid var(--line)",
                borderRadius: 14,
                textAlign: "center",
                boxShadow: "0 4px 16px rgba(20, 45, 78, 0.05)",
              }}
            >
              {(cp.topBannerText ??
                "એક વખત Order કરો સાહેબ ,અમારી સર્વિસ ના ચાહક બની જશો. 💯") && (
                <div
                  style={{
                    display: "inline-block",
                    background: "#142D4E",
                    color: "#FFFFFF",
                    padding: "8px 18px",
                    borderRadius: 8,
                    fontSize: "clamp(0.95rem, 2.2vw, 1.15rem)",
                    fontWeight: 700,
                    lineHeight: 1.45,
                  }}
                >
                  {cp.topBannerText ??
                    "એક વખત Order કરો સાહેબ ,અમારી સર્વિસ ના ચાહક બની જશો. 💯"}
                </div>
              )}
              {(cp.topBannerSubtext ??
                "5000 થી પણ વધુ અમદાવાદીઓનો Trust 🙏") && (
                <p
                  style={{
                    margin: "12px 0 0",
                    fontSize: 15,
                    fontWeight: 600,
                    color: "#142D4E",
                  }}
                >
                  {cp.topBannerSubtext ?? "5000 થી પણ વધુ અમદાવાદીઓનો Trust 🙏"}
                </p>
              )}
            </div>
          )}

          <form noValidate onSubmit={handleSubmit} className="shop-layout">
            <div>
              {/* Unified Single Card: Contact + Shipping + Payment */}
              <div className="panel" style={{ borderRadius: 14 }}>
                <h2 className="panel-title">{cp.contactHeading || "1. Contact Details"}</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div className="field">
                    <label htmlFor="fullName">{cp.fullNameLabel || "Full Name"}</label>
                    <input
                      id="fullName"
                      className="input"
                      required
                      placeholder={cp.fullNamePlaceholder || "Enter your full name"}
                      value={customer.fullName}
                      onChange={(e) => updateCustomer("fullName", e.target.value)}
                    />
                  </div>
                  <div className={cp.showEmail !== false ? "form-grid-2" : undefined}>
                    {cp.showEmail !== false && (
                      <div className="field">
                        <label htmlFor="email">
                          {cp.emailLabel || (cp.emailRequired ? "Email Address *" : "Email Address (Optional)")}
                        </label>
                        <input
                          id="email"
                          type="email"
                          className="input"
                          required={Boolean(cp.emailRequired)}
                          placeholder={cp.emailPlaceholder || "you@example.com (optional)"}
                          value={customer.email}
                          onChange={(e) => updateCustomer("email", e.target.value)}
                        />
                      </div>
                    )}
                    <div className="field">
                      <label htmlFor="phone">{cp.phoneLabel || "Mobile Number (10 digits) *"}</label>
                      <input
                        id="phone"
                        type="tel"
                        inputMode="numeric"
                        minLength={10}
                        maxLength={10}
                        pattern="[0-9]{10}"
                        className="input"
                        required
                        placeholder={cp.phonePlaceholder || "9876543210"}
                        value={customer.phone}
                        onChange={(e) =>
                          updateCustomer("phone", e.target.value.replace(/\D/g, "").slice(0, 10))
                        }
                      />
                      {customer.phone.length > 0 && !isPhoneValid && (
                        <p className="form-note" style={{ color: "var(--danger)", marginTop: 4 }}>
                          Enter exactly 10 digits ({phoneDigits.length}/10)
                        </p>
                      )}
                      {isPhoneValid && (
                        <p className="form-note" style={{ color: "var(--success)", marginTop: 4 }}>
                          ✓ Valid 10-digit mobile number
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <hr style={{ border: "none", borderTop: "1px solid #e5ebf3", margin: "22px 0" }} />

                <h2 className="panel-title">{cp.addressHeading || "2. Shipping Address"}</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div className="field">
                    <label htmlFor="street">{cp.streetLabel || "House / Flat No., Building, Street"}</label>
                    <input
                      id="street"
                      className="input"
                      required
                      placeholder={cp.streetPlaceholder || "12, Green Park Residency, CG Road"}
                      value={address.street}
                      onChange={(e) => updateAddress("street", e.target.value)}
                    />
                  </div>
                  {cp.showLandmark !== false && (
                    <div className="field">
                      <label htmlFor="landmark">{cp.landmarkLabel || "Landmark / Area (Optional)"}</label>
                      <input
                        id="landmark"
                        className="input"
                        placeholder={cp.landmarkPlaceholder || "Near Navrangpura Circle"}
                        value={address.landmark}
                        onChange={(e) => updateAddress("landmark", e.target.value)}
                      />
                    </div>
                  )}
                  <div className="form-grid-3">
                    <div className="field">
                      <label htmlFor="city">{cp.cityLabel || "City"}</label>
                      <input
                        id="city"
                        className="input"
                        required
                        placeholder={cp.cityPlaceholder || "Ahmedabad"}
                        value={address.city}
                        onChange={(e) => updateAddress("city", e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="state">{cp.stateLabel || "State"}</label>
                      <select
                        id="state"
                        className="select"
                        required
                        value={address.state}
                        onChange={(e) => updateAddress("state", e.target.value)}
                      >
                        {allowedStates.map((stateName) => (
                          <option key={stateName} value={stateName}>
                            {stateName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="pincode">{cp.pincodeLabel || "PIN Code (6 digits) *"}</label>
                      <input
                        id="pincode"
                        inputMode="numeric"
                        minLength={6}
                        maxLength={6}
                        pattern="[0-9]{6}"
                        className="input"
                        required
                        placeholder={cp.pincodePlaceholder || "380009"}
                        value={address.pincode}
                        onChange={(e) =>
                          updateAddress("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                      />
                      {address.pincode.length > 0 && !isPinValid && (
                        <p className="form-note" style={{ color: "var(--danger)", marginTop: 4 }}>
                          Enter 6 digits ({pinDigits.length}/6)
                        </p>
                      )}
                      {isPinValid && (
                        <p className="form-note" style={{ color: "var(--success)", marginTop: 4 }}>
                          ✓ Valid 6-digit PIN
                        </p>
                      )}
                    </div>
                  </div>
                  {cp.showNotes !== false && (
                    <div className="field">
                      <label htmlFor="notes">{cp.notesLabel || "Order / Delivery Notes (Optional)"}</label>
                      <textarea
                        id="notes"
                        className="textarea"
                        style={{ minHeight: 74 }}
                        placeholder={cp.notesPlaceholder || "Call before delivery, leave with security, etc."}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <hr style={{ border: "none", borderTop: "1px solid #e5ebf3", margin: "22px 0" }} />

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                    marginBottom: 18,
                  }}
                >
                  <h2 className="panel-title" style={{ marginBottom: 0 }}>
                    {cp.paymentHeading || "3. Payment Method"}
                  </h2>
                  {cp.onlineEnabled !== false && paymentModeInfo === "demo" && cp.showDemoBadge !== false && (
                    <span className="demo-badge">Online Payment: Test / Demo Mode</span>
                  )}
                </div>

                {/* Cash on Delivery */}
                {cp.codEnabled !== false && (
                  <label className={`payment-option${paymentMethod === "cod" ? " selected" : ""}`}>
                    <div className="payment-option-head">
                      <span className="payment-option-title">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === "cod"}
                          onChange={() => setPaymentMethod("cod")}
                        />
                        {cp.codTitle || "Cash on Delivery (COD)"}
                      </span>
                      <strong>{cp.codFeeText || "₹0 Fee"}</strong>
                    </div>
                    <p className="payment-option-desc">
                      {cp.codDesc || "Pay in cash or UPI when your order is delivered to your doorstep."}
                    </p>
                  </label>
                )}

                {/* Online Payment */}
                {cp.onlineEnabled !== false && (
                  <div className={`payment-option${paymentMethod === "online" ? " selected" : ""}`}>
                    <label className="payment-option-head" style={{ cursor: "pointer" }}>
                      <span className="payment-option-title">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === "online"}
                          onChange={() => setPaymentMethod("online")}
                        />
                        {cp.onlineTitle || "Online Payment (UPI / Card / Net Banking)"}
                      </span>
                      <strong>{cp.onlineBadgeText || "Instant Confirmation"}</strong>
                    </label>
                    <p className="payment-option-desc">
                      {cp.onlineDesc || "Fast and secure prepaid checkout."}
                    </p>

                  {paymentMethod === "online" && paymentModeInfo !== "razorpay" && (
                    <div className="payment-channels">
                      <div className="channel-tabs">
                        <button
                          type="button"
                          className={`channel-tab${onlineChannel === "upi" ? " active" : ""}`}
                          onClick={() => setOnlineChannel("upi")}
                        >
                          UPI
                        </button>
                        <button
                          type="button"
                          className={`channel-tab${onlineChannel === "card" ? " active" : ""}`}
                          onClick={() => setOnlineChannel("card")}
                        >
                          Credit / Debit Card
                        </button>
                        <button
                          type="button"
                          className={`channel-tab${onlineChannel === "netbanking" ? " active" : ""}`}
                          onClick={() => setOnlineChannel("netbanking")}
                        >
                          Net Banking
                        </button>
                      </div>

                      {onlineChannel === "upi" && (
                        <div className="field">
                          <label htmlFor="upiId">UPI ID</label>
                          <input
                            id="upiId"
                            className="input"
                            placeholder="yourname@okaxis"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                          />
                          <p className="form-note">
                            Demo mode: no real money will be charged.
                          </p>
                        </div>
                      )}

                      {onlineChannel === "card" && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                          <div className="field">
                            <label htmlFor="cardName">Name on Card</label>
                            <input
                              id="cardName"
                              className="input"
                              placeholder="Full name on card"
                              value={cardName}
                              onChange={(e) => setCardName(e.target.value)}
                            />
                          </div>
                          <div className="field">
                            <label htmlFor="cardNumber">Card Number</label>
                            <input
                              id="cardNumber"
                              inputMode="numeric"
                              className="input"
                              placeholder="4111 1111 1111 1111"
                              value={cardNumber}
                              onChange={(e) => setCardNumber(maskCard(e.target.value))}
                            />
                          </div>
                          <div className="form-grid-2">
                            <div className="field">
                              <label htmlFor="cardExpiry">Expiry (MM/YY)</label>
                              <input
                                id="cardExpiry"
                                inputMode="numeric"
                                className="input"
                                placeholder="08/28"
                                value={cardExpiry}
                                onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                              />
                            </div>
                            <div className="field">
                              <label htmlFor="cardCvv">CVV</label>
                              <input
                                id="cardCvv"
                                type="password"
                                inputMode="numeric"
                                maxLength={4}
                                className="input"
                                placeholder="123"
                                value={cardCvv}
                                onChange={(e) =>
                                  setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                                }
                              />
                            </div>
                          </div>
                          <p className="form-note">
                            Demo mode: card number and CVV are never stored on the server.
                          </p>
                        </div>
                      )}

                      {onlineChannel === "netbanking" && (
                        <div className="field">
                          <label htmlFor="bank">Select Bank</label>
                          <select
                            id="bank"
                            className="select"
                            value={selectedBank}
                            onChange={(e) => setSelectedBank(e.target.value)}
                          >
                            {INDIAN_BANKS.map((bank) => (
                              <option key={bank} value={bank}>
                                {bank}
                              </option>
                            ))}
                          </select>
                          <p className="form-note">
                            Demo mode: simulates bank authorization and confirms order immediately.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                  </div>
                )}

                {error && (
                  <div className="form-error" style={{ marginTop: 18 }}>
                    {error}
                  </div>
                )}
              </div>
            </div>

            {/* Order Summary Sidebar */}
            <aside className="summary-box">
              <h2 className="panel-title" style={{ marginBottom: 4 }}>
                {cp.summaryHeading || "Order Summary"}
              </h2>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {checkoutItems.map((item) => (
                  <div key={item.slug} className="checkout-item-mini">
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.style.visibility = "hidden";
                      }}
                    />
                    <div>
                      <p className="name">{item.name}</p>
                      <p className="qty">
                        Qty: {item.quantity} × {formatINR(item.price)}
                      </p>
                    </div>
                    <strong>{formatINR(item.price * item.quantity)}</strong>
                  </div>
                ))}
              </div>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatINR(totals.subtotal)}</span>
              </div>
              {totals.savings > 0 && (
                <div className="summary-row savings">
                  <span>Savings</span>
                  <span>−{formatINR(totals.savings)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Delivery</span>
                <span>{totals.shippingFee === 0 ? "FREE" : formatINR(totals.shippingFee)}</span>
              </div>
              <div className="summary-row">
                <span>Payment Mode</span>
                <span>{paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment"}</span>
              </div>
              {cp.estimatedDeliveryText !== "" && (
                <div className="summary-row">
                  <span>Estimated Delivery</span>
                  <span>{cp.estimatedDeliveryText || "3–5 business days"}</span>
                </div>
              )}
              <div className="summary-row total">
                <span>Total Payable</span>
                <span>{formatINR(totals.total)}</span>
              </div>

              {cp.showCountdownTimer !== false && (
                <div
                  style={{
                    border: "1.5px solid rgba(128, 0, 32, 0.35)",
                    background: "#fdf2f4",
                    borderRadius: 12,
                    padding: "12px 14px",
                    textAlign: "center",
                    marginTop: 4,
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontSize: 15,
                      fontWeight: 700,
                      color: "#800020",
                    }}
                  >
                    {cp.countdownTitle || "Hurry! sale ends in"}
                  </p>
                  <p
                    style={{
                      margin: "4px 0 0",
                      fontSize: 24,
                      fontWeight: 800,
                      color: "#800020",
                      letterSpacing: "0.08em",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {timerMM}:{timerSS}
                  </p>
                </div>
              )}

              {(cp.buttonTrustText ??
                "5000 થી પણ વધુ અમદાવાદીઓનો Trust 🙏") && (
                <p
                  style={{
                    margin: "2px 0 2px",
                    textAlign: "center",
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: "#142D4E",
                  }}
                >
                  {cp.buttonTrustText ?? "5000 થી પણ વધુ અમદાવાદીઓનો Trust 🙏"}
                </p>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={submitting}
                style={{
                  background: "#800020",
                  borderColor: "#800020",
                  color: "#FFFFFF",
                  opacity: submitting ? 0.7 : 1,
                }}
              >
                {submitting
                  ? "Placing Order..."
                  : paymentMethod === "cod"
                    ? `${cp.codButtonPrefix || "Place COD Order"} (${formatINR(totals.total)})`
                    : `${cp.onlineButtonPrefix || "Pay"} ${formatINR(totals.total)} Now →`}
              </button>

              {!isBuyNow && (
                <Link to="/cart" className="btn btn-outline btn-block">
                  ← Back to Cart
                </Link>
              )}
            </aside>
          </form>
        </div>
      </section>
    </>
  );
}

