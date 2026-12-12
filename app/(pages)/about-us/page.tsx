import Link from "next/link";
import { ArrowRight, Building2, GraduationCap, Sparkles, Target } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn how Greenlight Quiz makes live learning, team engagement, and social play accessible.",
  alternates: { canonical: "/about-us" },
};

export default function AboutUsPage() {
  const pillars = [
    { icon: <Building2 />, title: "Work", text: "Corporate training, onboarding, and team icebreakers." },
    { icon: <GraduationCap />, title: "School", text: "Classroom reviews and formative assessment." },
    { icon: <Sparkles />, title: "Home", text: "Family game nights and social celebrations." },
    { icon: <Target />, title: "Study", text: "Flashcards and self-paced practice." },
  ];

  return (
    <main id="about-us" className="marketing-page">
      <header id="about-us-header" className="marketing-hero">
        <span className="marketing-eyebrow">Our Manifesto</span>
        <h1>Reimagining how the world <em>gathers and learns</em></h1>
        <p>GreenLight turns traditional screens into active hubs of community connection through high-fidelity, real-time multiplayer arenas.</p>
      </header>

      <section id="about-us-mission-vision" className="marketing-grid marketing-grid--two" aria-label="Mission and vision">
        <article id="about-us-mission" className="marketing-card">
          <Target className="marketing-card__icon" />
          <h2>Our Core Mission</h2>
          <p>Empower individuals, educators, and enterprise leaders with frictionless gamification software that makes live interaction universally accessible.</p>
        </article>
        <article id="about-us-vision" className="marketing-card">
          <Sparkles className="marketing-card__icon" />
          <h2>Our Ecosystem Vision</h2>
          <p>Build one global, real-time learning network for work, school, home, and study.</p>
        </article>
      </section>

      <section id="about-us-pillars" className="marketing-section">
        <span className="marketing-eyebrow">Structural Segments</span>
        <h2>The four anchors of GreenLight</h2>
        <div className="marketing-grid marketing-grid--two">
          {pillars.map((pillar) => (
            <article className="marketing-card" key={pillar.title}>
              <span className="marketing-card__icon">{pillar.icon}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="about-us-standards" className="marketing-section">
        <span className="marketing-eyebrow">Our Standards</span>
        <h2>Built around clarity, intelligence, and privacy</h2>
        <div className="marketing-list">
          {[
            ["01", "Frictionless lobbies", "Enter a six-digit PIN, choose a nickname, and participate instantly."],
            ["02", "Actionable intelligence", "Hosts receive diagnostic analysis and pinpoint comprehension gaps."],
            ["03", "Absolute protocol privacy", "Participant metadata is insulated against scrapers and unauthorized tracking."],
          ].map(([number, title, text]) => (
            <article className="marketing-list__item" key={number}>
              <strong>{number}</strong>
              <div><h3>{title}</h3><p>{text}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section id="about-us-metrics" className="marketing-stats" aria-label="Platform metrics">
        <div><strong>&lt;150ms</strong><span>WebSocket latency</span></div>
        <div><strong>Free</strong><span>Base deployment</span></div>
        <div><strong>Secure</strong><span>Stripe billing</span></div>
      </section>

      <div id="about-us-cta" className="marketing-cta">
        <h2>Ready to experience frictionless engagement?</h2>
        <p>Create a free workspace profile and launch your first arena.</p>
        <Link className="marketing-button" href="/signup">Launch your first room <ArrowRight /></Link>
      </div>
    </main>
  );
}
