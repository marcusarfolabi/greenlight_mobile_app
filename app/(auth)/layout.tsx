import type { Metadata } from "next";
import { AuthRouteGuard } from "../components/auth/auth-route-guard";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main id="auth-content" className="auth-layout">
      <div className="auth-layout__glow" aria-hidden="true" />
      <section className="auth-layout__card" aria-label="Account access">
        <AuthRouteGuard />
        {children}
      </section>
    </main>
  );
}
