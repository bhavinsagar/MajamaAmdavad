"use client";

import { useCallback, useEffect, useState } from "react";
import type { Testimonial } from "@/data/products";

function getHomePerPage(width: number) {
  if (width >= 1024) return 4;
  if (width >= 768) return 2;
  return 1;
}

export function ReviewsCarousel({
  items,
  mode = "home",
}: {
  items: Testimonial[];
  mode?: "home" | "product";
}) {
  if (items.length === 0) {
    return (
      <p className="mt-8 text-sm text-mute">
        Reviews for this product will appear here soon.
      </p>
    );
  }

  if (mode === "product") {
    return <ProductReviewsMarquee items={items} />;
  }

  return <HomeReviewsCarousel items={items} />;
}

function HomeReviewsCarousel({ items }: { items: Testimonial[] }) {
  const [perPage, setPerPage] = useState(4);
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);

  const pageCount = Math.max(1, Math.ceil(items.length / perPage));

  useEffect(() => {
    setPage(0);
  }, [items]);

  useEffect(() => {
    const sync = () => {
      const next = getHomePerPage(window.innerWidth);
      setPerPage(next);
      setPage((p) =>
        Math.min(p, Math.max(0, Math.ceil(items.length / next) - 1)),
      );
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [items.length]);

  const go = useCallback(
    (next: number) => {
      setPage((next + pageCount) % pageCount);
    },
    [pageCount],
  );

  useEffect(() => {
    if (paused || pageCount <= 1) return;
    const id = window.setInterval(() => {
      setPage((current) => (current + 1) % pageCount);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused, pageCount]);

  const start = page * perPage;
  const visible = items.slice(start, start + perPage);

  return (
    <div
      className="mt-8 sm:mt-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Customer reviews"
    >
      <div
        key={`${page}-${perPage}`}
        className="grid animate-rise gap-6 md:grid-cols-2 lg:grid-cols-4"
      >
        {visible.map((t) => (
          <ReviewCard key={`${t.product}-${t.name}-${t.quote}`} t={t} />
        ))}
      </div>

      {pageCount > 1 && (
        <div
          className="mt-8 flex items-center justify-center gap-2"
          role="tablist"
          aria-label="Review pages"
        >
          {Array.from({ length: pageCount }).map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === page}
              aria-label={`Go to reviews page ${i + 1}`}
              onClick={() => go(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === page ? "w-8 bg-ink" : "w-1.5 bg-ink/25 hover:bg-ink/50"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Continuous left-to-right auto scroll — no dots (product detail) */
function ProductReviewsMarquee({ items }: { items: Testimonial[] }) {
  const [paused, setPaused] = useState(false);
  // Duplicate list for seamless loop
  const loop = items.length > 1 ? [...items, ...items] : items;
  const duration = Math.max(18, items.length * 6);

  return (
    <div
      className="mt-8 sm:mt-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Customer reviews"
    >
      <div className="overflow-hidden">
        <div
          className="flex w-max gap-5 review-marquee"
          style={{
            animationDuration: `${duration}s`,
            animationPlayState: paused ? "paused" : "running",
          }}
        >
          {loop.map((t, i) => (
            <blockquote
              key={`${t.product}-${t.name}-${i}`}
              className="w-[min(85vw,20rem)] shrink-0 border border-line p-5 sm:w-80 sm:p-6"
            >
              <p className="text-ink" aria-label={`${t.rating} out of 5 stars`}>
                {"★".repeat(t.rating)}
                <span className="text-line">{"★".repeat(5 - t.rating)}</span>
              </p>
              <p className="mt-4 text-sm leading-relaxed text-ink-soft">
                “{t.quote}”
              </p>
              <footer className="mt-5 text-xs uppercase tracking-[0.14em] text-mute">
                {t.name} · {t.city}
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </div>
  );
}

function ReviewCard({ t }: { t: Testimonial }) {
  return (
    <blockquote className="border border-line p-5 sm:p-6">
      <p className="text-ink" aria-label={`${t.rating} out of 5 stars`}>
        {"★".repeat(t.rating)}
        <span className="text-line">{"★".repeat(5 - t.rating)}</span>
      </p>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">“{t.quote}”</p>
      <footer className="mt-5 text-xs uppercase tracking-[0.14em] text-mute">
        {t.name} · {t.city}
      </footer>
    </blockquote>
  );
}
