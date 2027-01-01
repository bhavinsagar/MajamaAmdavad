import { Link } from "react-router-dom";
import { CycleIcon, HeartIcon, LeafIcon, TargetIcon } from "../components/Icons.jsx";
import { useSiteSettings } from "../hooks/useSiteSettings.js";

const values = [
  {
    title: "Clean Ingredients",
    detail:
      "Formulas you can actually understand. We keep labels short and honest instead of padding them with fillers.",
    Icon: LeafIcon,
  },
  {
    title: "Result Driven Formulas",
    detail:
      "Every product is built around what it should genuinely do for everyday skin, not just how it looks on a shelf.",
    Icon: TargetIcon,
  },
  {
    title: "Customer First",
    detail:
      "We're a small team that listens closely to real routines, real feedback, and real people using our products every day.",
    Icon: HeartIcon,
  },
  {
    title: "Sustainable Practices",
    detail:
      "Thoughtful choices in how we make and share skincare, because skin care that lasts also means care that lasts.",
    Icon: CycleIcon,
  },
];

export default function AboutPage() {
  const settings = useSiteSettings();
  const ap = settings.aboutPage || {};

  return (
    <>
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

      <section className="section border-bottom">
        <div className="container">
          <p className="eyebrow">What We Stand For</p>
          <h2 className="section-title">Our Values</h2>
          <p className="page-subtitle">
            Everything we make is guided by four principles — no shortcuts, no compromises.
          </p>
          <div className="values-grid" style={{ marginTop: 44 }}>
            {values.map(({ title, detail, Icon }) => (
              <article key={title} className="value-item">
                <span className="icon-box">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-surface border-bottom">
        <div className="container founder-grid">
          <figure className="founder-photo">
            <img src="/about/founder.jpg" alt="Founder of Majama Amdavad" />
            <figcaption className="founder-caption">
              <strong className="font-display" style={{ fontSize: 28, display: "block", fontWeight: 500 }}>
                Majama Amdavad
              </strong>
              <span style={{ fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", opacity: 0.8 }}>
                Ahmedabad, Gujarat
              </span>
            </figcaption>
          </figure>

          <div>
            <p className="eyebrow">Our Story</p>
            <h2 className="section-title">{ap.founderTitle || "Meet Majama Amdavad"}</h2>
            <p className="page-subtitle">
              {ap.founderSubtitle ||
                "The vision behind Majama Amdavad: honest quality, everyday essentials, and service people can trust."}
            </p>
            <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 14, lineHeight: 1.75, color: "var(--ink-soft)" }}>
              <p>
                Majama Amdavad started with a simple belief: customers deserve genuine quality,
                fair prices, and fast Cash on Delivery service they can count on.
              </p>
              <p>
                Every formula carries the same care he would want for the people
                closest to him, because for him, skincare has always been personal.
              </p>
            </div>
            <div className="founder-stats">
              <div>
                <span className="label">Started</span>
                <strong>At age 21</strong>
              </div>
              <div>
                <span className="label">Based In</span>
                <strong>India</strong>
              </div>
              <div>
                <span className="label">Approach</span>
                <strong>Simple and honest</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="panel" style={{ background: "var(--surface)", padding: 40 }}>
            <h2 className="section-title" style={{ marginTop: 0 }}>
              Ready to Simplify Your Routine?
            </h2>
            <p className="page-subtitle">
              Discover clean formulas built for everyday skin — no ten-step routines required.
            </p>
            <Link to="/products" className="btn btn-primary" style={{ marginTop: 24 }}>
              Explore Our Products →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

