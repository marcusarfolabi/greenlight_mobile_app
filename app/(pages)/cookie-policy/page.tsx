import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy",
  alternates: { canonical: "/cookie-policy" },
};

export default function CookiePolicyPage() {
  return (
    <main id="cookie-policy" className="marketing-page marketing-page--narrow">
      <header id="cookie-header" className="marketing-hero"><span className="marketing-eyebrow">Browser storage</span><h1>Cookie <em>Policy</em></h1><p>Last updated: June 26, 2026</p></header>
      <div id="cookie-layout" className="policy-layout">
        <nav id="cookie-navigation" className="policy-nav" aria-label="Cookie sections">
          {["what", "use", "types", "third-party", "manage"].map((id, index) => <a key={id} href={`#${id}`}>{["What cookies are", "How we use them", "Cookie types", "Third parties", "Managing cookies"][index]}</a>)}
        </nav>
        <article id="cookie-content" className="policy-content">
          <section id="what"><span>01</span><h2>What Are Cookies?</h2><p>Cookies are small browser files that can store information between requests. GreenLight uses first-party cookies to support signed-in sessions.</p></section>
          <section id="use"><span>02</span><h2>How We Use Cookies</h2><p>Our first-party authentication cookies help maintain your signed-in state. The app does not currently use cookies to provide regional analytics preferences.</p></section>
          <section id="types"><span>03</span><h2>Cookie Types</h2><p><strong>Essential:</strong> Authentication and account session state. GreenLight does not currently set analytics cookies.</p></section>
          <section id="third-party"><span>04</span><h2>Third-Party Services</h2><p>When you use Google sign-in or Stripe checkout, those providers may use their own browser technologies under their respective privacy policies.</p></section>
          <section id="manage"><span>05</span><h2>Managing Cookies</h2><p>You can block or clear cookies in your browser settings. Doing so may sign you out or prevent account and game features from working correctly. GreenLight does not currently provide an in-app cookie preference control.</p></section>
          <div className="marketing-cta"><h2>Have cookie questions?</h2><p>Email support for questions about browser storage or privacy requests.</p><Link className="marketing-button" href="mailto:support@greenlightquiz.com">Email support</Link></div>
        </article>
      </div>
    </main>
  );
}
