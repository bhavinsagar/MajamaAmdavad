import { useState } from "react";

export default function ProductFaqs({ faqs = [] }) {
  const [openIndex, setOpenIndex] = useState(0);
  if (!faqs.length) return null;

  return (
    <section className="section section-surface border-top">
      <div className="container faq-layout">
        <div>
          <p className="eyebrow">Need Clarity?</p>
          <h2 className="section-title">FAQs</h2>
          <p className="page-subtitle">
            Straight answers about how this product fits into your everyday routine.
          </p>
        </div>

        <div className="faq-list">
          {faqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div key={faq.q} className={`faq-item${isOpen ? " open" : ""}`}>
                <button
                  type="button"
                  className="faq-btn"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? -1 : i)}
                >
                  <span className="q">{faq.q}</span>
                  <span className="sign">{isOpen ? "−" : "+"}</span>
                </button>
                {isOpen && <div className="faq-answer">{faq.a}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

