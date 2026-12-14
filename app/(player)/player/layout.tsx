"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Gamepad2,
  Brain,
  Home,
  LogOut,
  Menu,
  Trophy,
  UserRound,
  X,
} from "lucide-react";
import { useAuthStore } from "../../stores/use-auth-store";
import { getRoleHome, isRoleAllowed } from "../../lib/auth-routing";

const navItems = [
  { href: "/player", label: "Home", icon: Home, exact: true },
  { href: "/player/arenas", label: "Arenas", icon: Gamepad2 },
  { href: "/practice/progress", label: "Progress", icon: Brain },
  { href: "/player/rewards", label: "Rewards", icon: Trophy },
  { href: "/player/profile", label: "Profile", icon: UserRound },
];

export default function PlayerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const hydrated = useAuthStore((state) => state.hasHydrated);

  useEffect(() => {
    if (hydrated && !user) router.replace("/login");
    if (hydrated && user && !isRoleAllowed(user.role, "player")) {
      router.replace(getRoleHome(user.role));
    }
  }, [hydrated, router, user]);

  const logout = async () => {
    await clearAuth();
    router.replace("/login");
  };

  return (
    <div className="player-shell">
      {menuOpen && (
        <button
          type="button"
          className="player-backdrop"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`player-sidebar ${menuOpen ? "player-sidebar--open" : ""}`}>
        <div className="player-sidebar__top">
          <Link className="player-brand" href="/" onClick={() => setMenuOpen(false)}>
            <Image src="/greenlight.png" alt="" width={30} height={30} priority />
            <span>Green <b>Light Quiz</b></span>
          </Link>
          <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation">
            <X />
          </button>
        </div>

        <nav className="player-nav" aria-label="Player navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={active ? "player-nav__item player-nav__item--active" : "player-nav__item"}
              >
                <Icon />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <button type="button" className="player-sidebar__logout" onClick={logout}>
          <LogOut />
          <span>Log out</span>
        </button>
      </aside>

      <div className="player-main">
        <header className="player-header">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open navigation">
            <Menu />
          </button>
          <Link className="player-header__brand" href="/player">
            <Image src="/greenlight.png" alt="" width={26} height={26} />
            <span>Green <b>Light Quiz</b></span>
          </Link>
          <Link className="player-header__avatar" href="/player/profile" aria-label="Open profile">
            {user?.username?.slice(0, 1).toUpperCase() || "P"}
          </Link>
        </header>
        <main id="player-content" className="player-content">{children}</main>

        <nav className="player-bottom-nav" aria-label="Player shortcuts">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={active ? "player-bottom-nav__item player-bottom-nav__item--active" : "player-bottom-nav__item"}>
                <Icon />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
