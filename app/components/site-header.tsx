"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, LayoutDashboard, Menu, UserRound, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { NAV_LINKS } from "../lib/navigation";
import { resolveMarketingHref, rootUrl } from "../lib/urls";
import { InputWithSuffixPlay } from "./common/InputWithSuffixPlay";
import { ThemeToggle } from "./theme-toggle";
import { useRouter } from "next/navigation";
import { useAuthStore } from "../stores/use-auth-store";
import { clearArenaSessionStorage } from "../lib/play";
import { LogOut } from "lucide-react";
import { getRoleHome } from "../lib/auth-routing";

export function SiteHeader() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [openDropdown, setOpenDropdown] = React.useState<string | null>(null);
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const roleHome = getRoleHome(user?.role);
  const roleLabel =
    user?.role === "host"
      ? "Dashboard"
      : user?.role === "superadmin"
        ? "Admin"
        : "Player";
  const RoleIcon =
    user?.role === "user" ? UserRound : LayoutDashboard;

  const handleLogout = async () => {
    clearArenaSessionStorage();
    await clearAuth();
    setIsOpen(false);
    router.replace("/");
  };

  const navigateTo = (href: string) => {
    setOpenDropdown(null);
    setIsOpen(false);
    window.location.assign(href);
  };

  return (
    <nav id="site-navigation" className="site-header" aria-label="Main navigation">
      <div className="site-header__inner">
        <div className="site-header__brand-and-nav">
          <Link className="site-brand" href={rootUrl("/")}>
            <Image
              className="site-brand__logo"
              src="/greenlight.png"
              alt="Logo"
              width={32}
              height={32}
              priority
            />
            <span className="site-brand__name">
              Green <span>Light Quiz</span>
            </span>
          </Link>

          <div className="desktop-nav">
            {NAV_LINKS.map((group) => (
              <DropdownMenu.Root
                key={group.name}
                open={openDropdown === group.name}
                onOpenChange={(open) =>
                  setOpenDropdown(open ? group.name : null)
                }
              >
                <DropdownMenu.Trigger asChild>
                  <button className="desktop-nav__trigger" type="button">
                    {group.trigger}
                    <ChevronDown
                      size={14}
                      className="desktop-nav__chevron"
                      aria-hidden="true"
                    />
                  </button>
                </DropdownMenu.Trigger>

                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    asChild
                    align="start"
                    sideOffset={8}
                  >
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="desktop-nav__content"
                    >
                      {group.children.map((child) => (
                        <DropdownMenu.Item
                          key={child.name}
                          asChild
                        >
                          <button
                            type="button"
                            onClick={() =>
                              navigateTo(resolveMarketingHref(child.href))
                            }
                            className="desktop-nav__item"
                          >
                            {child.name}
                          </button>
                        </DropdownMenu.Item>
                      ))}
                    </motion.div>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            ))}
          </div>
        </div>

        <InputWithSuffixPlay />

        <div className="header-actions">
          {user ? (
            <>
              <Link
                className="header-actions__role"
                href={roleHome}
                aria-label={`Go to ${roleLabel}`}
              >
                <RoleIcon size={15} aria-hidden="true" />
                <span>{roleLabel}</span>
              </Link>
              <button
                className="header-actions__logout"
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                title="Log out"
              >
                <LogOut size={16} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link
                className="btn-quiz header-actions__signup"
                href={rootUrl("/signup")}
                prefetch
              >
                Sign up
              </Link>

              <Link
                className="header-actions__login"
                href={rootUrl("/login")}
                prefetch
              >
                Log in
              </Link>
            </>
          )}

          <div className="header-actions__theme">
            <ThemeToggle />
          </div>

          <button
            className="mobile-menu-trigger"
            onClick={() => setIsOpen(true)}
            type="button"
            aria-label="Open Menu"
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
          >
            <Menu size={21} aria-hidden="true" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="mobile-drawer-backdrop"
              aria-hidden="true"
            />

            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="mobile-drawer"
              id="mobile-navigation"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
            >
              <div className="mobile-drawer__heading">
                <span>Menu</span>
                <button
                  className="mobile-drawer__close"
                  onClick={() => setIsOpen(false)}
                  type="button"
                  aria-label="Close Menu"
                >
                  <X size={24} aria-hidden="true" />
                </button>
              </div>

              <div className="mobile-drawer__groups">
                {NAV_LINKS.map((group) => (
                  <div className="mobile-drawer__group" key={group.name}>
                    <span className="mobile-drawer__group-name">
                      {group.name}
                    </span>
                    <div className="mobile-drawer__links">
                      {group.children.map((child) => (
                        <button
                          key={child.name}
                          type="button"
                          onClick={() =>
                            navigateTo(resolveMarketingHref(child.href))
                          }
                          className="mobile-drawer__link"
                        >
                          {child.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mobile-drawer__auth">
                {user ? (
                  <>
                    <Link
                      href={roleHome}
                      onClick={() => setIsOpen(false)}
                    >
                      <RoleIcon size={16} aria-hidden="true" />
                      {roleLabel}
                    </Link>
                    <button type="button" onClick={handleLogout}>
                      <LogOut size={16} aria-hidden="true" />
                      Log out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href={rootUrl("/login")}
                      prefetch
                      onClick={() => setIsOpen(false)}
                    >
                      Log in
                    </Link>
                    <Link
                      href={rootUrl("/signup?role=host")}
                      prefetch
                      onClick={() => setIsOpen(false)}
                    >
                      Host SignUp
                    </Link>
                  </>
                )}
              </div>

              <div className="mobile-drawer__appearance">
                <span>Appearance</span>
                <ThemeToggle />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </nav>
  );
}
