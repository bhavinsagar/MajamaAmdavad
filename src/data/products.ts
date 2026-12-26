import { siteConfig } from "@/lib/site";

export type Marketplace = {
  id: "amazon" | "flipkart" | "meesho";
  label: string;
  url: string;
};

export type Product = {
  slug: string;
  name: string;
  fullTitle?: string;
  tagline: string;
  shortDescription?: string;
  description: string;
  price: number;
  originalPrice: number;
  benefit: string;
  comingSoon?: boolean;
  /** Homepage and shop card image. Detail gallery uses `images`. */
  listingImage?: string;
  images?: string[];
  sku?: string;
  styleId?: string;
  volume?: string;
  highlights?: string[];
  benefits: string[];
  howToUse: string[];
  ingredients: { name: string; why: string; detail?: string }[];
  specs?: { label: string; value: string }[];
  faqs: { q: string; a: string }[];
  buyUrl: string;
  marketplaces?: Marketplace[];
};

export const products: Product[] = [
  {
    slug: "facewash",
    name: "Rebikon Hyaluronic Acid Face Wash",
    fullTitle:
      "Rebikon Hyaluronic Acid Face Wash with Vitamin E & Glycerin | Hydrating & Refreshing Face Cleanser | 100 ml",
    tagline: "Plumpy · Hydrates · Refreshes",
    shortDescription:
      "Rebikon Hydrating Face Wash gently cleanses the skin by removing dirt, excess oil, and impurities while helping maintain skin hydration. Enriched with Hyaluronic Acid, Glycerin, and Vitamin E, it leaves the skin feeling fresh, soft, clean, and refreshed.",
    description:
      "Rebikon Hyaluronic Acid Face Wash with Vitamin E is a refreshing daily facial cleanser formulated with Hyaluronic Acid, Vitamin E and Glycerin. It gently cleanses the face while helping maintain a fresh, hydrated and comfortable skin feel. Designed for all skin types, this face wash is suitable for everyday cleansing. Its easy-to-use formula fits conveniently into your morning and evening skincare routine. For use, apply a small amount to a wet face and gently massage in circular motions. Rinse thoroughly with water. Use twice daily for a clean, refreshed feeling.",
    price: 249,
    originalPrice: 299,
    benefit: "Hydrating & refreshing daily cleanser for all skin types",
    volume: "100 ml",
    sku: "RE-FW-0111-26",
    listingImage: "/products/facewash/listing.png",
    images: [
      "/products/facewash/01-product.png",
      "/products/facewash/02-ingredients.png",
      "/products/facewash/03-benefits.png",
      "/products/facewash/04-how-to-use.png",
      "/products/facewash/05-gentle-care.png",
    ],
    highlights: [
      "HYDRATING FACE WASH: Enriched with Hyaluronic Acid, Vitamin E & Glycerin to help cleanse the skin while maintaining a fresh and hydrated feel.",
      "FRESH & HYDRATED FEEL: The lightweight cleansing formula helps refresh the face and supports a smooth, comfortable skin feel after washing.",
    ],
    benefits: [
      "Gentle daily cleansing removes dirt, oil and impurities while maintaining a comfortable skin feel",
      "Fresh & hydrated feel supports a smooth, refreshed complexion after washing",
      "Suitable for all skin types men & women, morning & night",
      "Maintains skin comfort helps keep the skin's natural moisture balance after cleansing",
      "Paraben free · Cruelty free · No animal testing",
    ],
    howToUse: [
      "Wet Face — Apply the face wash to wet skin.",
      "Massage Gently — Take a small amount and gently massage your face in circular motions.",
      "Rinse Thoroughly — Rinse your face thoroughly with clean water.",
      "Use Twice Daily — Use morning and evening for a fresh, clean feeling.",
    ],
    ingredients: [
      {
        name: "Hyaluronic Acid",
        why: "Hydrates & Plumps",
        detail:
          "Helps attract and retain moisture, leaving skin feeling soft, hydrated and refreshed.",
      },
      {
        name: "Glycerin",
        why: "Moisturizes & Softens",
        detail:
          "Helps draw moisture to the skin and helps maintain a smooth, comfortable feel.",
      },
      {
        name: "Vitamin E",
        why: "Conditions & Protects",
        detail:
          "Helps nourish and condition the skin while providing antioxidant support.",
      },
    ],
    specs: [
      { label: "Model Name", value: "Rebikon Hyaluronic Acid Face Wash" },
      { label: "Face Wash Type", value: "Gel" },
      { label: "Ideal For", value: "Men & Women" },
      { label: "Applied For", value: "Cleansing, Hydration & Refreshing" },
      { label: "Composition", value: "Hyaluronic Acid, Vitamin E, Glycerin" },
      { label: "Ingredient Type", value: "Synthetic" },
      { label: "Manufacturing Process", value: "Cruelty Free" },
      { label: "Prescription Required", value: "No" },
      { label: "Maximum Shelf Life", value: "24 months" },
      { label: "Special Features", value: "Hydrating & Refreshing" },
      { label: "Volume", value: "100 ml / 3.38 fl.oz." },
      { label: "SKU", value: "RE-FW-0111-26" },
      { label: "Made In", value: "India" },
    ],
    faqs: [
      {
        q: "Is this suitable for all skin types?",
        a: "Yes — Rebikon Hyaluronic Acid Face Wash is designed for all skin types and for both men and women.",
      },
      {
        q: "How often should I use it?",
        a: "Use twice daily — morning and night — as part of your everyday skincare routine.",
      },
      {
        q: "Will it dry out my skin?",
        a: "No. It is enriched with Hyaluronic Acid, Glycerin and Vitamin E to help cleanse while maintaining a fresh, hydrated feel.",
      },
      {
        q: "Is it cruelty free?",
        a: "Yes. The manufacturing process is cruelty free with no animal testing.",
      },
    ],
    buyUrl: "https://www.amazon.in/dp/B0HHWSQDDC",
    marketplaces: [
      {
        id: "amazon",
        label: "Amazon",
        url: "https://www.amazon.in/dp/B0HHWSQDDC?ref=cm_sw_r_cp_ud_dp_GCZKRADK8E3S8B3G7BF4&ref_=cm_sw_r_cp_ud_dp_GCZKRADK8E3S8B3G7BF4&social_share=cm_sw_r_cp_ud_dp_GCZKRADK8E3S8B3G7BF4",
      },
      {
        id: "flipkart",
        label: "Flipkart",
        url: "https://www.flipkart.com/rebikon-hyaluronic-acid-face-wash/p/itm53b56bb656c2f?pid=FCWHQXF8T7HGPXDF&lid=LSTFCWHQXF8T7HGPXDFOUCRAL&_refId=&_appId=WA",
      },
      {
        id: "meesho",
        label: "Meesho",
        url: "https://www.meesho.com/s/p/hx44o9?utm_source=s_w",
      },
    ],
  },
  {
    slug: "sunscreen",
    name: "Rebikon Daily Sunscreen",
    fullTitle:
      "ReBikon Sunscreen Lotion SPF 50+ PA+++ with Broad Spectrum UVA & UVB Protection, Water Resistant & Non-Greasy | 100 g",
    tagline: "SPF 50+ · PA+++ · Water Resistant",
    shortDescription:
      "ReBikon SPF 50+ PA+++ Sunscreen Lotion provides broad spectrum UVA & UVB protection in a water-resistant, non-greasy formula. Enriched with Aloe Vera Extract, Vitamin E, Glycerin and Shea Butter to help hydrate, protect and nourish the skin.",
    description:
      "ReBikon Sunscreen Lotion SPF 50+ PA+++ is formulated for daily sun protection with broad-spectrum UVA and UVB protection. Its formula contains Zinc Oxide, Titanium Dioxide, Octinoxate and Butyl Methoxydibenzoylmethane, along with Aloe Vera Extract, Vitamin E, Glycerin and Shea Butter. The sunscreen is designed to provide water-resistant, non-greasy sun protection while helping to hydrate, protect and nourish the skin. Apply generously 15 minutes before sun exposure. Reapply every 2 hours or after swimming or sweating to maintain effective sun protection.",
    price: 299,
    originalPrice: 499,
    benefit: "Light, non-greasy daily sun protection",
    volume: "100 g",
    sku: "RE-SS-0333-26",
    listingImage: "/products/sunscreen/listing.png",
    images: [
      "/products/sunscreen/01-product.jpg",
      "/products/sunscreen/02-broad-spectrum.jpg",
      "/products/sunscreen/03-water-resistant.jpg",
      "/products/sunscreen/04-filters.jpg",
      "/products/sunscreen/05-ingredients.jpg",
    ],
    highlights: [
      "DAILY SUN PROTECTION: SPF 50+ PA+++ sunscreen lotion helps protect skin from UVA and UVB exposure.",
      "WATER RESISTANT & NON-GREASY: Designed for comfortable everyday use with a non-greasy feel and water-resistant formula.",
    ],
    benefits: [
      "Daily sun protection — SPF 50+ PA+++ helps protect skin from UVA and UVB exposure",
      "Broad spectrum protection — formulated with Zinc Oxide, Titanium Dioxide, Octinoxate and Butyl Methoxydibenzoylmethane",
      "Water resistant & non-greasy — comfortable for everyday use",
      "With skin-caring ingredients — Aloe Vera Extract, Vitamin E, Glycerin and Shea Butter help hydrate and nourish",
      "Easy daily routine — apply 15 minutes before sun exposure; reapply every 2 hours or after swimming/sweating",
    ],
    howToUse: [
      "Apply — Apply the sunscreen generously and evenly over all exposed areas of the skin.",
      "Before Sun Exposure — Apply 15 minutes before sun exposure.",
      "Reapply — Reapply every 2 hours.",
      "After Swimming or Sweating — Reapply after swimming or sweating.",
    ],
    ingredients: [
      {
        name: "Zinc Oxide",
        why: "UVA & UVB Filter",
        detail:
          "A mineral sunscreen filter that helps protect skin from broad-spectrum sun exposure.",
      },
      {
        name: "Titanium Dioxide",
        why: "UV Protection",
        detail:
          "A mineral filter that supports broad-spectrum protection as part of the sunscreen system.",
      },
      {
        name: "Octinoxate",
        why: "UVB Protection",
        detail:
          "An organic UV filter that helps protect skin from UVB exposure.",
      },
      {
        name: "Avobenzone",
        why: "UVA Protection",
        detail:
          "Also known as Butyl Methoxydibenzoylmethane — helps protect skin from UVA rays.",
      },
      {
        name: "Aloe Vera Extract",
        why: "Soothes & Hydrates",
        detail:
          "Helps keep skin comfortable while supporting a hydrated feel.",
      },
      {
        name: "Vitamin E",
        why: "Nourishes & Conditions",
        detail:
          "Helps nourish and condition the skin as part of the formula.",
      },
      {
        name: "Glycerin",
        why: "Moisturizes",
        detail:
          "Helps draw moisture to the skin for a smoother, comfortable feel.",
      },
      {
        name: "Shea Butter",
        why: "Nourishes",
        detail:
          "Helps nourish the skin while supporting a soft, cared-for feel.",
      },
    ],
    specs: [
      { label: "Model Name", value: "ReBikon Sunscreen Lotion SPF 50+" },
      { label: "Sun Screen Type", value: "Lotion" },
      { label: "Ideal For", value: "Men & Women, Boys & Girls, Unisex" },
      { label: "Applied For", value: "Sun Protection / UVA & UVB Protection" },
      {
        label: "Active Ingredients",
        value: "Zinc Oxide, Titanium Dioxide, Octinoxate, Avobenzone",
      },
      {
        label: "Composition",
        value:
          "Aqua, Zinc Oxide, Titanium Dioxide, Octinoxate, Butyl Methoxydibenzoylmethane, Aloe Vera Extract, Vitamin E, Glycerin, Shea Butter, Cetyl Alcohol, Fragrance, Phenoxyethanol, Carbomer",
      },
      {
        label: "Ingredient Type",
        value: "Combination of Mineral & Organic UV Filters",
      },
      { label: "Manufacturing Process", value: "Cruelty Free" },
      { label: "Prescription Required", value: "No" },
      { label: "Maximum Shelf Life", value: "24 months" },
      { label: "Water Resistance Level", value: "Water Resistant" },
      {
        label: "Special Features",
        value:
          "SPF 50+ · PA+++ · Broad Spectrum UVA & UVB · Water Resistant · Non-Greasy · Hydrating & Nourishing",
      },
      { label: "Volume", value: "100 g" },
      { label: "SKU", value: "RE-SS-0333-26" },
      { label: "Made In", value: "India" },
    ],
    faqs: [
      {
        q: "What SPF and PA rating does this sunscreen have?",
        a: "ReBikon Sunscreen Lotion offers SPF 50+ with PA+++ protection for broad-spectrum UVA and UVB coverage.",
      },
      {
        q: "Is it water resistant and non-greasy?",
        a: "Yes. It is designed with a water-resistant, non-greasy formula for comfortable everyday use.",
      },
      {
        q: "How often should I reapply?",
        a: "Apply 15 minutes before sun exposure, then reapply every 2 hours and after swimming or sweating.",
      },
      {
        q: "Who can use this sunscreen?",
        a: "It is ideal for men and women, boys and girls — unisex daily sun protection.",
      },
      {
        q: "Is it cruelty free?",
        a: "Yes. The manufacturing process is cruelty free.",
      },
    ],
    buyUrl: "https://www.amazon.in/dp/B0HKZDLBGZ/",
    marketplaces: [
      {
        id: "amazon",
        label: "Amazon",
        url: "https://www.amazon.in/dp/B0HKZDLBGZ/",
      },
      {
        id: "flipkart",
        label: "Flipkart",
        url: "https://dl.flipkart.com/s/SWA4uEuuuN",
      },
      {
        id: "meesho",
        label: "Meesho",
        url: "https://www.meesho.com/s/p/i9s784?utm_source=s_w",
      },
    ],
  },
  {
    slug: "scrub",
    name: "Rebikon Apricot Scrub",
    fullTitle:
      "Rebikon Apricot Scrub 100 g | Gently Exfoliates, Smoothens & Refreshes Skin",
    tagline: "Gently Exfoliates · Smoothens · Refreshes",
    shortDescription:
      "Rebikon Apricot Scrub gently exfoliates, smoothens and refreshes skin. Formulated with Apricot Seed Powder, Cellulose/Jojoba Beads, Glycerin and Shea Butter. 100 g.",
    description:
      "Rebikon Apricot Scrub is a crea -based physical exfoliating scrub formulated with Prunus Armeniaca (Apricot) Seed Powder, Cellulose/Jojoba Beads, Glycerin and Shea Butter. It gently exfoliates the skin to help remove surface impurities and dead skin buildup while helping leave the skin feeling smooth, soft and refreshed. The formula combines exfoliating ingredients with Glycerin and Shea Butter for a comfortable, skin-conditioning feel during and after exfoliation. Apply to clean, damp skin and gently massage in circular motions for 1–2 minutes, avoiding the eye area. Rinse thoroughly with water. Use 2–3 times a week for a smooth and refreshed skin feel.",
    price: 199,
    originalPrice: 249,
    benefit: "Gently exfoliates, smoothens and refreshes skin",
    volume: "100 g",
    sku: "RE-SC-0222-26",
    listingImage: "/products/scrub/listing.png",
    images: [
      "/products/scrub/01-product.jpg",
      "/products/scrub/02-benefits.jpg",
      "/products/scrub/03-smooth.jpg",
      "/products/scrub/04-ingredients.jpg",
      "/products/scrub/05-texture.jpg",
      "/products/scrub/06-how-to-use.jpg",
    ],
    highlights: [
      "GENTLE EXFOLIATION: Formulated with Apricot Seed Powder and Cellulose/Jojoba Beads to gently exfoliate and help remove surface impurities and dead skin buildup.",
      "SMOOTH & REFRESHED SKIN: Helps leave skin feeling smoother, refreshed and clean after exfoliation.",
      "SKIN CONDITIONING FORMULA: Formulated with Glycerin and Shea Butter for a comfortable, moisturising feel.",
      "CREAM BASED SCRUB: A cream based physical exfoliating scrub for a comfortable skincare experience.",
      "REGULAR ROUTINE: Suitable for use 2–3 times a week as part of your regular skincare routine.",
    ],
    benefits: [
      "Gentle exfoliation with Apricot Seed Powder and Cellulose/Jojoba Beads to help remove surface impurities and dead skin buildup",
      "Smooth and refreshed skin helps leave skin feeling smoother, refreshed and clean after use",
      "Skin-conditioning formula with Glycerin and Shea Butter for a comfortable, moisturising feel",
      "Cream based physical scrub designed for a comfortable and refreshing skincare routine",
      "Easy weekly routine - use 2–3 times a week for a smooth and refreshed skin feel",
    ],
    howToUse: [
      "Apply — Apply a small amount to clean, damp skin.",
      "Massage — Gently massage in circular motions for 1–2 minutes, avoiding the eye area.",
      "Rinse — Rinse thoroughly with water.",
      "Repeat — Use 2–3 times a week as part of your regular skincare routine.",
    ],
    ingredients: [
      {
        name: "Apricot Seed Powder",
        why: "Gentle physical exfoliation",
        detail:
          "Provides physical exfoliation to help remove surface impurities and dead skin buildup.",
      },
      {
        name: "Cellulose / Jojoba Beads",
        why: "Exfoliates during massage",
        detail: "Helps gently exfoliate the skin during massage.",
      },
      {
        name: "Glycerin",
        why: "Moisturising feel",
        detail: "Helps provide a moisturising and comfortable skin feel.",
      },
      {
        name: "Shea Butter",
        why: "Conditions the skin",
        detail: "Helps condition the skin and provide a soft, comfortable feel.",
      },
    ],
    specs: [
      { label: "Model Name", value: "Rebikon Apricot Scrub 100 g" },
      { label: "Item Type", value: "Apricot Scrub" },
      { label: "Scrub Type", value: "Physical Exfoliating Scrub" },
      { label: "Ingredient Type", value: "Cosmetic, Cream Based" },
      { label: "Ideal For", value: "Men & Women, Boys & Girls, Unisex" },
      {
        label: "Applied For",
        value: "Exfoliation, Smoothing & Refreshing",
      },
      { label: "Active Ingredients", value: "Jojoba Beads" },
      {
        label: "Composition",
        value:
          "Aqua (Demineralised Water), Disodium EDTA, Prunus Armeniaca (Apricot) Seed Powder, Cellulose/Jojoba Beads, Glycerin, Carbomer 940, Cetostearyl Alcohol, Glyceryl Monostearate (SE), Emulsifying Wax, Shea Butter, Triethanolamine (99%), Phenoxyethanol & Ethylhexylglycerin, Fragrance (Perfume).",
      },
      { label: "Manufacturing Process", value: "Cruelty Free" },
      { label: "Prescription Required", value: "No" },
      { label: "Maximum Shelf Life", value: "24 months" },
      {
        label: "Special Features",
        value:
          "Apricot Seed Powder, Jojoba Beads, Glycerin, Shea Butter, Gentle Exfoliation",
      },
      { label: "Net Quantity", value: "100 g" },
      { label: "SKU", value: "RE-SC-0222-26" },
      { label: "Made In", value: "India" },
    ],
    faqs: [
      {
        q: "How often should I use it?",
        a: "Use 2–3 times a week as part of your regular skincare routine.",
      },
      {
        q: "Who is it suitable for?",
        a: "Rebikon Apricot Scrub is suitable for men and women, boys and girls — unisex, for regular skincare use.",
      },
      {
        q: "How do I use it?",
        a: "Apply a small amount to clean, damp skin. Gently massage in circular motions for 1–2 minutes, avoiding the eye area. Rinse thoroughly with water.",
      },
      {
        q: "Is it cruelty free?",
        a: "Yes. The manufacturing process is cruelty free.",
      },
    ],
    buyUrl: "https://amzn.in/d/0hpOi1yM",
    marketplaces: [
      {
        id: "amazon",
        label: "Amazon",
        url: "https://amzn.in/d/0hpOi1yM",
      },
      {
        id: "flipkart",
        label: "Flipkart",
        url: "https://dl.flipkart.com/s/0Hp1QfNNNN",
      },
      {
        id: "meesho",
        label: "Meesho",
        url: "https://www.meesho.com/s/p/iahs31?utm_source=s_w",
      },
    ],
  },
  {
    slug: "moisturiser",
    name: "Rebikon Ultra Soft Moisturising Cream",
    fullTitle:
      "Rebikon Ultra Soft Moisturising Cream 100 g with Aloe Vera, Coconut Oil & Vitamin E – Hydrates, Nourishes & Softens Skin",
    tagline: "Hydrates · Nourishes · Softens",
    shortDescription:
      "Rebikon Ultra Soft Moisturising Cream with Aloe Vera Extract, Coconut Oil and Vitamin E. A rich, smooth cream for soft, comfortable skin. 100 g.",
    description:
      "Rebikon Ultra Soft Moisturising Cream is a hydrating and nourishing moisturising cream formulated with Aloe Vera Extract, Coconut Oil and Vitamin E. It also contains Glycerin, Jojoba Oil and Light Liquid Paraffin to help maintain skin moisture and keep the skin feeling soft, smooth and comfortable. Its rich, smooth and creamy texture spreads easily onto the skin, making it suitable for everyday moisturising and skincare. Designed for all skin types, it can be used as part of your regular morning and night skincare routine. Apply a small amount to clean skin and gently massage until fully absorbed. Use daily for comfortable moisturising care.",
    price: 349,
    originalPrice: 699,
    benefit: "Hydrates, nourishes and softens for everyday comfortable skin",
    volume: "100 g",
    sku: "RE-MC-0444-26",
    listingImage: "/products/moisturiser/listing.png",
    images: [
      "/products/moisturiser/01-product.jpg",
      "/products/moisturiser/02-nature.jpg",
      "/products/moisturiser/03-benefits.jpg",
      "/products/moisturiser/04-texture.jpg",
      "/products/moisturiser/05-ingredients.jpg",
      "/products/moisturiser/06-how-to-use.jpg",
      "/products/moisturiser/07-natural-care.jpg",
    ],
    highlights: [
      "ALOE VERA GOODNESS: Enriched with Aloe Vera Extract to help keep skin feeling comfortable and moisturised.",
      "COCONUT OIL & VITAMIN E: Formulated with Coconut Oil and Vitamin E to nourish and condition the skin.",
      "MOISTURE-CARE FORMULA: Contains Glycerin, Jojoba Oil and Light Liquid Paraffin to help maintain skin moisture.",
      "CREAMY & SMOOTH TEXTURE: A rich, smooth cream texture that spreads easily for everyday moisturising.",
      "DAILY SKINCARE: Suitable for all skin types. Use morning and night as part of your regular routine.",
    ],
    benefits: [
      "Hydrates and nourishes skin with Aloe Vera Extract, Coconut Oil and Vitamin E",
      "Helps maintain skin moisture with Glycerin, Jojoba Oil and Light Liquid Paraffin",
      "Softens and smoothens for a comfortable everyday skin feel",
      "Creamy, easy-to-spread texture for morning and night use",
      "Suitable for daily use and all skin types",
    ],
    howToUse: [
      "Apply — Take a small amount and apply to clean skin.",
      "Massage — Gently massage until fully absorbed.",
      "Morning & Night — Use in the morning and at night.",
      "Use Daily — Use daily as part of your regular skincare routine.",
    ],
    ingredients: [
      {
        name: "Aloe Vera Extract",
        why: "Comfortable & moisturised feel",
        detail:
          "Helps keep skin feeling comfortable and moisturised as part of daily skincare.",
      },
      {
        name: "Coconut Oil",
        why: "Nourishes & softens",
        detail:
          "Helps nourish and condition the skin, leaving it feeling soft and smooth.",
      },
      {
        name: "Vitamin E",
        why: "Conditions the skin",
        detail: "Helps nourish and condition the skin as part of everyday moisturising care.",
      },
      {
        name: "Glycerin",
        why: "Maintains moisture",
        detail: "Helps maintain skin moisture and a comfortable skin feel.",
      },
      {
        name: "Jojoba Oil",
        why: "Nourishing care",
        detail: "Helps provide nourishing and moisturising care.",
      },
      {
        name: "Light Liquid Paraffin",
        why: "Supports softness",
        detail:
          "Helps support the moisturising formula and maintain skin softness.",
      },
    ],
    specs: [
      { label: "Model Name", value: "Rebikon Ultra Soft Moisturising Cream 100 g" },
      { label: "Item Type", value: "Moisturising Cream" },
      { label: "Moisturising Type", value: "Hydrating & Nourishing" },
      { label: "Item Form", value: "Cream" },
      { label: "Ingredient Type", value: "Herbal & Synthetic" },
      { label: "Ideal For", value: "Men & Women, Boys & Girls, Unisex" },
      {
        label: "Applied For",
        value: "Moisturising, Hydration, Nourishment & Skin Softening",
      },
      {
        label: "Composition",
        value:
          "Aqua, Glycerin, Light Liquid Paraffin, Glycerol Monostearate, Stearic Acid, Cetyl Alcohol, Aloe Vera Extract, Coconut Oil, Jojoba Oil, Vitamin E, EDTA, Perfume.",
      },
      { label: "Manufacturing Process", value: "Cruelty Free" },
      { label: "Prescription Required", value: "No" },
      { label: "Maximum Shelf Life", value: "24 months" },
      {
        label: "Special Features",
        value:
          "Aloe Vera Extract, Coconut Oil, Vitamin E, Hydrating & Nourishing Formula",
      },
      { label: "Net Quantity", value: "100 g" },
      { label: "SKU", value: "RE-MC-0444-26" },
      { label: "Made In", value: "India" },
    ],
    faqs: [
      {
        q: "How often should I use it?",
        a: "Use daily — morning and night — as part of your regular skincare routine.",
      },
      {
        q: "Is it suitable for all skin types?",
        a: "Yes. Rebikon Ultra Soft Moisturising Cream is suitable for all skin types and for both men and women.",
      },
      {
        q: "How do I use it?",
        a: "Take a small amount and apply to clean skin. Gently massage until fully absorbed. Use in the morning and at night.",
      },
      {
        q: "Is it cruelty free?",
        a: "Yes. The manufacturing process is cruelty free.",
      },
    ],
    buyUrl: "https://www.amazon.in/Moisturising-Rebikon-Ultra-Coconut-Vitamin/dp/B0HNSJBC2P",
    marketplaces: [
      {
        id: "amazon",
        label: "Amazon",
        url: "https://www.amazon.in/Moisturising-Rebikon-Ultra-Coconut-Vitamin/dp/B0HNSJBC2P",
      },
    ],
  },
];

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export type Testimonial = {
  name: string;
  city: string;
  rating: number;
  quote: string;
  /** Product slug this review belongs to */
  product: "facewash" | "sunscreen" | "scrub" | "moisturiser";
};

