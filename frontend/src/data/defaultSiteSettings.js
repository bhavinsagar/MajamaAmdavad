export const DEFAULT_SITE_SETTINGS = {
  brandName: "Majama Ahmedabad",
  logoUrl: "",

  topStrip: {
    enabled: true,
    text: "5000+ Happy 😊 Customers",
  },

  announcement: {
    enabled: true,
    items: [
      "ફક્ત અમદાવાદીઓ માટે જ",
      "Free Delivery on All Orders",
      "Cash on Delivery (COD) Available",
    ],
  },

  ticker: {
    enabled: true,
    text: "અમદાવાદ & ગાંધીનગર માટે COD ઉપલબ્ધ | સમગ્ર ગુજરાત માટે Only Prepaid સર્વિસ છે - Order 🛒 માટે :- +91 73592 66824",
  },

  hero: {
    enabled: true,
    showRating: true,
    ratingText: "",
    showHappyCustomers: true,
    showDots: true,
    happyCustomersText: "5000+ happy customers",
    defaultEyebrow: "TRUSTED QUALITY · OPEN-BOX COD",
    selectedSlugs: [],
    slides: {
      facewash: {
        enabled: true,
        videoUrl: "",
        eyebrow: "PARABEN-FREE · CRUELTY-FREE · MADE IN INDIA",
        headlineLine1: "Care only",
        headlineLine2: "what is pure.",
        sub: "Hyaluronic Acid Face Wash, SPF 50+ Sunscreen, Apricot Scrub and Moisturising Cream crafted for everyday Indian skin.",
        primaryLabel: "Shop skincare",
      },
      sunscreen: {
        enabled: true,
        videoUrl: "",
        eyebrow: "SPF 50+ · PA+++ · WATER RESISTANT",
        headlineLine1: "Daily shield,",
        headlineLine2: "light as air.",
        sub: "Broad-spectrum UVA & UVB protection with Aloe Vera, Vitamin E and Shea Butter in a non-greasy daily lotion.",
        primaryLabel: "Shop sunscreen",
      },
      scrub: {
        enabled: true,
        videoUrl: "",
        eyebrow: "GENTLE EXFOLIATION · CREAM BASED · MADE IN INDIA",
        headlineLine1: "Smooth glow,",
        headlineLine2: "naturally done.",
        sub: "Apricot Seed Powder with Glycerin and Shea Butter gently lifts dull surface buildup for soft, refreshed skin.",
        primaryLabel: "Shop scrub",
      },
      moisturiser: {
        enabled: true,
        videoUrl: "",
        eyebrow: "ALOE VERA · COCONUT OIL · VITAMIN E",
        headlineLine1: "Deep softness,",
        headlineLine2: "every day.",
        sub: "A rich, smooth moisturising cream that keeps skin hydrated, nourished and comfortable morning to night.",
        primaryLabel: "Shop moisturiser",
      },
    },
  },

  trustBar: {
    enabled: true,
    items: [
      { label: "Natural Ingredients", icon: "leaf" },
      { label: "No Parabens / Sulfates", icon: "shield" },
      { label: "Cruelty-Free", icon: "heart" },
    ],
  },

  specials: {
    enabled: false,
    eyebrow: "Trending Now",
    title: "Nowdays Special",
    subtitle: "Our best-selling skincare picks customers are loving the most right now.",
    linkText: "Shop all specials →",
  },

  todaySpecial: {
    enabled: true,
    title: "#Today's Special",
    productSlug: "",
    productSlugs: [],
    buttonText: "Order Now - Cash on Delivery",
  },

  weekSpecial: {
    enabled: true,
    title: "#This Week Special",
    productSlug: "",
    productSlugs: [],
    buttonText: "Order Now - Cash on Delivery",
  },

  monthSpecial: {
    enabled: true,
    title: "#This Month's Special",
    productSlug: "",
    productSlugs: [],
    buttonText: "Order Now - Cash on Delivery",
  },

  bestsellers: {
    enabled: true,
    eyebrow: "Shop Now",
    title: "Our Bestsellers",
    subtitle: "",
    linkText: "View all products →",
    productSlugs: [],
  },

  newArrival: {
    enabled: false,
    title: "New Arrival",
    subtitle: "",
    linkText: "View all →",
    productSlugs: [],
    videoReels: [],
  },

  bottomVideos: {
    enabled: false,
    eyebrow: "",
    title: "",
    subtitle: "",
    reels: [],
  },

  story: {
    enabled: true,
    eyebrow: "Our Story",
    title: "Why We Started This",
    copy: "It began with a simple idea — skincare shouldn't be complicated. We create honest formulas with ingredients you can actually pronounce, made for real skin, real routines, and real people.",
    buttonText: "Read Our Story →",
    buttonLink: "/about",
  },

  routine: {
    enabled: true,
    eyebrow: "Routine",
    title: "Build Your Routine",
    steps: [
      { step: "01", title: "Cleanse", detail: "Start with the Face Wash" },
      { step: "02", title: "Exfoliate", detail: "Use the Scrub 2–3x a week" },
      { step: "03", title: "Protect", detail: "Apply Sunscreen daily" },
      { step: "04", title: "Hydrate", detail: "Finish with Moisturising Cream" },
    ],
  },

  reviewsSection: {
    enabled: true,
    eyebrow: "Reviews",
    title: "Loved by Our Customers",
  },

  customReviews: null,

  // Master switch: only when ON do Rating buttons & review.html activate!
  ratingSystemEnabled: false,

  // Customer-submitted 1-time order reviews (approved: true shows on site!)
  submittedReviews: [],

  // Editable text labels for the standalone customer rating page (/review.html)
  reviewPage: {
    showOnTracking: true,
    showInDelivery: true,
    headerTitle: "Rate & Review",
    headerSubtitle: "Verified Customer Feedback",
    cardTitle: "⭐ Rate Your Delivered Order",
    cardSubtitle:
      "Enter your Order Number and Mobile Number to leave a 1-time rating with photos.",
    findButtonText: "Find My Order →",
    backButtonText: "← Back to Store",
    submitButtonText: "Submit Rating ★",
    alreadyRatedText:
      "✓ Thank you! You already rated this product. It will appear on the website after Admin approval.",
  },

  ingredientsSection: {
    enabled: true,
    eyebrow: "Formulas",
    title: "What's Inside Matters",
    items: null,
  },

  cta: {
    enabled: true,
    eyebrow: "Simple Skincare",
    title: "Ready for honest, everyday care?",
    subtitle:
      "Add your essentials to cart or use Buy Now for fast Cash on Delivery checkout.",
    primaryBtnText: "Shop Products →",
    primaryBtnLink: "/products",
    secondaryBtnText: "Contact Us",
    secondaryBtnLink: "/contact",
    cards: [
      {
        title: "Made in India",
        text: "Proudly crafted for everyday Indian skin.",
      },
      {
        title: "Easy Direct Checkout",
        text: "Pay via Cash on Delivery (COD), UPI, Card, or Net Banking.",
      },
      {
        title: "We're here to help",
        text: "Reach us anytime for product or bulk questions.",
      },
    ],
  },

  productsPage: {
    eyebrow: "Shop",
    title: "Our Products",
    subtitle:
      "Simple, effective essentials for your everyday routine — browse by category.",
  },

  categories: [
    "Face Wash",
    "Sunscreen",
    "Scrub",
    "Moisturiser",
    "Gadgets",
  ],

  productCategories: {
    facewash: "Face Wash",
    sunscreen: "Sunscreen",
    scrub: "Scrub",
    moisturiser: "Moisturiser",
  },

  // Optional video URL per product slug (YouTube/Shorts/.mp4/.webm or small uploaded video)
  productVideos: {},

  // Groups of linked catalog variants (same product in multiple colors/sizes)
  // Shape: [{ id, name, variants: [{ slug, color, colorHex, size }] }]
  catalogGroups: [],

  // Delivery partners (multiple delivery boys with assigned PIN codes & areas)
  // Shape: [{ id, name, phone, pincodes: string[], areas: string[], active: boolean, createdAt }]
  deliveryPartners: [],

  // Order to delivery partner assignments: { [orderNumber]: { partnerId, assignedAt } }
  orderAssignments: {},

  // Delivery boy cash/online collection records: { [orderNumber]: { method: "cash" | "online", amount, collectedAt, partnerId? } }
  deliveryPayments: {},

  // Safely archived / deleted order history numbers & secret delete security code
  deletedOrderNumbers: [],
  orderDeleteCode: "1234",
  orderDeleteCodeCustomized: false,

  productPageLabels: {
    highlightStyle: "check",
    benefitsEyebrow: "Why You'll Love It",
    benefitsTitle: "Key Benefits",
    ingredientsEyebrow: "What's Inside",
    ingredientsTitle: "Key Ingredients",
    howToUseEyebrow: "Your Ritual",
    howToUseTitle: "How to Use",
    descriptionTitle: "Product Description",
    specsTitle: "Specifications",
    reviewsEyebrow: "Reviews",
    reviewsTitle: "What Our Customers Say",
  },

  productPageOverrides: {},

  checkoutPage: {
    eyebrow: "Secure Checkout",
    title: "Checkout",
    subtitle:
      "Complete your delivery details and confirm your Cash on Delivery (COD) order.",
    contactHeading: "1. Contact Details",
    fullNameLabel: "Full Name",
    fullNamePlaceholder: "Enter your full name",
    showEmail: true,
    emailRequired: false,
    emailLabel: "Email Address (Optional)",
    emailPlaceholder: "you@example.com (optional)",
    phoneLabel: "Mobile Number (10 digits) *",
    phonePlaceholder: "9876543210",
    addressHeading: "2. Shipping Address",
    streetLabel: "House / Flat No., Building, Street",
    streetPlaceholder: "12, Green Park Residency, CG Road",
    showLandmark: true,
    landmarkLabel: "Landmark / Area (Optional)",
    landmarkPlaceholder: "Near Navrangpura Circle",
    cityLabel: "City",
    cityPlaceholder: "Ahmedabad",
    stateLabel: "State",
    allowedStates: ["Gujarat"],
    pincodeLabel: "PIN Code (6 digits) *",
    pincodePlaceholder: "380009",
    showNotes: true,
    notesLabel: "Order / Delivery Notes (Optional)",
    notesPlaceholder: "Call before delivery, leave with security, etc.",
    paymentHeading: "3. Payment Method",
    showDemoBadge: false,
    codEnabled: true,
    codTitle: "Cash on Delivery (COD)",
    codFeeText: "₹0 Fee",
    codDesc: "Pay in cash or UPI when your order is delivered to your doorstep.",
    onlineEnabled: false,
    onlineTitle: "Online Payment (UPI / Card / Net Banking)",
    onlineBadgeText: "Instant Confirmation",
    onlineDesc: "Fast and secure prepaid checkout.",
    summaryHeading: "Order Summary",
    codButtonPrefix: "Place COD Order",
    onlineButtonPrefix: "Pay",
    showTopTrustBox: true,
    topBannerText: "એક વખત Order કરો સાહેબ ,અમારી સર્વિસ ના ચાહક બની જશો. 💯",
    topBannerSubtext: "5000 થી પણ વધુ અમદાવાદીઓનો Trust 🙏",
    showCountdownTimer: true,
    countdownTitle: "Hurry! sale ends in",
    countdownMinutes: 10,
    buttonTrustText: "5000 થી પણ વધુ અમદાવાદીઓનો Trust 🙏",
    estimatedDeliveryText: "3–5 business days",
    codThankYouText: "Thank you for choosing our Majama Amdavad!",
  },

  footer: {
    enabled: true,
    tagline: "Everyday essentials. Free delivery & Cash on Delivery.",
    addressTitle: "Our Shop Address",
    address: "",
    email: "",
    phone: "+91 73592 66824",
    whatsapp: "",
    instagram: "",
    facebook: "",
    youtube: "",
    showSubscribe: true,
    subscribePlaceholder: "Enter email for product catalog & offers...",
    subscribeButtonText: "Subscribe →",
    showBottomLinks: true,
    copyrightText: "© 2026 Majama Ahmedabad. All rights reserved.",
    showMadeInIndia: false,
    madeInIndiaText: "",
  },

  aboutPage: {
    eyebrow: "About Majama Amdavad",
    title: "More Than Products. It's a Promise.",
    subtitle: "Simple, honest, everyday essentials made for real homes and real routines.",
    storyP1: "",
    storyP2: "",
    quote: "",
    quoteAuthor: "",
    missionEyebrow: "Our Mission",
    missionTitle: "Quality That Keeps Its Word",
    missionCopy: "",
    founderTitle: "Meet Majama Amdavad",
    founderSubtitle: "",
  },

  contactPage: {
    showHero: true,
    showForm: true,
    showInfo: true,
    showSocial: true,
    showBulkBox: true,
    eyebrow: "Contact",
    title: "Get In Touch",
    subtitle:
      "Product questions, order support, or bulk inquiries — send us a message and we'll help you next.",
    email: "",
    phone: "",
    address: "",
    hours: "Mon–Sat, 10:00 AM – 6:00 PM IST",
    formEyebrow: "General Inquiry",
    formTitle: "How can we help?",
    formSubtitle: "Questions about products, orders, or bulk inquiries.",
    bulkEyebrow: "Bulk Orders",
    bulkText: "",
  },

  privacyPage: {
    eyebrow: "Legal",
    title: "Privacy Policy",
    subtitle: "Last Updated: December 26, 2026",
    sections: null,
  },

  termsPage: {
    eyebrow: "Legal",
    title: "Terms & Conditions",
    subtitle: "Last Updated: December 26, 2026",
    sections: null,
  },
};

export function mergeSiteSettings(saved) {
  if (!saved || typeof saved !== "object") {
    return structuredClone(DEFAULT_SITE_SETTINGS);
  }
  const merged = structuredClone(DEFAULT_SITE_SETTINGS);

  for (const key of Object.keys(DEFAULT_SITE_SETTINGS)) {
    const defVal = DEFAULT_SITE_SETTINGS[key];
    const savedVal = saved[key];
    if (savedVal === undefined) continue;

    if (
      defVal &&
      typeof defVal === "object" &&
      !Array.isArray(defVal) &&
      savedVal &&
      typeof savedVal === "object" &&
      !Array.isArray(savedVal)
    ) {
      merged[key] = { ...defVal, ...savedVal };
      if (key === "hero" && savedVal.slides && typeof savedVal.slides === "object") {
        merged.hero.slides = { ...defVal.slides, ...savedVal.slides };
      }
    } else {
      merged[key] = savedVal;
    }
  }

  for (const key of Object.keys(saved)) {
    if (merged[key] === undefined && saved[key] !== undefined) {
      merged[key] = saved[key];
    }
  }
  return merged;
}
