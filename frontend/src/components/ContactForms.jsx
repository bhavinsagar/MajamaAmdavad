import { useState } from "react";
import { api } from "../api.js";
import { useSiteSettings } from "../hooks/useSiteSettings.js";
import { identifyVisitorProfile } from "../utils/visitorAnalytics.js";

const BULK_PRODUCTS = [
  "Hyaluronic Acid Face Wash",
  "Daily Sunscreen",
  "Apricot Scrub",
  "Ultra Soft Moisturising Cream",
];

export default function ContactForms() {
  const [activeTab, setActiveTab] = useState("general");

  return (
    <div>
      <div className="tab-switch" role="tablist" aria-label="Inquiry type">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "general"}
          className={activeTab === "general" ? "active" : ""}
          onClick={() => setActiveTab("general")}
        >
          Get in Touch
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "bulk"}
          className={activeTab === "bulk" ? "active" : ""}
          onClick={() => setActiveTab("bulk")}
        >
          Bulk Order Inquiry
        </button>
      </div>

      <div className="tab-body">
        {activeTab === "general" ? <GeneralForm /> : <BulkForm />}
      </div>
    </div>
  );
}

function GeneralForm() {
  const settings = useSiteSettings();
  const cp = settings.contactPage || {};
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      await api.sendContact(form);
      identifyVisitorProfile({
        name: form.name,
        email: form.email,
        phone: form.phone,
        leadSource: "Contact Form",
      });
      setDone(true);
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="empty-state">
        <h3>Inquiry Sent</h3>
        <p>Thanks for reaching out — we saved your message and will reply soon.</p>
        <button type="button" className="btn btn-outline" onClick={() => setDone(false)}>
          Send Another Message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <p className="eyebrow">{cp.formEyebrow || "General Inquiry"}</p>
        <h2 className="panel-title" style={{ marginTop: 6, marginBottom: 4 }}>
          {cp.formTitle || "How can we help?"}
        </h2>
        <p className="form-note">
          {cp.formSubtitle || "Questions about products, orders, or bulk inquiries."}
        </p>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="c-name">Name</label>
          <input
            id="c-name"
            className="input"
            required
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="c-email">Email</label>
          <input
            id="c-email"
            type="email"
            className="input"
            required
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
          />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="c-phone">Phone</label>
          <input
            id="c-phone"
            type="tel"
            className="input"
            required
            value={form.phone}
            onChange={(e) => update("phone", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="c-subject">Subject</label>
          <input
            id="c-subject"
            className="input"
            required
            value={form.subject}
            onChange={(e) => update("subject", e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="c-message">Message</label>
        <textarea
          id="c-message"
          className="textarea"
          required
          value={form.message}
          onChange={(e) => update("message", e.target.value)}
        />
      </div>

      {error && <div className="form-error">{error}</div>}

      <button type="submit" className="btn btn-primary" disabled={sending}>
        {sending ? "Sending..." : "Send Inquiry →"}
      </button>
    </form>
  );
}

function BulkForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    business: "",
    city: "",
    message: "",
  });
  const [items, setItems] = useState([
    { id: 1, product: BULK_PRODUCTS[0], quantity: "50" },
  ]);
  const [nextId, setNextId] = useState(2);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const used = new Set(items.map((item) => item.product));

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateItem(id, patch) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function addItem() {
    const nextProduct = BULK_PRODUCTS.find((name) => !used.has(name));
    if (!nextProduct) return;
    setItems((prev) => [...prev, { id: nextId, product: nextProduct, quantity: "50" }]);
    setNextId((id) => id + 1);
  }

  function removeItem(id) {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      await api.sendBulkInquiry({
        ...form,
        items: items.map((item) => ({
          product: item.product,
          quantity: Number(item.quantity) || 1,
        })),
      });
      identifyVisitorProfile({
        name: form.name,
        email: form.email,
        phone: form.phone,
        city: form.city,
        address: form.business ? `Business: ${form.business}` : "",
        leadSource: "Bulk Inquiry",
      });
      setDone(true);
      setForm({ name: "", email: "", phone: "", business: "", city: "", message: "" });
      setItems([{ id: 1, product: BULK_PRODUCTS[0], quantity: "50" }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="empty-state">
        <h3>Bulk Inquiry Received</h3>
        <p>Our team has received your requirements and will share wholesale pricing soon.</p>
        <button type="button" className="btn btn-outline" onClick={() => setDone(false)}>
          Submit Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <p className="eyebrow">Wholesale &amp; Bulk</p>
        <h2 className="panel-title" style={{ marginTop: 6, marginBottom: 4 }}>
          Bulk Order Inquiry
        </h2>
        <p className="form-note">For retailers, salons, and wholesale buyers.</p>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="b-name">Name</label>
          <input
            id="b-name"
            className="input"
            required
            value={form.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="b-email">Email</label>
          <input
            id="b-email"
            type="email"
            className="input"
            required
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
          />
        </div>
      </div>

      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="b-phone">Phone</label>
          <input
            id="b-phone"
            type="tel"
            className="input"
            required
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="b-business">Business / Store</label>
          <input
            id="b-business"
            className="input"
            required
            value={form.business}
            onChange={(e) => updateField("business", e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <span className="eyebrow" style={{ fontSize: 11 }}>Products &amp; Quantities</span>
        {items.map((item) => (
          <div key={item.id} className="bulk-line">
            <div className="field">
              <label htmlFor={`bp-${item.id}`}>Product</label>
              <select
                id={`bp-${item.id}`}
                className="select"
                value={item.product}
                onChange={(e) => updateItem(item.id, { product: e.target.value })}
              >
                {BULK_PRODUCTS.filter((name) => name === item.product || !used.has(name)).map(
                  (name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`bq-${item.id}`}>Qty</label>
              <input
                id={`bq-${item.id}`}
                type="number"
                min="1"
                className="input"
                required
                value={item.quantity}
                onChange={(e) => updateItem(item.id, { quantity: e.target.value })}
              />
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ height: 42 }}
              disabled={items.length === 1}
              onClick={() => removeItem(item.id)}
            >
              Remove
            </button>
          </div>
        ))}
        {items.length < BULK_PRODUCTS.length && (
          <button
            type="button"
            className="remove-link"
            style={{ width: "fit-content", color: "var(--ink)", textDecoration: "none" }}
            onClick={addItem}
          >
            + Add another product
          </button>
        )}
      </div>

      <div className="field">
        <label htmlFor="b-city">City</label>
        <input
          id="b-city"
          className="input"
          required
          value={form.city}
          onChange={(e) => updateField("city", e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="b-message">Message</label>
        <textarea
          id="b-message"
          className="textarea"
          required
          placeholder="Delivery timeline or notes..."
          value={form.message}
          onChange={(e) => updateField("message", e.target.value)}
        />
      </div>

      {error && <div className="form-error">{error}</div>}

      <button type="submit" className="btn btn-primary" disabled={sending}>
        {sending ? "Submitting..." : "Submit Bulk Inquiry →"}
      </button>
    </form>
  );
}

