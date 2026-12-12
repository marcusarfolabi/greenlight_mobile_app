import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  alternates: { canonical: "/privacy-policy" },
};

const sections = [
  ["summary", "Overview", "We respect your digital privacy and explain how data is processed through gameplay, profiles, and analytics."],
  ["collection", "Information Collected", "We may collect account details, usernames, emails, profile photos, match histories, scores, responses, device logs, and anonymous telemetry."],
  ["usage", "How We Use Data", "Data supports live game execution, dashboards, communications, personalization, fraud prevention, and system security."],
  ["sharing", "Sharing & Disclosure", "We do not sell personal data. Information may be shared with secure infrastructure and payment partners or disclosed when legally required."],
  ["choices", "Your Controls", "You can update profiles, manage regional analytics, opt out of non-essential updates, and request data export or deletion."],
  ["security", "Security Protocols", "Sensitive data is encrypted in transit and protected at rest. Access is restricted to authorized personnel."],
  ["children", "Children's Privacy", "We do not knowingly collect personal data from users under 13 and will remove conflicting records after review."],
  ["contact", "Privacy Requests", "Contact our support team for privacy questions, data deletion requests, or compliance reviews."],
] as const;

export default function PrivacyPolicyPage() {
  return (
    <main id="privacy-policy" className="marketing-page marketing-page--narrow">
      <header id="privacy-header" className="marketing-hero"><span className="marketing-eyebrow">Your data</span><h1>Privacy <em>Policy</em></h1><p>Effective date: June 26, 2026</p></header>
      <div id="privacy-layout" className="policy-layout">
        <nav id="privacy-navigation" className="policy-nav" aria-label="Privacy sections">{sections.map(([id, title]) => <a href={`#${id}`} key={id}>{title}</a>)}</nav>
        <article id="privacy-content" className="policy-content">
          {sections.map(([id, title, text], index) => <section id={id} key={id}><span>{String(index + 1).padStart(2, "0")}</span><h2>{title}</h2><p>{text}</p></section>)}
          <div className="marketing-cta"><h2>Questions or data requests?</h2><p>Send a formal inquiry through our operations portal.</p><Link className="marketing-button" href="/contact-us">Go to contact desk</Link></div>
        </article>
      </div>
    </main>
  );
}
