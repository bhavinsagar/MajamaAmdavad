# Rebikon SEO & Analytics Setup

This document separates **completed code changes** from **manual actions you still need to take** in Google / DNS / hosting.

Brand spelling is always **Rebikon** (lowercase **b**).

---

## What the site is

| Item | Detail |
| --- | --- |
| Framework | Next.js 16 App Router (`src/app`) |
| Rendering | Server Components + static generation for product slugs (`generateStaticParams`) |
| Purchases | No on-site checkout. Customers buy on Amazon / Flipkart / Meesho |
| Canonical preference | Prefer `https://rebikon.com` long-term |
| Current live host | `https://www.rebikon.com` (apex `https://rebikon.com` returns **308 → www**) |

Code defaults and `NEXT_PUBLIC_SITE_URL` should match the host Google actually indexes. Until redirects are flipped to apex, production should use:

```bash
NEXT_PUBLIC_SITE_URL=https://www.rebikon.com
```

---

## Completed in this repository

### Crawlability & technical SEO
- Unique titles, meta descriptions, canonicals, Open Graph, and Twitter cards via `src/lib/seo.ts`
- `Organization` + `WebSite` JSON-LD on every page
- `Product` + `BreadcrumbList` JSON-LD on product pages (absolute image URLs; marketplace `Offer` URLs when buy links exist)
- Visible breadcrumbs on product pages
- Footer product internal links
- Custom `src/app/not-found.tsx` (real HTTP 404 for unknown routes)
- `/sitemap.xml` from `src/app/sitemap.ts` (stable `lastmod` via `SITE_CONTENT_LASTMOD`)
- `/robots.txt` from `src/app/robots.ts` (allows public pages; disallows `/api/`; absolute sitemap URL)
- Favicon / webmanifest already present under `public/`

### Analytics
- Optional GA4 via `@next/third-parties/google` (`src/components/Analytics.tsx`)
- Tracking safely disabled when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is empty
- Events (no PII / form message bodies):
  - `view_item_list`, `select_item`, `view_item`
  - `marketplace_click` (product + marketplace + destination URL)
  - `whatsapp_click`, `contact_click`
  - `generate_lead` only after successful contact-form API response
- No `purchase` / checkout events (buying is off-site)

### Performance
- Google Fonts loaded with `preconnect` + `display=swap` (Cormorant Garamond + Outfit). `next/font/google` failed in this build environment, so CDN fonts were retained intentionally.
- Next.js `Image` for product photos; main gallery LCP image uses `priority`

### Docs / env
- `.env.example` documents required public + server variables

---

## Environment variables (deploy)

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes (production) | `https://www.rebikon.com` today, or `https://rebikon.com` after redirect flip |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | For analytics | Format `G-XXXXXXXXXX` |
| `GMAIL_USER` | Contact form | Server-only |
| `GMAIL_APP_PASSWORD` | Contact form | Server-only App Password |
| `CONTACT_EMAIL` | Contact form | Server-only recipient |

Set the same values in Vercel (or your host) → Project → Settings → Environment Variables → Production.

After changing env vars, redeploy.

---

## Hosting: www vs non-www (manual)

**Current production behaviour (verified):**
- `https://rebikon.com` → **308** → `https://www.rebikon.com/`

### Option A — Keep www (matches current redirects)
1. Set `NEXT_PUBLIC_SITE_URL=https://www.rebikon.com`
2. Redeploy
3. In Search Console, verify the **Domain** property `rebikon.com` (covers both hosts)
4. Prefer submitting the sitemap on the live host: `https://www.rebikon.com/sitemap.xml`

### Option B — Prefer apex `https://rebikon.com` (recommended long-term)
In Vercel domain settings (or your DNS/CDN):
1. Make `rebikon.com` the primary domain
2. Configure **www → apex** permanent redirect (301/308), not apex → www
3. Set `NEXT_PUBLIC_SITE_URL=https://rebikon.com`
4. Redeploy and confirm:
   - `https://www.rebikon.com` redirects to `https://rebikon.com`
   - Sitemap and canonicals use apex URLs

This repository cannot change Vercel domain redirects by itself.

---

## Google Analytics 4 (manual)

1. Create a GA4 property for Rebikon
2. Create a **Web** data stream for your canonical URL
3. Time zone: **India**, currency: **INR**
4. Copy Measurement ID (`G-…`) into `NEXT_PUBLIC_GA_MEASUREMENT_ID` and redeploy
5. Admin → Data stream → **Enhanced measurement**: enable page views and ensure **“Page changes based on browser history events”** is on (needed for App Router client navigations)
6. Mark suggested key events in GA4 Admin → Events:
   - `generate_lead`
   - `marketplace_click`
   - `whatsapp_click`
   - `view_item`