export const testimonials: Testimonial[] = [
  // Face Wash
  {
    product: "facewash",
    name: "Keyur B.",
    city: "Ahmedabad",
    rating: 5,
    quote:
      "Amazing product! My face feels so fresh, clean, and much better after every wash. Highly recommended! Everyone must try it at least once.",
  },
  {
    product: "facewash",
    name: "Amisha P.",
    city: "Ahmedabad",
    rating: 5,
    quote:
      "Really good face wash! It cleans the skin well without making it dry or tight. The skin feels fresh, soft, and clean after every use. Good product for daily use. Highly recommended!",
  },
  {
    product: "facewash",
    name: "Sunil T.",
    city: "Ahmedabad",
    rating: 5,
    quote:
      "Very happy with this purchase! The product feels gentle on my skin and leaves my face looking and feeling fresh.",
  },
  {
    product: "facewash",
    name: "Kavya R.",
    city: "Hyderabad",
    rating: 5,
    quote:
      "Rebikon Face Wash keeps my skin soft and fresh. Hydration without the tight feel.",
  },
  {
    product: "facewash",
    name: "Riya D.",
    city: "Indore",
    rating: 5,
    quote:
      "Gentle cleanser for morning and night. My skin looks fresher after a week.",
  },
  {
    product: "facewash",
    name: "Neel J.",
    city: "Surat",
    rating: 5,
    quote:
      "Finally a local brand that keeps it simple. Skin feels comfortable all day after washing.",
  },
  {
    product: "facewash",
    name: "Ananya M.",
    city: "Mumbai",
    rating: 5,
    quote:
      "The facewash doesn't leave my skin tight. Finally a clean wash I'll actually stick to.",
  },
  {
    product: "facewash",
    name: "Sneha P.",
    city: "Chennai",
    rating: 5,
    quote:
      "Love buying Rebikon Face Wash online. Quality feels premium and results are consistent.",
  },
  // Sunscreen
  {
    product: "sunscreen",
    name: "Priya S.",
    city: "Delhi",
    rating: 5,
    quote: "Sunscreen feels light enough for daily wear. No white cast drama.",
  },
  {
    product: "sunscreen",
    name: "Aarav N.",
    city: "Ahmedabad",
    rating: 5,
    quote:
      "SPF 50+ sunscreen is non-greasy and perfect for office days. Reapply is easy.",
  },
  {
    product: "sunscreen",
    name: "Devansh L.",
    city: "Jaipur",
    rating: 4,
    quote:
      "Water-resistant sunscreen works well outdoors. No sticky finish after application.",
  },
  {
    product: "sunscreen",
    name: "Harsh M.",
    city: "Nagpur",
    rating: 4,
    quote:
      "Good everyday SPF. Layers well and doesn't leave a white cast on my skin.",
  },
  {
    product: "sunscreen",
    name: "Isha V.",
    city: "Kolkata",
    rating: 5,
    quote:
      "Comfortable daily sunscreen with PA+++. Skin stays protected without heaviness.",
  },
  {
    product: "sunscreen",
    name: "Meera T.",
    city: "Pune",
    rating: 5,
    quote:
      "Non-greasy SPF for everyday use. Perfect after face wash in my morning routine.",
  },
  {
    product: "sunscreen",
    name: "Karan S.",
    city: "Bengaluru",
    rating: 5,
    quote:
      "Broad spectrum protection that feels light. Great for commuting and outdoor work.",
  },
  {
    product: "sunscreen",
    name: "Diya R.",
    city: "Lucknow",
    rating: 5,
    quote:
      "Finally a sunscreen that doesn't feel sticky. SPF 50+ with a soft finish.",
  },
  // Scrub
  {
    product: "scrub",
    name: "Pooja M.",
    city: "Vadodara",
    rating: 5,
    quote:
      "Cream is thick and the beads are small, so it doesn't scratch. I use it twice a week. Face feels smoother after washing, not tight.",
  },
  {
    product: "scrub",
    name: "Rahul D.",
    city: "Rajkot",
    rating: 4,
    quote:
      "Smell is mild apricot, not too much. If I rub hard near the nose it feels a bit rough, so I keep it light. Otherwise ok for weekly use.",
  },
  {
    product: "scrub",
    name: "Nidhi S.",
    city: "Surat",
    rating: 5,
    quote:
      "100g jar lasts. I put a little on damp skin, massage about a minute, rinse. Cheeks feel soft. My mom also started using it.",
  },
  {
    product: "scrub",
    name: "Amit P.",
    city: "Ahmedabad",
    rating: 5,
    quote:
      "Better than the grainy scrubs I used before. This one is creamy. Skin looks a bit clearer after 2 weeks, nothing dramatic but I can see the difference.",
  },
  {
    product: "scrub",
    name: "Hetal R.",
    city: "Bhavnagar",
    rating: 4,
    quote:
      "I do Sunday and Wednesday only. Avoid eyes like it says. Face feels clean and a little fresh. Jar lid is tight, which is good.",
  },
  // Moisturiser
  {
    product: "moisturiser",
    name: "Kinjal S.",
    city: "Ahmedabad",
    rating: 5,
    quote:
      "Cream is thick but not sticky. I put a little at night after face wash. Skin feels soft in the morning, no tight feel.",
  },
  {
    product: "moisturiser",
    name: "Manav P.",
    city: "Surat",
    rating: 4,
    quote:
      "Smell is mild. Spreads easily. I use it morning and night. Works fine under sunscreen too, no pilling.",
  },
  {
    product: "moisturiser",
    name: "Rupal D.",
    city: "Vadodara",
    rating: 5,
    quote:
      "100g jar is decent size. My cheeks were dry in winter — this helps. Not greasy if I use a small amount.",
  },
  {
    product: "moisturiser",
    name: "Jayesh T.",
    city: "Rajkot",
    rating: 5,
    quote:
      "Simple cream, no complicated steps. Apply, massage, done. Skin feels comfortable the whole day.",
  },
];

export function getProductReviews(slug: string) {
  return testimonials.filter((t) => t.product === slug);
}

export const ingredients = [
  {
    name: "Aloe Vera",
    description: "Soothes & hydrates for comfortable, calm looking skin.",
  },
  {
    name: "Vitamin C",
    description: "Brightens dullness and supports a more even glow.",
  },
  {
    name: "Niacinamide",
    description: "Helps even tone and refine the look of pores.",
  },
  {
    name: "Oat Extract",
    description: "Calms sensitive skin and supports everyday comfort.",
  },
];

/** Shared contact + canonical host settings (see `src/lib/site.ts`). */
export const site = {
  name: siteConfig.name,
  tagline: siteConfig.tagline,
  email: siteConfig.email,
  phone: siteConfig.phone,
  whatsapp: siteConfig.whatsapp,
  instagram: siteConfig.instagram,
  url: siteConfig.url,
};
