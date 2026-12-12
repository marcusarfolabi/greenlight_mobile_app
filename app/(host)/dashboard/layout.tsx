"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  ChevronLeft,
  CreditCard,
  Gamepad2,
  Menu,
  Settings,
  Trophy,
  UserRound,
  Users,
  Wallet,
  X,
  LogOut,
} from "lucide-react";
import { useAuthStore } from "../../stores/use-auth-store";
import { getRoleHome, isRoleAllowed } from "../../lib/auth-routing";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: BarChart3 },
  { href: "/dashboard/arenas", label: "Arenas", icon: Gamepad2 },
  { href: "/dashboard/players", label: "Participants", icon: Users },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const hydrated = useAuthStore((state) => state.hasHydrated);

  useEffect(() => {
    if (hydrated && !user) router.replace("/login");
    if (hydrated && user && !isRoleAllowed(user.role, "host")) {
      router.replace(getRoleHome(user.role));
    }
  }, [hydrated, router, user]);

  const logout = async () => {
    await clearAuth();
    window.location.assign("/login");
  };

  return (
    <div className={`dashboard-shell ${collapsed ? "dashboard-shell--collapsed" : ""}`}>
      {menuOpen && <button className="dashboard-backdrop" type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
      <aside className={`dashboard-sidebar ${menuOpen ? "dashboard-sidebar--open" : ""}`}>
        <div className="dashboard-sidebar__top">
          <Link className="dashboard-brand" href="/">
            <Image src="/greenlight.png" alt="" width={30} height={30} priority />
            <span>Green <b>Light Quiz</b></span>
          </Link>
          <button className="dashboard-sidebar__close" type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X /></button>
        </div>

        <nav className="dashboard-nav" aria-label="Host dashboard">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link key={item.href} onClick={() => setMenuOpen(false)} className={active ? "dashboard-nav__item dashboard-nav__item--active" : "dashboard-nav__item"} href={item.href}>
                <Icon /><span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="dashboard-settings">
          <span>Settings</span>
          <Link onClick={() => setMenuOpen(false)} href="/dashboard/settings/branding"><Settings /><span>Branding</span></Link>
          <Link onClick={() => setMenuOpen(false)} href="/dashboard/settings/visibility"><Trophy /><span>Visibility</span></Link>
          <Link onClick={() => setMenuOpen(false)} href="/dashboard/settings/wallet"><Wallet /><span>Wallet</span></Link>
          <Link onClick={() => setMenuOpen(false)} href="/dashboard/settings/payouts"><CreditCard /><span>Payouts</span></Link>
          <Link onClick={() => setMenuOpen(false)} href="/dashboard/settings/ai-usage"><BarChart3 /><span>AI usage</span></Link>
        </div>

        <button className="dashboard-sidebar__collapse" type="button" onClick={() => setCollapsed((value) => !value)}>
          <ChevronLeft /><span>{collapsed ? "Expand" : "Collapse"}</span>
        </button>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-header">
          <button className="dashboard-header__menu" type="button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu /></button>
          <div className="dashboard-header__identity">
            <span>{user?.username?.slice(0, 1)?.toUpperCase() || "H"}</span>
            <div><strong>{user?.username || "Host"}</strong><small>{user?.role || "host"}</small></div>
          </div>
          <button className="dashboard-header__logout" type="button" onClick={logout} aria-label="Log out"><LogOut /></button>
        </header>
        <main id="dashboard-content" className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
