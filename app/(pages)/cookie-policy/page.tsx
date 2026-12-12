import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy",
  alternates: { canonical: "/cookie-policy" },
};

export default function CookiePolicyPage() {
  return (
    <main id="cookie-policy" className="marketing-page marketing-page--narrow">
      <header id="cookie-header" className="marketing-hero"><span className="marketing-eyebrow">Tracking controls</span><h1>Cookie <em>Policy</em></h1><p>Last updated: June 26, 2026</p></header>
      <div id="cookie-layout" className="policy-layout">
        <nav id="cookie-navigation" className="policy-nav" aria-label="Cookie sections">
          {["what", "use", "types", "third-party", "manage"].map((id, index) => <a key={id} href={`#${id}`}>{["What cookies are", "How we use them", "Cookie types", "Third parties", "Managing cookies"][index]}</a>)}
        </nav>
        <article id="cookie-content" className="policy-content">
          <section id="what"><span>01</span><h2>What Are Cookies?</h2><p>Cookies are small browser data files used to retain session state, remember preferences, and provide analytics.</p></section>
          <section id="use"><span>02</span><h2>How We Use Cookies</h2><p>Cookies help authenticate players, maintain WebSocket lobbies, remember theme settings, and measure platform performance.</p></section>
          <section id="types"><span>03</span><h2>Cookie Types</h2><p><strong>Essential:</strong> Login, active game, and security state. <strong>Preference:</strong> Theme and volume settings. <strong>Analytics:</strong> Anonymous audience and performance metrics.</p></section>
          <section id="third-party"><span>04</span><h2>Third-Party Services</h2><p>Stripe may use cookies for anti-fraud and checkout processing. Google OAuth may use cookies to support social authentication.</p></section>
          <section id="manage"><span>05</span><h2>Managing Cookies</h2><p>Browser settings can block or clear cookies. Disabling essential cookies may prevent live rooms or sessions from working correctly.</p></section>
          <div className="marketing-cta"><h2>Have tracking questions?</h2><p>Review our data handling or request compliance mappings.</p><Link className="marketing-button" href="/contact-us">Connect with privacy desk</Link></div>
        </article>
      </div>
    </main>
  );
}
