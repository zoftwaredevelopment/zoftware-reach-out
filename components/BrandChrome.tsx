"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/SignOutButton";

const NAV = [
  { href: "/leads", label: "Leads" },
  { href: "/follow-ups", label: "Follow-ups" },
  { href: "/companies-to-approve", label: "Triage" },
  { href: "/activity", label: "Activity" },
  { href: "/settings", label: "Settings" },
] as const;

const LOGO = "https://www.zoftwaredevelopment.com/images/logo.png";

export function BrandChrome() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() || "";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-[rgba(62,206,247,0.12)] bg-[#0a0a12]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 min-w-0 shrink-0" onClick={() => setOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={LOGO}
            alt="Zoftware Development"
            height={28}
            className="h-7 w-auto max-w-[150px] object-contain object-left"
          />
        </Link>

        <nav className="hidden md:flex items-center gap-1 lg:gap-2 text-sm font-medium text-slate-200">
          {NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-2.5 py-1.5 rounded-md transition-colors ${
                  active
                    ? "bg-[rgba(62,206,247,0.12)] text-[#3ecef7]"
                    : "hover:bg-[rgba(62,206,247,0.08)] hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <SignOutButton />
        </nav>

        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#3ecef7] hover:bg-[rgba(62,206,247,0.1)]"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="relative block w-5 h-3.5">
            <span
              className={`absolute left-0 top-0 block h-0.5 w-5 rounded-full bg-current transition-transform duration-200 ${
                open ? "translate-y-[6px] rotate-45" : ""
              }`}
            />
            <span
              className={`absolute left-0 top-[6px] block h-0.5 w-5 rounded-full bg-current transition-opacity duration-200 ${
                open ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`absolute left-0 top-[12px] block h-0.5 w-5 rounded-full bg-current transition-transform duration-200 ${
                open ? "-translate-y-[6px] -rotate-45" : ""
              }`}
            />
          </span>
        </button>
      </div>

      {open && (
        <>
          <div
            className="md:hidden fixed inset-0 top-14 z-30 bg-black/50"
            aria-hidden
            onClick={() => setOpen(false)}
          />
          <div className="md:hidden absolute left-0 right-0 top-14 z-40 border-b border-[rgba(62,206,247,0.12)] bg-[#12121c] shadow-xl">
            <nav className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-1">
              {NAV.map((item) => {
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? "bg-[rgba(62,206,247,0.12)] text-[#3ecef7]"
                        : "text-slate-200 hover:bg-[rgba(62,206,247,0.08)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="border-t border-[rgba(62,206,247,0.1)] mt-1 pt-2 px-1">
                <SignOutButton />
              </div>
            </nav>
          </div>
        </>
      )}
    </header>
  );
}
