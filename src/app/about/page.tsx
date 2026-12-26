import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buildMetadata, staticPageSeo } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(staticPageSeo["/about"]);

const values = [
  {
    title: "Clean Ingredients",
    detail:
      "Formulas you can actually understand. We keep labels short and honest instead of padding them with fillers.",
    icon: LeafIcon,
  },
  {
    title: "Result Driven Formulas",
    detail:
      "Every product is built around what it should genuinely do for everyday skin, not just how it looks on a shelf.",
    icon: TargetIcon,
  },
  {
    title: "Customer First",
    detail:
      "We're a small team that listens closely to real routines, real feedback, and real people using our products every day.",
    icon: HeartIcon,
  },
  {
    title: "Sustainable Practices",
    detail:
      "Thoughtful choices in how we make and share skincare, because skin care that lasts also means care that lasts.",
    icon: CycleIcon,
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="border-b border-line bg-white pt-28 sm:pt-32">
        <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
          <p className="text-xs uppercase tracking-[0.22em] text-mute">About Rebikon</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-medium tracking-tight text-ink sm:text-5xl md:text-6xl">
            More Than Skincare. It&apos;s a Promise.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-mute">
            Simple, honest, effective skincare made for real people and real routines.
          </p>
        </div>
      </section>

      {/* Brand story */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_0.85fr] lg:items-start lg:gap-16">
          <div className="space-y-6 text-lg leading-relaxed text-ink-soft">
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

          <blockquote className="border-l-2 border-ink bg-surface px-8 py-10">
            <p className="font-display text-2xl leading-snug text-ink sm:text-3xl">
              &ldquo;A few products that actually work that&apos;s all great skin
              needs.&rdquo;
            </p>
            <footer className="mt-5 text-xs uppercase tracking-[0.18em] text-mute">
              The Rebikon Promise
            </footer>
          </blockquote>
        </div>
      </section>

      {/* Mission */}
      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-white/40">Our Mission</p>
            <h2 className="mt-3 font-display text-4xl font-medium tracking-tight sm:text-5xl">
              Skincare That Keeps Its Word
            </h2>
          </div>
          <p className="text-lg leading-relaxed text-white/70 sm:text-xl">
            To make effective, honest skincare accessible to everyone. No fluff, no
            fillers, just products that do what they promise.
          </p>
        </div>
      </section>

      {/* Values */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.22em] text-mute">What We Stand For</p>
            <h2 className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
              Our Values
            </h2>
            <p className="mt-4 text-mute">
              Everything we make is guided by four principles no shortcuts, no
              compromises.
            </p>
          </div>

          <ul className="mt-14 grid gap-10 sm:grid-cols-2">
            {values.map((v) => (
              <li key={v.title} className="group border-t border-ink pt-8">
                <div className="flex h-11 w-11 items-center justify-center border border-ink text-ink transition group-hover:bg-ink group-hover:text-white">
                  <v.icon />
                </div>
                <h3 className="mt-5 font-display text-2xl text-ink">{v.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-mute">{v.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Founder */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28 lg:py-32">
          <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 xl:gap-24">
            <figure className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-none">
              <div className="relative">
                <div
                  className="absolute left-3 top-3 hidden h-full w-full border border-ink/10 lg:block"
                  aria-hidden
                />
                <div className="group relative aspect-[4/5] overflow-hidden bg-[#d8cfc3]">
                  <Image
                    src="/about/founder.jpg"
                    alt="Ritul Patel, Founder and CEO of Rebikon"
                    fill
                    sizes="(max-width: 1024px) 90vw, 480px"
                    className="object-cover object-[center_14%] transition duration-700 ease-out group-hover:scale-[1.03]"
                    priority
                  />
                  <div className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-ink/75 via-ink/20 to-transparent opacity-100 transition duration-500 ease-out lg:opacity-0 lg:group-hover:opacity-100">
                    <div className="p-6 transition duration-500 ease-out lg:translate-y-3 lg:group-hover:translate-y-0 sm:p-7">
                      <p className="font-display text-2xl tracking-tight text-white sm:text-3xl">
                        Ritul Patel
                      </p>
                      <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-white/75">
                        Founder and CEO
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </figure>

            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-mute">
                Our Story
              </p>
              <h2 className="mt-4 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                Meet the Founder
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-mute sm:text-base">
                The vision behind Rebikon: honest formulas, everyday routines, and
                skincare people can trust.
              </p>

              <div className="my-8 h-px w-full bg-ink/10" aria-hidden />

              <h3 className="max-w-lg font-display text-2xl font-medium leading-snug tracking-tight text-ink sm:text-3xl">
                Skincare Has Always Been Personal
              </h3>

              <div className="mt-6 max-w-lg space-y-4 text-[15px] leading-[1.85] text-ink-soft">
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

              <ul className="mt-10 flex flex-wrap gap-x-10 gap-y-4 text-sm text-ink">
                <li className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-mute">
                    Started
                  </span>
                  <span className="font-medium">At age 21</span>
                </li>
                <li className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-mute">
                    Based in
                  </span>
                  <span className="font-medium">India</span>
                </li>
                <li className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-mute">
                    Approach
                  </span>
                  <span className="font-medium">Simple and honest</span>
                </li>
              </ul>

              <blockquote className="mt-12 border-l border-ink pl-5 sm:pl-6">
                <p className="font-display text-xl italic leading-snug text-ink sm:text-2xl">
                  A few products that actually work. That is all great skin needs.
                </p>
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="border border-line bg-surface px-8 py-12 sm:px-12 sm:py-16">
            <h2 className="font-display text-3xl font-medium text-ink sm:text-4xl">
              Ready to Simplify Your Routine?
            </h2>
            <p className="mt-4 max-w-lg text-mute">
              Discover clean formulas built for everyday skin no ten-step routines
              required.
            </p>
            <Link
              href="/products"
              className="mt-8 inline-flex bg-ink px-7 py-3.5 text-sm font-medium text-white transition hover:bg-ink-soft"
            >
              Explore Our Products →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function LeafIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M5 19C5 11 11 5 19 5C19 13 13 19 5 19Z" />
      <path d="M5 19C5 19 9 15 12 12" />
    </svg>
  );
}

function TargetIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 20S4 14.5 4 9.5C4 7 6 5 8.5 5C10.1 5 11.4 5.8 12 7C12.6 5.8 13.9 5 15.5 5C18 5 20 7 20 9.5C20 14.5 12 20 12 20Z" />
    </svg>
  );
}

function CycleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 12a8 8 0 0 1 14.5-5.5" />
      <path d="M20 12a8 8 0 0 1-14.5 5.5" />
      <path d="M18 4.5V8h-3.5" />
      <path d="M6 19.5V16H9.5" />
    </svg>
  );
}
