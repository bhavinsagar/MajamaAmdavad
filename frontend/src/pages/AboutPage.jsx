import { Link } from "react-router-dom";
import { CycleIcon, HeartIcon, LeafIcon, TargetIcon } from "../components/Icons.jsx";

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
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">About Rebikon</p>
          <h1 className="page-title">More Than Skincare. It&apos;s a Promise.</h1>
          <p className="page-subtitle">
            Simple, honest, effective skincare made for real people and real routines.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container about-story-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: 18, fontSize: 18, lineHeight: 1.7 }}>
            <p>
              Rebikon started with one goal: make skincare simple, honest, and
              effective. We&apos;re a small team obsessed with clean formulas and
              real results. Every product we make goes through careful quality
              checks before it reaches you.
            </p>
            <p>
              We believe great skin doesn&apos;t need ten steps or a complicated
              routine. It just needs a few products that actually work.
            </p>
          </div>
          <blockquote className="promise-quote">
            <p>
              “A few products that actually work — that&apos;s all great skin needs.”
            </p>
            <footer className="eyebrow" style={{ marginTop: 18 }}>
              The Rebikon Promise
            </footer>
          </blockquote>
        </div>
      </section>

      <section className="section section-dark">
        <div className="container split-grid">
          <div>
            <p className="eyebrow">Our Mission</p>
            <h2 className="section-title">Skincare That Keeps Its Word</h2>
          </div>
          <p className="story-copy">
            To make effective, honest skincare accessible to everyone. No fluff, no
            fillers, just products that do what they promise.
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
            <img src="/about/founder.jpg" alt="Ritul Patel, Founder and CEO of Rebikon" />
            <figcaption className="founder-caption">
              <strong className="font-display" style={{ fontSize: 28, display: "block", fontWeight: 500 }}>
                Ritul Patel
              </strong>
              <span style={{ fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", opacity: 0.8 }}>
                Founder and CEO
              </span>
            </figcaption>
          </figure>

          <div>
            <p className="eyebrow">Our Story</p>
            <h2 className="section-title">Meet the Founder</h2>
            <p className="page-subtitle">
              The vision behind Rebikon: honest formulas, everyday routines, and skincare people can trust.
            </p>
            <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 14, lineHeight: 1.75, color: "var(--ink-soft)" }}>
              <p>
                At just 21, he started Rebikon with a simple belief: good skin
                deserves genuine care, not a complicated routine. What began as a
                personal passion for skincare grew into a mission to build products
                people can actually trust.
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

