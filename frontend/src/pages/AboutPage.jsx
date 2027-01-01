import { Link } from "react-router-dom";
import { CycleIcon, HeartIcon, LeafIcon, TargetIcon } from "../components/Icons.jsx";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

const DEFAULT_VALUES = [
  {
    title: "Honest Quality",
    detail:
      "Products you can actually trust. We focus on durable, practical quality instead of empty claims.",
    Icon: LeafIcon,
  },
  {
    title: "Value Driven Picks",
    detail:
      "Every product is selected around what it genuinely delivers for your home and everyday life.",
    Icon: TargetIcon,
  },
  {
    title: "Customer First",
    detail:
      "We're a local team that listens closely to real feedback, fast delivery, and Cash on Delivery comfort.",
    Icon: HeartIcon,
  },
  {
    title: "Reliable Service",
    detail:
      "Thoughtful packaging, transparent pricing, and direct WhatsApp support whenever you need help.",
    Icon: CycleIcon,
  },
];

const VALUE_ICONS = [LeafIcon, TargetIcon, HeartIcon, CycleIcon];

export default function AboutPage() {
  const settings = useSiteSettings();
  const ap = settings.aboutPage || {};
  const customValues = Array.isArray(ap.values) && ap.values.length > 0 ? ap.values : DEFAULT_VALUES;

  return (
    <>
      {ap.showHero !== false && (
        <section className="page-hero">
          <div className="container">
            <p className="eyebrow">{ap.eyebrow || "About Majama Amdavad"}</p>
            <h1 className="page-title">
              {ap.title || "More Than Products. It's a Promise."}
            </h1>
            <p className="page-subtitle">
              {ap.subtitle ||
                "Simple, honest, everyday essentials made for real homes and real routines."}
            </p>
          </div>
        </section>
      )}

      {ap.showStory !== false && (
        <section className="section">
          <div className="container about-story-grid">
            <div style={{ display: "flex", flexDirection: "column", gap: 18, fontSize: 18, lineHeight: 1.7 }}>
              <p>
                {ap.storyP1 ||
                  "Majama Amdavad started with one goal: make everyday essentials simple, honest, and reliable. Every product we offer goes through careful quality checks before it reaches you."}
              </p>
              <p>
                {ap.storyP2 ||
                  "We believe great value doesn't need complication — just products that actually work."}
              </p>
            </div>
            <blockquote className="promise-quote">
              <p>
                {ap.quote ||
                  "“A few products that actually work — that's all you need.”"}
              </p>
              <footer className="eyebrow" style={{ marginTop: 18 }}>
                {ap.quoteAuthor || "The Majama Amdavad Promise"}
              </footer>
            </blockquote>
          </div>
        </section>
      )}

      {ap.showMission !== false && (
        <section className="section section-dark">
          <div className="container split-grid">
            <div>
              <p className="eyebrow">{ap.missionEyebrow || "Our Mission"}</p>
              <h2 className="section-title">
                {ap.missionTitle || "Quality That Keeps Its Word"}
              </h2>
            </div>
            <p className="story-copy">
              {ap.missionCopy ||
                "To make effective, honest everyday products accessible to everyone. No fluff, no fillers, just products that do what they promise."}
            </p>
          </div>
        </section>
      )}

      {ap.showValues !== false && (
        <section className="section border-bottom">
          <div className="container">
            <p className="eyebrow">{ap.valuesEyebrow || "What We Stand For"}</p>
            <h2 className="section-title">{ap.valuesTitle || "Our Values"}</h2>
            <p className="page-subtitle">
              {ap.valuesSubtitle ||
                "Everything we offer is guided by four principles — no shortcuts, no compromises."}
            </p>
            <div className="values-grid" style={{ marginTop: 44 }}>
              {customValues.map((item, idx) => {
                const Icon = VALUE_ICONS[idx % VALUE_ICONS.length];
                return (
                  <article key={`${item.title}-${idx}`} className="value-item">
                    <span className="icon-box">
                      <Icon />
                    </span>
                    <h3>{item.title}</h3>
                    <p>{item.detail}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {ap.showFounder !== false && (
        <section className="section section-surface border-bottom">
          <div className="container founder-grid">
            <figure className="founder-photo">
              <img
                src={ap.founderImage || "/about/founder.jpg"}
                alt={ap.founderName || "Founder of Majama Amdavad"}
              />
              <figcaption className="founder-caption">
                <strong className="font-display" style={{ fontSize: 28, display: "block", fontWeight: 500 }}>
                  {ap.founderName || "Majama Amdavad"}
                </strong>
                <span style={{ fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", opacity: 0.8 }}>
                  {ap.founderLocation || "Ahmedabad, Gujarat"}
                </span>
              </figcaption>
            </figure>

            <div>
              <p className="eyebrow">{ap.founderEyebrow || "Our Story"}</p>
              <h2 className="section-title">{ap.founderTitle || "Meet Majama Amdavad"}</h2>
              <p className="page-subtitle">
                {ap.founderSubtitle ||
                  "The vision behind Majama Amdavad: honest quality, everyday essentials, and service people can trust."}
              </p>
              <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 14, lineHeight: 1.75, color: "var(--ink-soft)" }}>
                <p>
                  {ap.founderP1 ||
                    "Majama Amdavad started with a simple belief: customers deserve genuine quality, fair prices, and fast Cash on Delivery service they can count on."}
                </p>
                <p>
                  {ap.founderP2 ||
                    "Every product carries the same care we would want for our own home and family — simple, reliable, and built for everyday life."}
                </p>
              </div>
              <div className="founder-stats">
                <div>
                  <span className="label">{ap.stat1Label || "Started"}</span>
                  <strong>{ap.stat1Value || "In Ahmedabad"}</strong>
                </div>
                <div>
                  <span className="label">{ap.stat2Label || "Based In"}</span>
                  <strong>{ap.stat2Value || "Gujarat, India"}</strong>
                </div>
                <div>
                  <span className="label">{ap.stat3Label || "Approach"}</span>
                  <strong>{ap.stat3Value || "Simple and honest"}</strong>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {ap.showCta !== false && (
        <section className="section">
          <div className="container">
            <div className="panel" style={{ background: "var(--surface)", padding: 40 }}>
              <h2 className="section-title" style={{ marginTop: 0 }}>
                {ap.ctaTitle || "Ready to Shop Quality Essentials?"}
              </h2>
              <p className="page-subtitle">
                {ap.ctaSubtitle ||
                  "Discover curated products built for everyday life — with fast Cash on Delivery."}
              </p>
              <Link to="/products" className="btn btn-primary" style={{ marginTop: 24 }}>
                {ap.ctaBtnText || "Explore Our Products →"}
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

