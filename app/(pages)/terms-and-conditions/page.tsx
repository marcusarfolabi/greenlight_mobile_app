import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  alternates: { canonical: "/terms-and-conditions" },
};

const sections = [
  ["acceptance", "Acceptance of Terms", "These terms govern access to GreenLight, including room configurations, live trivia, quiz portals, and dashboards. By signing up or participating in a match, you agree to comply with these terms."],
  ["eligibility", "Eligibility & Account Security", "You must be at least 13 to create an account or participate. GreenLight does not currently provide a parent-managed or school-authorized under-13 account flow, and adult or school supervision does not permit under-13 use. You are responsible for protecting your password, account, and integrations."],
  ["usage", "Platform Conduct & Hosting", "Do not use automated bots or scripts, inappropriate player names, service flooding, institutional spoofing, or attempts to scrape or reverse-engineer platform systems."],
  ["content", "User Content & Intellectual Property", "When you create questions or upload media, you grant GreenLight permission to display that content for gameplay. You remain responsible for ensuring it does not violate third-party rights."],
  ["subscriptions", "Subscriptions & Payments", "Premium licenses and advanced reports may require payment. Subscriptions renew unless cancelled and all fees are generally non-refundable unless required by law."],
  ["disclaimers", "Availability & Disclaimers", "GreenLight is provided as is and as available. We do not guarantee uninterrupted service during network or third-party infrastructure disruptions."],
  ["termination", "Termination of Access", "Access may be suspended for policy breaches, non-payment, legal requirements, or activity that compromises users or live rooms."],
  ["legal", "Dispute Resolution", "Operational disputes and claims may be handled under the governing laws of the operating jurisdiction through binding individual arbitration."],
] as const;

export default function TermsPage() {
  return (
    <main id="terms-and-conditions" className="marketing-page marketing-page--narrow">
      <header id="terms-header" className="marketing-hero"><span className="marketing-eyebrow">Agreement</span><h1>Terms & <em>Conditions</em></h1><p>Last updated: June 26, 2026</p></header>
      <div id="terms-layout" className="policy-layout">
        <nav id="terms-navigation" className="policy-nav" aria-label="Terms sections">{sections.map(([id, title]) => <a href={`#${id}`} key={id}>{title}</a>)}</nav>
        <article id="terms-content" className="policy-content">
          {sections.map(([id, title, text], index) => <section id={id} key={id}><span>{String(index + 1).padStart(2, "0")}</span><h2>{title}</h2><p>{text}</p></section>)}
          <div className="marketing-cta"><h2>Need clarification?</h2><p>Educational boards and enterprise teams can request custom usage terms.</p><Link className="marketing-button" href="/contact-us">Open legal inquiry</Link></div>
        </article>
      </div>
    </main>
  );
}
