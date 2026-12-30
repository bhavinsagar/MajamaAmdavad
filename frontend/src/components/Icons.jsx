export function LeafIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M5 19C5 11 11 5 19 5C19 13 13 19 5 19Z" />
      <path d="M5 19C5 19 9 15 12 12" />
    </svg>
  );
}

export function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 3L20 7V12C20 16.5 16.5 20.2 12 21C7.5 20.2 4 16.5 4 12V7L12 3Z" />
      <path d="M9 12L11 14L15 10" />
    </svg>
  );
}

export function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 20S4 14.5 4 9.5C4 7 6 5 8.5 5C10.1 5 11.4 5.8 12 7C12.6 5.8 13.9 5 15.5 5C18 5 20 7 20 9.5C20 14.5 12 20 12 20Z" />
    </svg>
  );
}

export function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 21C12 21 5 14.5 5 9.5C5 5.9 8 3 12 3C16 3 19 5.9 19 9.5C19 14.5 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}

export function TargetIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CycleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 12a8 8 0 0 1 14.5-5.5" />
      <path d="M20 12a8 8 0 0 1-14.5 5.5" />
      <path d="M18 4.5V8h-3.5" />
      <path d="M6 19.5V16H9.5" />
    </svg>
  );
}

export function SparkleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M12 1.5L13.8 9.2L21.5 11L13.8 12.8L12 20.5L10.2 12.8L2.5 11L10.2 9.2L12 1.5Z" />
    </svg>
  );
}

export function SearchIcon({ size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.8-3.8" strokeLinecap="round" />
    </svg>
  );
}

export function TruckIcon({ size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M2 7h11v9H2z" strokeLinejoin="round" />
      <path d="M13 10h4l3 3v3h-7v-6z" strokeLinejoin="round" />
      <circle cx="6.5" cy="17.5" r="1.8" />
      <circle cx="16.5" cy="17.5" r="1.8" />
    </svg>
  );
}

export function BagIcon({ size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M6 7h12l1 13H5L6 7Z" strokeLinejoin="round" />
      <path d="M9 7a3 3 0 0 1 6 0" strokeLinecap="round" />
    </svg>
  );
}

export function UserIcon({ size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" strokeLinecap="round" />
    </svg>
  );
}

export function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

export function WhatsAppIcon({ size = 16 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.15 6.4 2.15 11.84c0 1.97.52 3.88 1.5 5.56L2 22l4.76-1.55a9.9 9.9 0 0 0 5.28 1.52h.01c5.46 0 9.89-4.4 9.89-9.84C21.94 6.4 17.5 2 12.04 2Zm5.77 13.93c-.24.68-1.4 1.24-1.93 1.32-.5.07-1.12.1-1.81-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.78-4.17-4.93-4.36-.14-.2-1.18-1.57-1.18-3 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36h.55c.17 0 .41-.06.64.49.24.57.82 1.99.89 2.13.07.14.12.31.02.5-.1.2-.15.32-.3.49-.14.17-.3.38-.43.51-.14.14-.29.29-.12.56.17.28.74 1.22 1.59 1.97 1.09.97 2.01 1.27 2.3 1.41.28.14.45.12.61-.07.17-.2.72-.84.91-1.13.19-.28.38-.24.64-.14.26.1 1.66.78 1.95.92.28.14.47.21.54.33.07.12.07.68-.17 1.36Z" />
    </svg>
  );
}

export function EmailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.7" />
      <path d="M6 12h.01M18 12h.01" strokeLinecap="round" />
    </svg>
  );
}

export function CheckCircleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.2l2.3 2.3 4.7-4.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.8-5.4 2.8 1-6L3.2 9.4l6.1-.9L12 3Z" strokeLinejoin="round" />
    </svg>
  );
}

export function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ReturnIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M9 14L4 9l5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 20v-7a4 4 0 0 0-4-4H4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PhoneSupportIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
    </svg>
  );
}

export function GiftIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8v13" />
      <path d="M12 8H8.5a2.5 2.5 0 1 1 0-5C11 3 12 8 12 8ZM12 8h3.5a2.5 2.5 0 1 0 0-5C13 3 12 8 12 8Z" />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 1 1 8 0v3" strokeLinecap="round" />
    </svg>
  );
}

