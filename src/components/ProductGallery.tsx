"use client";

import Image from "next/image";
import { useCallback, useState } from "react";

export function ProductGallery({
  images,
  name,
}: {
  images: string[];
  name: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  const go = useCallback(
    (dir: -1 | 1) => {
      setActive((i) => (i + dir + images.length) % images.length);
    },
    [images.length],
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-3">
      {/* Thumbnails — full image visible, no crop */}
      {images.length > 1 && (
        <ul className="order-2 flex gap-2 overflow-x-auto pb-1 sm:order-1 sm:w-[68px] sm:flex-col sm:overflow-visible sm:pb-0">
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                aria-label={`View image ${i + 1}`}
                aria-current={i === active}
                className={`relative h-[68px] w-[68px] overflow-hidden border bg-white transition ${
                  i === active
                    ? "border-ink ring-1 ring-ink"
                    : "border-line hover:border-ink/50"
                }`}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="68px"
                  className="object-contain p-1"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Main image — tight square frame, no empty tall gaps */}
      <div className="relative order-1 min-w-0 flex-1 sm:order-2">
        <div className="relative aspect-square overflow-hidden border border-line bg-white">
          <Image
            key={current}
            src={current}
            alt={`${name} — image ${active + 1}`}
            fill
            priority={active === 0}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 55vw, 520px"
            className="object-contain"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous image"
                className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-line bg-white/95 text-lg leading-none text-ink shadow-sm transition hover:border-ink"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next image"
                className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-line bg-white/95 text-lg leading-none text-ink shadow-sm transition hover:border-ink"
              >
                ›
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
