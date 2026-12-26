# REBIKON — Website Content Draft

**Brand:** Rebikon (Skincare)
**Products:** Scrub · Facewash · Sunscreen · Moisturizer (Coming Soon)
**Tech:** Next.js, 3D/animated experience, SEO-focused

> Note: Copy below uses placeholder brand facts (ingredients, pricing, founding story) in [brackets] — swap in real details before launch. Everything else is ready to use.

> **SEO priority:** Since SEO is your #1 goal, keep 3D/heavy animation limited to the Hero section and Product gallery only — don't 3D-ify every page, since that slows load time and hurts Core Web Vitals (which Google ranks on). Every page needs a unique page title, meta description, and single H1 — see the SEO Checklist at the bottom of this doc.

---

## 1. HOME PAGE

### Section 1 — Hero (3D showcase area)
This is where your 3D product model / hero animation goes.

- **Headline:** Skin Care, Reimagined.
- **Sub-headline:** Clean formulas. Real results. Made for everyday skin.
- **CTA Button:** Shop Rebikon →
- **Secondary CTA:** Explore Products

*3D idea: rotating hero product (Scrub or Facewash bottle) with scroll-triggered zoom/parallax, ingredient particles floating around it. Build this with React Three Fiber, lazy-loaded so it doesn't block the initial page load — keeps it SEO-friendly.*

### Section 2 — Trust Strip (small icons row)
- 🌿 Natural Ingredients
- 🚫 No Parabens / Sulfates
- 🐰 Cruelty-Free
- 🇮🇳 Made in India *(edit if not applicable)*

### Section 3 — Featured Products
**Heading:** Our Bestsellers

Cards for: **Scrub | Facewash | Sunscreen | Moisturiser (Coming Soon)**

Each card:
- Product image (3D model or high-res shot)
- Name
- One-line benefit (e.g., "Gentle exfoliation for smoother skin")
- Price
- "View Details" button
- Moisturiser card: badge "Coming Soon" + "Notify Me" email capture

### Section 4 — Brand Story Snippet
**Heading:** Why Rebikon?

> Rebikon was born from a simple idea — skincare shouldn't be complicated. We create honest formulas with ingredients you can actually pronounce, made for real skin, real routines, and real people. [Customize with your brother's actual story — why he started it, what problem he saw.]

**CTA:** Read Our Story →

### Section 5 — How It Works / Routine Guide
**Heading:** Build Your Routine

1. **Cleanse** – Start with Rebikon Facewash
2. **Exfoliate** – Use Scrub 2–3x a week
3. **Protect** – Apply Sunscreen daily
4. **Hydrate** – Moisturiser (Coming Soon)

*Nice spot for a 3D step-by-step animation or interactive routine builder.*

### Section 6 — Testimonials Preview
**Heading:** Loved by Our Customers

3–4 short testimonial cards (name, city, star rating, 1–2 line quote). Pull real ones once you have customer feedback — I can help you write a review request message too if needed.

### Section 7 — Ingredient / Quality Highlight
**Heading:** What's Inside Matters

Highlight 3–4 hero ingredients across your products with icon + short description.
*(e.g., Aloe Vera – Soothes & Hydrates | Vitamin C – Brightens | Niacinamide – Evens Tone)*

### Section 8 — Newsletter / Coming Soon Signup
**Heading:** Be First to Know
**Sub:** Get early access to Moisturiser + exclusive launch offers.
[Email input] [Subscribe button]

### Section 9 — Footer
- Quick Links: Home / About / Products / Contact / Privacy Policy / Terms & Conditions
- Social icons: Instagram | Facebook | WhatsApp Chat (each opens in new tab)
  - Instagram → your Instagram profile link
  - Facebook → your Facebook page link
  - WhatsApp → click-to-chat link (format: `https://wa.me/91XXXXXXXXXX?text=Hi%20Rebikon!`)
- Contact email / phone
- "© 2026 Rebikon. All rights reserved."

*Tip: Also add a floating WhatsApp chat button (bottom-right, sticky) across all pages — very common on skincare/D2C sites in India and boosts direct inquiries.*

---

## 2. ABOUT PAGE

**Headline:** More Than Skincare — It's a Promise

**Body:**
> Rebikon started with one goal: make skincare simple, honest, and effective. We're a small team obsessed with clean formulas and real results. Every product we make goes through [testing/dermatologist review/quality checks — customize] before it reaches you.
>
> We believe great skin doesn't need 10 steps or complicated routines — just a few products that actually work.

**Section: Our Mission**
> To make effective, honest skincare accessible to everyone — no fluff, no fillers.

**Section: Our Values**
- 🌱 Clean Ingredients
- 🔬 Result-Driven Formulas
- ❤️ Customer First
- 🌍 Sustainable Practices *(edit if applicable)*

