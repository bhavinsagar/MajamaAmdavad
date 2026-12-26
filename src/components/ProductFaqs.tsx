"use client";

import { useState } from "react";

type Faq = { q: string; a: string };

export function ProductFaqs({ faqs }: { faqs: Faq[] }) {
  const [open, setOpen] = useState(0);

  return (
    <section className="relative overflow-hidden border-t border-line bg-surface">
      <div className="pointer-events-none absolute -right-24 top-10 h-64 w-64 rounded-full bg-ink/[0.03] blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-xs uppercase tracking-[0.22em] text-mute">
              Need clarity?
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl md:text-5xl">
              FAQs
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-mute sm:text-base">
              Straight answers about how this product fits into your everyday
              routine.
            </p>
            <p className="mt-8 hidden text-xs uppercase tracking-[0.18em] text-mute lg:block">
              {String(faqs.length).padStart(2, "0")} questions
            </p>
          </div>

          <div className="border border-line bg-white">
            {faqs.map((faq, i) => {
              const isOpen = open === i;
              return (
                <div
                  key={faq.q}
                  className={`border-b border-line last:border-b-0 transition-colors duration-300 ${
                    isOpen ? "bg-ink text-white" : "bg-white"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    className="flex w-full items-start gap-4 px-5 py-5 text-left sm:gap-6 sm:px-7 sm:py-6"
                  >
                    <span
                      className={`mt-0.5 shrink-0 font-display text-2xl leading-none transition-colors duration-300 sm:text-3xl ${
                        isOpen ? "text-white/35" : "text-ink/15"
                      }`}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-base font-medium leading-snug sm:text-lg ${
                          isOpen ? "text-white" : "text-ink"
                        }`}
                      >
                        {faq.q}
                      </span>
                      <span
                        className={`grid transition-[grid-template-rows] duration-500 ease-out ${
                          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                        }`}
                      >
                        <span className="overflow-hidden">
                          <span
                            className={`mt-3 block text-sm leading-relaxed sm:text-[0.95rem] ${
                              isOpen ? "text-white/65" : "text-mute"
                            }`}
                          >
                            {faq.a}
                          </span>
                        </span>
                      </span>
                    </span>
                    <span
                      className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center border text-sm transition duration-300 ${
                        isOpen
                          ? "border-white/30 bg-white text-ink"
                          : "border-line text-ink"
                      }`}
                      aria-hidden
                    >
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