### Verify
1. Open the live site with [Google Analytics Debugger](https://chrome.google.com/webstore) or GA4 **DebugView**
2. Browse Home → Products → a product → click Amazon/Flipkart/Meesho
3. Confirm `page_view` / history page changes, `view_item`, `marketplace_click`
4. Submit the contact form once in a test and confirm `generate_lead` (do not send PII into event parameters — the code does not)

### Reports to use
- Acquisition → Traffic acquisition (sources)
- Engagement → Landing page
- Engagement → Events (`marketplace_click`, `view_item`, `whatsapp_click`)
- Do **not** treat marketplace clicks as revenue / purchases

---

## Google Search Console (manual)

1. Create a **Domain** property for `rebikon.com`
2. Add the exact DNS TXT verification record at your DNS provider
3. Wait for verification
4. Submit sitemap: `https://www.rebikon.com/sitemap.xml` (or apex equivalent after Option B)
5. URL Inspection → homepage + each product URL → **Request indexing** (once each; do not spam)
6. Monitor: Page indexing, Sitemaps, Performance, Enhancements / shopping-related reports
7. Link Search Console with GA4 (GA4 Admin → Product links)

Do **not** use Google Indexing API for ordinary product pages. Do **not** use paid “instant indexing” services.

---

## Structured data & Merchant Center

### Implemented
- Organization, WebSite, Product, BreadcrumbList
- Product offers point to **marketplace buy URLs** when present
- No AggregateRating / Review schema (on-site testimonials are not treated as verified Google review markup)
- No invented GTINs

### Merchant Center free listings
Google’s merchant listing guidance requires pages where the shopper can purchase **from that merchant**, not pages that only link out to other retailers.

Because rebikon.com currently **deep-links to Amazon / Flipkart / Meesho** and has **no on-site checkout**:
- **Merchant Center free listings for rebikon.com product pages are not a suitable primary channel**
- Marketplace seller tools (Amazon Brand Analytics, etc.) are separate from this website feed
- Do not upload a Shopping feed that claims rebikon.com is the checkout URL unless you add real on-site purchase

If you later add direct checkout on rebikon.com, revisit Merchant Center with return/shipping policies, GTIN/SKU completeness, and a maintainable feed from `src/data/products.ts`.

### Rich Results Test
Validate after deploy:
- Homepage
- `/products/facewash`
- `/products/scrub`
- `/products/sunscreen`
- `/products/moisturiser`

Rich results are never guaranteed.

---

## Sitemap maintenance

When you change product copy, prices, or add/remove public pages:
1. Update content in the repo
2. Bump `SITE_CONTENT_LASTMOD` in `src/lib/site.ts` (YYYY-MM-DD)
3. Deploy

Do not set `lastmod` to “now” on every request.

---

## Keyword → page map (topics, not volumes)

| URL | Target topics | Title | Description focus |
| --- | --- | --- | --- |
| `/` | Rebikon skincare India, everyday routine | Rebikon \| Everyday Skincare for India | Full range + marketplace shopping |
| `/products` | Shop Rebikon products | Shop Rebikon Skincare Products | Catalog overview |
| `/products/facewash` | Hyaluronic acid face wash, vitamin E cleanser | Hyaluronic Acid Face Wash \| Rebikon | 100 ml hydrating cleanser |
| `/products/scrub` | Apricot scrub, exfoliating face scrub | Apricot Scrub 100 g \| Rebikon | Gentle cream-based scrub |
| `/products/sunscreen` | SPF 50+ PA+++ sunscreen | Daily SPF 50+ PA+++ Sunscreen \| Rebikon | Everyday sunscreen |
| `/products/moisturiser` | Ultra soft moisturising cream, daily moisturiser | Ultra Soft Moisturising Cream \| Rebikon | Aloe / coconut / vitamin E cream |
| `/about` | About Rebikon, Made in India | About Rebikon — Honest Everyday Skincare | Brand story |
| `/contact` | Contact / bulk order | Contact Rebikon — Product Help & Bulk Orders | Support + wholesale |
| `/privacy` | Privacy | Privacy Policy | Data practices |
| `/terms` | Terms | Terms & Conditions | Website use + marketplace purchases |

---

## Suggested content plan (editorial — not implemented)

Write helpful pages or blog posts only when you can keep them accurate. Suggested topics linked to real products:

1. “How to use hyaluronic acid face wash morning and night” → Face Wash
2. “How often to use an apricot face scrub” → Scrub
3. “SPF 50+ sunscreen for everyday outdoor time in India” → Sunscreen
4. “Building a simple 4-step Rebikon routine” → all products
5. “Moisturising cream for dry weather days” → Moisturiser

Do not publish mass city pages, fake medical claims, or AI filler articles.

---

## Post-launch checklist (owner)

1. [ ] Set `NEXT_PUBLIC_SITE_URL` to the live canonical host and redeploy
2. [ ] Decide www vs apex redirects; keep sitemap/canonicals aligned
3. [ ] Create GA4 property (India / INR) and set `NEXT_PUBLIC_GA_MEASUREMENT_ID`
4. [ ] Verify events in DebugView / Realtime
5. [ ] Create Search Console Domain property + DNS TXT
6. [ ] Submit live sitemap
7. [ ] Inspect + request indexing for home + 4 product URLs
8. [ ] Run Rich Results Test + PageSpeed Insights (lab only; field data needs Chrome UX Report traffic)
9. [ ] Confirm no accidental `noindex` on public pages
10. [ ] Keep marketplace URLs and prices in `src/data/products.ts` accurate

---

## Performance note

PageSpeed Insights / Lighthouse scores are **lab** measurements. They are useful for debugging but are not the same as CrUX **field** Core Web Vitals. Do not claim a field-data pass without Search Console / CrUX evidence after real traffic.
