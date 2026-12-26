"use client";

import type { ReactNode } from "react";
import {
  trackContactClick,
  trackWhatsAppClick,
} from "@/lib/analytics";

export function TrackedMailto({
  email,
  className,
  children,
}: {
  email: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`mailto:${email}`}
      className={className}
      onClick={() => trackContactClick("email")}
    >
      {children}
    </a>
  );
}

export function TrackedWhatsApp({
  href,
  className,
  placement,
  children,
  ariaLabel,
}: {
  href: string;
  className?: string;
  placement: string;
  children: ReactNode;
  ariaLabel?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label={ariaLabel}
      onClick={() => {
        trackWhatsAppClick(placement);
        trackContactClick("whatsapp");
      }}
    >
      {children}
    </a>
  );
}
