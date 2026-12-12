import Link from "next/link";
import { ArrowRight, BarChart3, ShieldCheck, Sparkles, Target, Users, Zap } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Greenlight for Businesses",
  description: "Use live quizzes and multiplayer arenas for workplace training, onboarding, and all-hands events.",
  alternates: { canonical: "/businesses" },
};

export default function BusinessSolutionsPage() {
  return (
    <main id="businesses" className="marketing-page">
      <header id="businesses-header" className="marketing-hero">
        <span className="marketing-eyebrow">GreenLight for Enterprise</span>
        <h1>Drive workplace engagement through <em>gamified interaction</em></h1>
        <p>Transform static presentations, training modules, and company events into real-time multiplayer arenas.</p>
        <div className="marketing-actions">
          <Link className="marketing-button" href="/contact-us">Contact sales <ArrowRight /></Link>
          <Link className="marketing-button marketing-button--secondary" href="/signup">Try free workspace</Link>
        </div>
      </header>

      <section id="business-use-cases" className="marketing-section">
        <span className="marketing-eyebrow">Tailored applications</span>
        <h2>How businesses win with GreenLight</h2>
        <div className="marketing-grid marketing-grid--two">
          {[
            [<Zap key="z" />, "Interactive training", "Replace static slideshows with challenge rooms that test retention and policy alignment."],
            [<Users key="u" />, "Hybrid onboarding", "Use company trivia to connect distributed teams and build culture from day one."],
            [<Target key="t" />, "All-hands meetings", "Run pulse surveys and live challenges while showing instant rankings."],
          ].map(([icon, title, text]) => (
            <article className="marketing-card" key={String(title)}>
              <span className="marketing-card__icon">{icon}</span><h3>{title}</h3><p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="business-enterprise-controls" className="marketing-section">
        <span className="marketing-eyebrow">Enterprise controls</span>
        <h2>Powerful management for modern workspaces</h2>
        <div className="marketing-feature-list">
          {[
            ["Shared team libraries", "Collaborate across departments and maintain an accurate training repository."],
            ["Advanced analytics", "Export response metrics and audit team comprehension levels."],
            ["Custom corporate themes", "Apply brand colors, logos, and layout preferences to every arena."],
          ].map(([title, text]) => (
            <article key={title}><ShieldCheck /><div><h3>{title}</h3><p>{text}</p></div></article>
          ))}
        </div>
        <div className="marketing-panel" aria-label="Workspace preview">
          <div className="marketing-panel__top"><span /><span /><span /><b>Admin workspace</b></div>
          <div><BarChart3 /> Engagement analytics</div>
          <div><Sparkles /> Custom training arena</div>
          <div><ShieldCheck /> Security controls</div>
        </div>
      </section>

      <section id="business-metrics" className="marketing-stats">
        <div><strong>98%</strong><span>Engagement yield</span></div>
        <div><strong>Stripe</strong><span>Centralized billing</span></div>
        <div><strong>TLS 1.3</strong><span>Data protection</span></div>
      </section>

      <div id="businesses-cta" className="marketing-cta">
        <h2>Scale engagement across your organization</h2>
        <p>Unlock shared libraries, advanced permissions, and high-capacity lobbies.</p>
        <Link className="marketing-button" href="/contact-us">Connect with the business desk <ArrowRight /></Link>
      </div>
    </main>
  );
}
