"use client";

import { usePathname } from "next/navigation";
import { BrandChrome } from "@/components/BrandChrome";

const AUTH_PREFIXES = ["/login", "/signup", "/forgot-password", "/reset-password", "/auth"];

export function ConditionalBrandChrome() {
  const pathname = usePathname() || "";
  const isAuth = AUTH_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  if (isAuth) return null;
  return <BrandChrome />;
}
