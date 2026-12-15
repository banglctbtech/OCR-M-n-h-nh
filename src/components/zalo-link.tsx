"use client";

import type { ComponentPropsWithoutRef, MouseEvent } from "react";
import type { SiteContact } from "@/lib/content/types";
import { sanitizeHref } from "@/lib/safe-url";
import { cn } from "@/lib/utils";

function isSafeZaloAppUrl(url: string) {
  return typeof url === "string" && /^zalo:\/\//i.test(url.trim());
}

type ZaloLinkProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & {
  contact: SiteContact;
};

function isMobileUa() {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export function ZaloLink({
  className,
  children,
  onClick,
  contact,
  ...props
}: ZaloLinkProps) {
  const webHref = sanitizeHref(contact.zaloUrl, "#");

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (!isMobileUa()) return;

    event.preventDefault();
    const started = Date.now();
    const tryOpen = (url: string) => {
      if (!isSafeZaloAppUrl(url)) return;
      window.location.href = url;
    };

    tryOpen(contact.zaloAppUrl);
    window.setTimeout(() => {
      if (Date.now() - started < 1800) {
        tryOpen(contact.zaloAppUrlIntl);
      }
    }, 450);
    window.setTimeout(() => {
      if (Date.now() - started < 2200 && webHref !== "#") {
        window.location.href = webHref;
      }
    }, 1100);
  }

  return (
    <a
      href={webHref}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={cn(className)}
      {...props}
    >
      {children}
    </a>
  );
}
