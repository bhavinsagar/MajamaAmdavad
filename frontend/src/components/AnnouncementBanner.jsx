import { useEffect, useState } from "react";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

export function TopStrip() {
  const settings = useSiteSettings();
  if (!settings.topStrip?.enabled || !settings.topStrip?.text?.trim()) {
    return null;
  }
  return (
    <div className="top-strip" role="region" aria-label="Customer highlight">
      <p>{settings.topStrip.text}</p>
    </div>
  );
}

export function TickerBanner() {
  const settings = useSiteSettings();
  const text = settings.ticker?.text?.trim();
  if (!settings.ticker?.enabled || !text) {
    return null;
  }
  return (
    <div className="ticker-bar" role="region" aria-label="Delivery and order notice">
      <div className="ticker-track">
        {[0, 1].map((group) => (
          <div className="ticker-group" key={group} aria-hidden={group === 1}>
            <span>{text}</span>
            <span className="ticker-sep">|</span>
            <span>{text}</span>
            <span className="ticker-sep">|</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AnnouncementBanner() {
  const settings = useSiteSettings();
  const items = (settings.announcement?.items || []).filter((t) => t && t.trim());
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = items.length ? index % items.length : 0;

  useEffect(() => {
    if (paused || items.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % items.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  if (!settings.announcement?.enabled || items.length === 0) {
    return null;
  }

  function prev() {
    setIndex((current) => (current - 1 + items.length) % items.length);
  }

  function next() {
    setIndex((current) => (current + 1) % items.length);
  }

  return (
    <div
      className="announcement-bar"
      role="region"
      aria-label="Store announcements"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <button
        type="button"
        className="announcement-arrow"
        onClick={prev}
        aria-label="Previous announcement"
        style={{ visibility: items.length > 1 ? "visible" : "hidden" }}
      >
        ‹
      </button>

      <p key={safeIndex} className="announcement-text">
        {items[safeIndex]}
      </p>

      <button
        type="button"
        className="announcement-arrow"
        onClick={next}
        aria-label="Next announcement"
        style={{ visibility: items.length > 1 ? "visible" : "hidden" }}
      >
        ›
      </button>
    </div>
  );
}
