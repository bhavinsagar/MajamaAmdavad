import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col justify-center px-5 py-28 sm:px-8">
      <p className="text-xs uppercase tracking-[0.22em] text-mute">404</p>
      <h1 className="mt-4 font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-4 max-w-lg text-base text-mute">
        This page does not exist or may have moved. Browse our products or go
        back to the homepage.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/"
          className="inline-flex bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-ink-soft"
        >
          Go home
        </Link>
        <Link
          href="/products"
          className="inline-flex border border-ink px-6 py-3 text-sm font-medium text-ink transition hover:bg-surface"
        >
          Shop products
        </Link>
      </div>
    </section>
  );
}