export const TRUST_ICON_MAP = {
  leaf: LeafIcon,
  shield: ShieldIcon,
  heart: HeartIcon,
  map: MapIcon,
  truck: TruckIcon,
  cash: CashIcon,
  check: CheckCircleIcon,
  star: StarIcon,
  clock: ClockIcon,
  return: ReturnIcon,
  phone: PhoneSupportIcon,
  gift: GiftIcon,
  lock: LockIcon,
  bag: BagIcon,
};

export const TRUST_ICON_OPTIONS = [
  { value: "auto", label: "Auto (match text)" },
  { value: "leaf", label: "Leaf (Natural / Eco)" },
  { value: "shield", label: "Shield (Safe / Quality)" },
  { value: "heart", label: "Heart (Trust / Happy)" },
  { value: "map", label: "Location (India / Local)" },
  { value: "truck", label: "Truck (Delivery / Shipping)" },
  { value: "cash", label: "Cash (COD / Payment)" },
  { value: "check", label: "Check (Original / Verified)" },
  { value: "star", label: "Star (Best / Rating)" },
  { value: "clock", label: "Clock (24hr / Fast)" },
  { value: "return", label: "Return (Refund / Exchange)" },
  { value: "phone", label: "Phone (Support / Call)" },
  { value: "gift", label: "Gift (Offer / Free)" },
  { value: "lock", label: "Lock (Secure)" },
  { value: "bag", label: "Bag (Order / Shop)" },
];

export function guessTrustIcon(label = "") {
  const s = String(label || "").toLowerCase();
  if (/deliver|ship|dispatch|courier|ડિલિવ|ડिलीવ|ફ્રી શિપ/.test(s)) return "truck";
  if (/cod|cash|open[- ]?box|pay|money|price|રૂ|કેશ|ઓનલાઇન/.test(s)) return "cash";
  if (/return|refund|replace|exchange|રીટર્ન|રિફંડ/.test(s)) return "return";
  if (/24|hour|hr|fast|quick|same[- ]?day|express|કલાક|ઝડપી/.test(s)) return "clock";
  if (/india|gujarat|ahmedabad|amdavad|local|made in|location|અમદાવાદ|ગુજરાત|ભારત/.test(s)) return "map";
  if (/natural|organic|eco|herbal|cotton|green|plant|નેચરલ/.test(s)) return "leaf";
  if (/paraben|sulfate|safe|warranty|guarantee|protect|chemical|quality|સુરક્ષિત/.test(s)) return "shield";
  if (/cruelty|happy|love|trust|customer|family|ગ્રાહક|ટ્રસ્ટ|વિશ્વાસ/.test(s)) return "heart";
  if (/original|authentic|genuine|verified|tested|100%|ઓરિજિનલ|પાકું/.test(s)) return "check";
  if (/star|rating|best|premium|top|નંબર/.test(s)) return "star";
  if (/call|phone|whatsapp|support|help|service|સપોર્ટ|ફોન|સર્વિસ/.test(s)) return "phone";
  if (/gift|offer|discount|free|sale|ઓફર|ફ્રી|ગીફ્ટ/.test(s)) return "gift";
  if (/secure|privacy|lock|સિક્યોર/.test(s)) return "lock";
  if (/order|shop|pack|bag|ઓર્ડર/.test(s)) return "bag";
  return "check";
}

export function resolveTrustIconComponent(item, fallbackIndex = 0) {
  const fallbackKeys = ["leaf", "shield", "heart", "map"];
  const chosen = item?.icon && item.icon !== "auto" ? item.icon : guessTrustIcon(item?.label);
  return TRUST_ICON_MAP[chosen] || TRUST_ICON_MAP[fallbackKeys[fallbackIndex % fallbackKeys.length]] || CheckCircleIcon;
}

export function IndiaFlag() {
  return (
    <svg viewBox="0 0 24 16" width="20" height="14" aria-hidden="true">
      <rect width="24" height="16" fill="#FF9933" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.67" width="24" height="5.33" fill="#138808" />
      <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.7" />
      <circle cx="12" cy="8" r="0.45" fill="#000080" />
    </svg>
  );
}

