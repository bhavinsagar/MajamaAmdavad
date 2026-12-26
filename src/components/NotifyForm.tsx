"use client";

import { FormEvent, useState } from "react";

export function NotifyForm() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setDone(true);
  }

  if (done) {
    return (
      <p className="text-sm text-ink">
        You&apos;re on the waitlist for Moisturiser.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
      <label className="sr-only" htmlFor="notify-email">
        Email for launch notify
      </label>
      <input
        id="notify-email"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email for launch alerts"
        className="flex-1 border border-line bg-white px-4 py-3 text-sm outline-none focus:border-ink"
      />
      <button
        type="submit"
        className="bg-ink px-5 py-3 text-sm font-medium text-white hover:bg-ink-soft"
      >
        Notify Me
      </button>
    </form>
  );
}