**Section: Meet the Founder** *(optional, personal touch)*
> At just 21, [Brother's Name] started Rebikon with a simple belief — good skin deserves genuine care, not complicated routines. What began as a personal passion for skincare turned into a mission to create products people can actually trust. Every formula is made with the same care he'd want for the people closest to him — because for him, skincare has always been personal. [Fine-tune with any specific details you'd like added.]

**CTA:** Explore Our Products →

---

## 3. PRODUCT LISTING PAGE

**Headline:** Our Products
**Sub:** Simple, effective skincare for your everyday routine.

Filter/sort bar (optional): By Concern | By Skin Type | Price

Grid layout — same 4 products as home page, but with:
- Full product image
- Name
- Short description
- Price
- Star rating (once reviews exist)
- "View Details" button
- Moisturiser: "Coming Soon" badge, disabled buy button, notify-me option

---

## 4. PRODUCT DETAILS PAGE (Template — reuse for each product)

### Layout:
**Left:** Image gallery — 4 to 5 images per product (main shot, texture/close-up, packaging, in-use shot, ingredients shot), with thumbnail strip + zoom on hover/click. Optionally swap main image for a rotatable 3D model.

**Right:**
- Product Name
- Price block:
  - Original Price (strikethrough) — e.g., ~~₹599~~
  - Offer Price — e.g., ₹449
  - Offer Badge — e.g., "25% OFF"
- Short tagline (1 line)
- "Buy Now" button → redirects to the product's Amazon or Flipkart listing (external link, opens in new tab)
- Size/variant selector (if applicable)
- Stock/availability note (e.g., "In Stock", "Only a few left")

*Note: Since Buy Now sends users to Amazon/Flipkart, keep the on-site experience purely informational + trust-building (images, benefits, reviews) — that's what actually drives the click-through and conversion on the marketplace page. Each product will need its own Amazon/Flipkart URL mapped in your product data.*

### Section: Description
> [2–3 lines about what the product does and who it's for]

### Section: Key Benefits
- ✅ Benefit 1
- ✅ Benefit 2
- ✅ Benefit 3

### Section: How to Use
1. Step 1
2. Step 2
3. Step 3

### Section: Ingredients
List key actives with short "why it's included" note.

### Section: Testimonials
**Heading:** What Our Customers Say

Card format for each:
- ⭐⭐⭐⭐⭐
- "Quote from customer" — Name, City
- (Optional) verified purchase badge

### Section: FAQs
- Is this suitable for sensitive skin?
- How often should I use it?
- Is it safe during pregnancy? *(if relevant — always good to include for skincare)*

### Section: You May Also Like
Cross-sell other 3 products.

---

## 5. CONTACT PAGE

**Headline:** Get In Touch
**Sub:** Have a question about your order or our products? We'd love to help.

**Form fields:**
- Name
- Email
- Phone (optional)
- Subject
- Message
- Submit button

**Contact Info Block:**
- 📧 Email: [hello@rebikon.com]
- 📞 Phone: [number]
- 📍 Address: [if applicable]
- Business hours
- 📸 Instagram: [@rebikon]
- 👍 Facebook: [/rebikon]
- 💬 WhatsApp: Chat with us → [click-to-chat link]

**Optional:** Embedded Google Map.

---

## 6. PRIVACY POLICY PAGE

**Headline:** Privacy Policy
**Last Updated:** [date]

> This is a standard skeleton — please have this reviewed by a legal professional before publishing, especially around Indian IT Act / e-commerce data rules if you're selling online.

Standard sections to include:
1. Information We Collect (name, email, address, payment info, cookies)
2. How We Use Your Information
3. Cookies & Tracking
4. Third-Party Sharing (payment gateway, shipping partners)
5. Data Security
6. Your Rights (access, correction, deletion requests)
7. Children's Privacy
8. Changes to This Policy
9. Contact Us for privacy concerns

*I can draft full legal-style text for each section once you confirm your payment gateway, shipping partner, and whether you'll use cookies/analytics (e.g., Google Analytics, Meta Pixel).*

---

## 7. TERMS & CONDITIONS PAGE

**Headline:** Terms & Conditions
**Last Updated:** [date]

Standard sections to include:
1. Acceptance of Terms
2. Use of Website
3. Product Information & Pricing (accuracy disclaimer)
4. Orders & Payment
5. Shipping & Delivery
6. Returns, Refunds & Cancellations
7. Intellectual Property (Rebikon name, logo, content ownership)
8. Limitation of Liability
9. Governing Law (India / your state)
10. Contact Information

*Same note as Privacy Policy — get this reviewed legally before going live, especially return/refund policy since that's often disputed with customers.*

---

## 8. SEO CHECKLIST (since this is your top priority)

Since you're set on Next.js + SEO, here's what needs to be planned per page before/while building:

**Per-page basics:**
- Unique `<title>` tag per page (e.g., "Rebikon Face Scrub – Gentle Exfoliating Scrub for Smooth Skin")
- Unique meta description per page (150–160 characters, includes main keyword)
- One clear H1 per page (matches page intent, not repeated brand name every time)
- Clean URL slugs (e.g., `/products/scrub`, `/products/facewash`, not `/product?id=1`)

**Technical (Next.js specific):**
- Use `generateMetadata()` (App Router) for dynamic per-page SEO tags, especially on product pages
- Server-render (SSR/SSG) product and content pages — don't client-render critical content, since that hurts crawlability
- `next/image` for all images — auto-optimizes size/format, directly helps Core Web Vitals
- Lazy-load the 3D/Three.js hero so it loads after critical content (won't block LCP — Largest Contentful Paint)
- Add `alt` text to every product image (also helps with Google Image search traffic)
- Generate `sitemap.xml` and `robots.txt`
- Add structured data (JSON-LD) for Product schema on product pages — price, availability, ratings show up directly in Google search results

**Content-level:**
- Each product description should naturally include the product name + main benefit/keyword (e.g., "face scrub for glowing skin") — don't keyword-stuff
- Blog/guide content (optional but powerful): routine tips, "how to use a face scrub," skin-type guides — this is often the biggest long-term SEO driver for skincare brands
- Internal linking: link between Home → Product Listing → Product Detail → related products

---

## Next Steps
1. Fill in the [bracketed] placeholders with real brand details (founder story, ingredients, pricing, contact info, Amazon/Flipkart links, social handles).
2. Once content is locked, I can help you scaffold the actual Next.js pages/components with SEO metadata built in from the start.
3. For the 3D experience — React Three Fiber (Three.js for React) pairs well with Next.js. Keep it to the Hero section and Product gallery, lazy-loaded, so it enhances the experience without hurting your SEO/load speed goals.
