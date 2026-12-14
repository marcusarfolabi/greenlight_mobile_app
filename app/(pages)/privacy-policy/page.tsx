import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  alternates: { canonical: "/privacy-policy" },
};

const sections = [
  ["summary", "Overview", "This policy describes information processed when you use GreenLight accounts, profiles, and games."],
  ["collection", "Information Collected", "Depending on how you use the service, we process account details such as username, email, and optional phone number, along with game content, answers, scores, and technical information needed to operate and protect the service."],
  ["usage", "How We Use Data", "We use information to operate accounts and games, display results, provide support, administer subscriptions and payments, and maintain service security."],
  ["sharing", "Sharing & Disclosure", "We do not sell personal data. Information may be shared with providers that support hosting, authentication, or payments, and may be disclosed when legally required."],
  ["choices", "Your Controls", "You can update contact details in your profile. The profile does not currently provide regional analytics preferences or a self-service data export. For access, export, correction, or deletion requests, email support@greenlightquiz.com. We may need to verify your identity and will review requests under applicable law."],
  ["security", "Security", "We use technical and organizational measures intended to protect information. No online service can guarantee absolute security."],
  ["children", "Children's Privacy", "GreenLight is not currently intended for children under 13. People under 13 must not create an account or participate, including with adult or school supervision. If you believe a child under 13 has provided information, contact support@greenlightquiz.com so we can review it."],
  ["contact", "Privacy Requests", "Email support@greenlightquiz.com for privacy questions or to submit a data request. Please do not include passwords or unnecessary sensitive information."],
] as const;

export default function PrivacyPolicyPage() {
  return (
    <main id="privacy-policy" className="marketing-page marketing-page--narrow">
      <header id="privacy-header" className="marketing-hero"><span className="marketing-eyebrow">Your data</span><h1>Privacy <em>Policy</em></h1><p>Effective date: June 26, 2026</p></header>
      <div id="privacy-layout" className="policy-layout">
        <nav id="privacy-navigation" className="policy-nav" aria-label="Privacy sections">{sections.map(([id, title]) => <a href={`#${id}`} key={id}>{title}</a>)}</nav>
        <article id="privacy-content" className="policy-content">
          {sections.map(([id, title, text], index) => <section id={id} key={id}><span>{String(index + 1).padStart(2, "0")}</span><h2>{title}</h2><p>{text}</p></section>)}
          <div className="marketing-cta"><h2>Questions or data requests?</h2><p>Email our support team to submit a privacy request.</p><Link className="marketing-button" href="mailto:support@greenlightquiz.com">Email support</Link></div>
        </article>
      </div>
    </main>
  );
}
