import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="page-hero" style={{ borderBottom: "none", paddingBottom: 100 }}>
      <div className="container">
        <div className="empty-state">
          <p className="eyebrow">404</p>
          <h2 style={{ marginTop: 10 }}>Page Not Found</h2>
          <p>The page you are looking for doesn&apos;t exist or has been moved.</p>
          <Link to="/" className="btn btn-primary">
            Back to Home →
          </Link>
        </div>
      </div>
    </section>
  );
}

