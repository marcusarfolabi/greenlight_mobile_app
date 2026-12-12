"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  CreditCard,
  Gamepad2,
  Menu,
  PanelLeftOpen,
  PanelRightOpen,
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
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== "undefined"
      ? localStorage.getItem("dashboard-sidebar-collapsed") === "true"
      : false,
  );
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const hydrated = useAuthStore((state) => state.hasHydrated);

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current;
      localStorage.setItem("dashboard-sidebar-collapsed", String(next));
      return next;
    });
  };

  useEffect(() => {
    if (hydrated && !user) router.replace("/login");
    if (hydrated && user && !isRoleAllowed(user.role, "host")) {
      router.replace(getRoleHome(user.role));
    }
  }, [hydrated, router, user]);

  const logout = async () => {
    await clearAuth();
    router.replace("/login");
  };

  return (
    <div className={`dashboard-shell ${collapsed ? "dashboard-shell--collapsed" : ""}`}>
      {menuOpen && <button className="dashboard-backdrop" type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
      <aside className={`dashboard-sidebar ${menuOpen ? "dashboard-sidebar--open" : ""}`}>
        <div className="dashboard-sidebar__top">
          <Link className="dashboard-brand" href="/" title="Green Light Quiz">
            <Image src="/greenlight.png" alt="" width={30} height={30} priority />
            <span className="dashboard-brand__label">Green <b>Light Quiz</b></span>
          </Link>
          <button
            className="dashboard-sidebar__collapse group relative"
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelRightOpen />}
            <span className="dashboard-nav__tooltip">
              {collapsed ? "Expand sidebar" : "Collapse sidebar"}
            </span>
          </button>
          <button className="dashboard-sidebar__close" type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X /></button>
        </div>

        <nav className="dashboard-nav" aria-label="Host dashboard">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link key={item.href} onClick={() => setMenuOpen(false)} className={`dashboard-nav__item group relative${active ? " dashboard-nav__item--active" : ""}`} href={item.href} aria-label={item.label}>
                <Icon />
                <span className="dashboard-nav__label">{item.label}</span>
                <span className="dashboard-nav__tooltip">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="dashboard-settings">
          <span className="dashboard-settings__heading">Settings</span>
          {[
            { href: "/dashboard/settings/branding", label: "Branding", icon: Settings },
            { href: "/dashboard/settings/visibility", label: "Visibility", icon: Trophy },
            { href: "/dashboard/settings/wallet", label: "Wallet", icon: Wallet },
            { href: "/dashboard/settings/payouts", label: "Payouts", icon: CreditCard },
            { href: "/dashboard/settings/ai-usage", label: "AI usage", icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} onClick={() => setMenuOpen(false)} className="group relative" href={item.href} aria-label={item.label}>
                <Icon />
                <span className="dashboard-settings__label">{item.label}</span>
                <span className="dashboard-nav__tooltip">{item.label}</span>
              </Link>
            );
          })}
        </div>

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
