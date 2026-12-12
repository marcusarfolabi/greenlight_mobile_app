"use client";

import { usePathname } from "next/navigation";
import { Footer } from "./landing/footer";
import { SiteHeader } from "./site-header";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandalone =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot" ||
    pathname.startsWith("/callback/") ||
    pathname === "/play" ||
    pathname.startsWith("/play/") ||
    pathname === "/player" ||
    pathname.startsWith("/player") ||
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard");

  return (
    <>
      {!isStandalone && <SiteHeader />}
      {children}
      {!isStandalone && <Footer />}
    </>
  );
}
