"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { site } from "@/data/products";
import { trackGenerateLead, trackWhatsAppClick } from "@/lib/analytics";

type FormType = "general" | "bulk";

export function ContactForms() {
  const [active, setActive] = useState<FormType>("general");

  return (
    <div>
      <div
        className="grid grid-cols-2 border border-line bg-surface"
        role="tablist"
        aria-label="Inquiry type"
      >
        <button
          type="button"
          role="tab"
          aria-selected={active === "general"}
          onClick={() => setActive("general")}
          className={`px-4 py-4 text-sm font-medium transition sm:px-6 ${
            active === "general"
              ? "bg-ink text-white"
              : "bg-transparent text-mute hover:text-ink"
          }`}
        >
          Get in Touch
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={active === "bulk"}
          onClick={() => setActive("bulk")}
          className={`px-4 py-4 text-sm font-medium transition sm:px-6 ${
            active === "bulk"
              ? "bg-ink text-white"
              : "bg-transparent text-mute hover:text-ink"
          }`}
        >
          Bulk Order Inquiry
        </button>
      </div>

      <div className="border border-t-0 border-line bg-white p-6 sm:p-8">
        {active === "general" ? (
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-mute">
              General inquiry
            </p>
            <h2 className="mt-2 font-display text-2xl text-ink sm:text-3xl">
              How can we help?
            </h2>
            <p className="mt-2 text-sm text-mute">
              Questions about products, orders, or skincare advice send us a
              message.
            </p>
            <div className="mt-8">
              <GeneralInquiryForm />
            </div>
          </div>
        ) : (
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-mute">
              Wholesale & bulk
            </p>
            <h2 className="mt-2 font-display text-2xl text-ink sm:text-3xl">
              Bulk Order Inquiry
            </h2>
            <p className="mt-2 text-sm text-mute">
              For retailers, salons, and bulk buyers. Add one or more products
              with quantity in the same inquiry, and we&apos;ll reply with pricing.
            </p>
            <div className="mt-8">
              <BulkOrderForm />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function GeneralInquiryForm() {
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;

    setError("");
    setSending(true);

    const data = new FormData(e.currentTarget);
    const payload = {
      name: String(data.get("name") || "").trim(),
      email: String(data.get("email") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      subject: String(data.get("subject") || "").trim(),
      message: String(data.get("message") || "").trim(),
    };

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => null)) as
        | { success?: boolean; message?: string }
        | null;

      if (!response.ok || !body?.success) {
        setError(body?.message || "Unable to send your message. Please try again.");
        return;
      }

      trackGenerateLead("contact_form");
      setDone(true);
    } catch {
      setError("Unable to send your message. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <SuccessMessage
        title="Inquiry sent"
        detail="Thanks for reaching out — we'll get back to you soon."
        onReset={() => setDone(false)}
      />
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" name="name" required />
        <Field label="Email" name="email" type="email" required />
      </div>
      <Field label="Phone" name="phone" type="tel" required />
      <Field label="Subject" name="subject" required />
      <TextArea label="Message" name="message" required rows={5} />
      {error && <p className="text-sm text-ink">{error}</p>}
      <button
        type="submit"
        disabled={sending}
        className="bg-ink px-8 py-3.5 text-sm font-medium text-white transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-60"
      >
        {sending ? "Sending…" : "Send Inquiry →"}
      </button>
    </form>
  );
}

const BULK_PRODUCTS = [
  "Hyaluronic Acid Face Wash",
  "Daily Sunscreen",
  "Apricot Scrub",
  "Ultra Soft Moisturising Cream",
] as const;

type BulkLine = {
  id: number;
  product: string;
  quantity: string;
};

function BulkOrderForm() {
  const [done, setDone] = useState(false);
  const [nextId, setNextId] = useState(2);
  const [items, setItems] = useState<BulkLine[]>([
    { id: 1, product: BULK_PRODUCTS[0], quantity: "" },
  ]);
  const [itemError, setItemError] = useState("");

  const usedProducts = new Set(items.map((item) => item.product));
  const canAdd = items.length < BULK_PRODUCTS.length;

  function updateItem(id: number, patch: Partial<BulkLine>) {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
    setItemError("");
  }

  function addItem() {
    const nextProduct = BULK_PRODUCTS.find((name) => !usedProducts.has(name));
    if (!nextProduct) return;
    setItems((current) => [
      ...current,
      { id: nextId, product: nextProduct, quantity: "" },
    ]);
    setNextId((id) => id + 1);
    setItemError("");
  }

  function removeItem(id: number) {
    setItems((current) =>
      current.length === 1 ? current : current.filter((item) => item.id !== id),
    );
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const incomplete = items.some(
      (item) => !item.product || !item.quantity.trim() || Number(item.quantity) < 1,
    );
    if (incomplete) {
      setItemError("Add a quantity of at least 1 for every product.");
      return;
    }

    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") || "");
    const email = String(data.get("email") || "");
    const phone = String(data.get("phone") || "");
    const business = String(data.get("business") || "");
    const city = String(data.get("city") || "");
    const message = String(data.get("message") || "");

    const lines = items
      .map((item, index) => `${index + 1}. ${item.product} — ${item.quantity} units`)
      .join("\n");

    const text = [
      "Hi Rebikon — Bulk Order Inquiry",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone}`,
      `Business: ${business}`,
      `City: ${city}`,
      "",
      "Products:",
      lines,
      "",
      `Message:\n${message}`,
    ]
      .filter((line) => line !== null)
      .join("\n");

    // Opens WhatsApp with a prefilled inquiry — not a verified lead submission.
    trackWhatsAppClick("bulk_order_form");
    openWhatsApp(text);
    setDone(true);
  }

  if (done) {
    return (
      <SuccessMessage
        title="Bulk inquiry sent"
        detail="Thanks — our team will review your requirements and reply with pricing."
        onReset={() => {
          setDone(false);
          setItems([{ id: 1, product: BULK_PRODUCTS[0], quantity: "" }]);
          setNextId(2);
        }}
      />
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" name="name" required />
        <Field label="Email" name="email" type="email" required />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone" name="phone" type="tel" required />
        <Field label="Business / Store" name="business" required />
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-xs uppercase tracking-[0.16em] text-mute">
          Products & quantity
        </legend>
        {items.map((item, index) => (
          <div key={item.id} className="grid gap-3 sm:grid-cols-[1fr_8.5rem_auto] sm:items-end">
            <div>
              <label
                id={`bulk-product-label-${item.id}`}
                className="mb-2 block text-xs uppercase tracking-[0.16em] text-mute"
              >
                Product {index + 1}
              </label>
              <ProductDropdown
                labelledBy={`bulk-product-label-${item.id}`}
                value={item.product}
                options={BULK_PRODUCTS.filter(
                  (name) => name === item.product || !usedProducts.has(name),
                )}
                onChange={(product) => updateItem(item.id, { product })}
              />
            </div>
            <div>
              <label
                htmlFor={`bulk-qty-${item.id}`}
                className="mb-2 block text-xs uppercase tracking-[0.16em] text-mute"
              >
                Quantity
              </label>
              <input
                id={`bulk-qty-${item.id}`}
                type="number"
                min={1}
                inputMode="numeric"
                required
                value={item.quantity}
                placeholder="e.g. 50"
                onChange={(event) =>
                  updateItem(item.id, { quantity: event.target.value })
                }
                className="w-full border border-line bg-white px-4 py-3 text-sm outline-none transition focus:border-ink"
              />
            </div>
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              disabled={items.length === 1}
              className="border border-line px-4 py-3 text-sm text-ink transition hover:border-ink disabled:cursor-not-allowed disabled:text-mute"
            >
              Remove
            </button>
          </div>
        ))}
        {itemError && <p className="text-sm text-ink">{itemError}</p>}
        <button
          type="button"
          onClick={addItem}
          disabled={!canAdd}
          className="text-sm font-medium text-ink underline-offset-4 transition hover:underline disabled:cursor-not-allowed disabled:text-mute disabled:no-underline"
        >
          + Add another product
        </button>
      </fieldset>

      <Field label="City" name="city" required />
      <TextArea
        label="Message"
        name="message"
        required
        rows={4}
        placeholder="Delivery preference, timeline, or other notes…"
      />
      <button
        type="submit"
        className="bg-ink px-8 py-3.5 text-sm font-medium text-white transition hover:bg-ink-soft"
      >
        Submit Bulk Inquiry →
      </button>
    </form>
  );
}

function ProductDropdown({
  labelledBy,
  value,
  options,
  onChange,
}: {
  labelledBy: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-labelledby={labelledBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex w-full items-center justify-between gap-3 border bg-white px-4 py-3 text-left text-sm text-ink outline-none transition ${
          open ? "border-ink" : "border-line hover:border-ink/50"
        }`}
      >
        <span className="truncate">{value}</span>
        <svg
          viewBox="0 0 20 20"
          aria-hidden
          className={`h-4 w-4 shrink-0 transition ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul
          role="listbox"
          aria-labelledby={labelledBy}
          className="absolute z-30 mt-1 w-full border border-ink bg-white py-1 shadow-[0_16px_40px_rgba(0,0,0,0.12)]"
        >
          {options.map((name) => {
            const selected = name === value;
            return (
              <li key={name} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(name);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition ${
                    selected
                      ? "bg-ink text-white"
                      : "text-ink hover:bg-surface"
                  }`}
                >
                  <span>{name}</span>
                  {selected && (
                    <svg
                      viewBox="0 0 20 20"
                      aria-hidden
                      className="h-4 w-4 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                    >
                      <path d="M4.5 10.5L8 14L15.5 6.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function openWhatsApp(text: string) {
  const base = site.whatsapp.split("?")[0];
  window.open(
    `${base}?text=${encodeURIComponent(text)}`,
    "_blank",
    "noopener,noreferrer",
  );
}

function SuccessMessage({
  title,
  detail,
  onReset,
}: {
  title: string;
  detail: string;
  onReset: () => void;
}) {
  return (
    <div className="border border-line bg-surface p-6 sm:p-8">
      <p className="font-display text-2xl text-ink">{title}</p>
      <p className="mt-2 text-sm text-mute">{detail}</p>
      <button
        type="button"
        onClick={onReset}
        className="mt-6 text-sm font-medium text-ink underline-offset-4 hover:underline"
      >
        Send another message
      </button>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-xs uppercase tracking-[0.16em] text-mute"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="w-full border border-line bg-white px-4 py-3 text-sm outline-none transition focus:border-ink"
      />
    </div>
  );
}

function TextArea({
  label,
  name,
  required,
  rows = 4,
  placeholder,
}: {
  label: string;
  name: string;
  required?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-xs uppercase tracking-[0.16em] text-mute"
      >
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        required={required}
        rows={rows}
        placeholder={placeholder}
        className="w-full border border-line bg-white px-4 py-3 text-sm outline-none transition focus:border-ink"
      />
    </div>
  );
}
