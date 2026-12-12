import Link from "next/link";
import { ArrowRight, Award, BookOpen, CheckCircle2, Flame, School, Sliders } from "lucide-react";
import type { Metadata } from "next";
import type { CSSProperties } from "react";

export const metadata: Metadata = {
  title: "Greenlight for Schools",
  description: "Build interactive classroom reviews and formative assessments for every academic tier.",
  alternates: { canonical: "/schools" },
};

export default function SchoolsSolutionsPage() {
  return (
    <main id="schools" className="marketing-page">
      <header id="schools-header" className="marketing-hero">
        <span className="marketing-eyebrow">GreenLight for Education</span>
        <h1>Supercharge classroom engagement and <em>formative assessment</em></h1>
        <p>Build interactive gamified quizzes that remove test anxiety and reveal comprehension gaps.</p>
        <div className="marketing-actions">
          <Link className="marketing-button" href="/signup">Sign up as educator <ArrowRight /></Link>
          <Link className="marketing-button marketing-button--secondary" href="/signup">Explore school plans</Link>
        </div>
      </header>

      <section id="school-use-cases" className="marketing-section">
        <span className="marketing-eyebrow">Ecosystem frameworks</span>
        <h2>Built for every academic tier</h2>
        <div className="marketing-grid marketing-grid--two">
          {[
            [<Flame key="f" />, "K-12 classroom review", "Turn unit reviews and vocabulary practice into high-energy multiplayer matches."],
            [<BookOpen key="b" />, "Higher education", "Break up lectures with instant pulse quizzes and hybrid-learning feedback."],
            [<Award key="a" />, "Differentiated study", "Transition live matches into self-paced practice tracks tailored to every learner."],
          ].map(([icon, title, text]) => (
            <article className="marketing-card" key={String(title)}>
              <span className="marketing-card__icon">{icon}</span><h3>{title}</h3><p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="school-features" className="marketing-section">
        <span className="marketing-eyebrow">Pedagogical features</span>
        <h2>Actionable diagnostics for lesson planning</h2>
        <div className="marketing-feature-list">
          {[
            ["Real-time student analytics", "Identify questions that most of the room failed to clear."],
            ["Lobby safeguards", "Filter nicknames and manage classroom access with instant lobby tools."],
            ["Flexible question formats", "Use multiple choice, true/false, ordering, and open responses."],
          ].map(([title, text]) => (
            <article key={title}><CheckCircle2 /><div><h3>{title}</h3><p>{text}</p></div></article>
          ))}
        </div>
        <div className="marketing-panel">
          <div className="marketing-panel__top"><School /><b>Teacher assessment module</b><span className="marketing-live">Live</span></div>
          <div className="marketing-progress"><span>Fractions retention</span><strong>92%</strong><i style={{ "--progress": "92%" } as CSSProperties} /></div>
          <div className="marketing-progress"><span>Equations retention</span><strong>41%</strong><i style={{ "--progress": "41%" } as CSSProperties} /></div>
          <div className="marketing-panel__note"><Sliders /> Review structural reassessment for 10 minutes.</div>
        </div>
      </section>

      <section id="school-metrics" className="marketing-stats">
        <div><strong>Free</strong><span>Standard classes</span></div>
        <div><strong>FERPA / COPPA</strong><span>Privacy alignment</span></div>
        <div><strong>Zero-install</strong><span>Browser-based lobbies</span></div>
      </section>

      <div id="schools-cta" className="marketing-cta">
        <h2>Give every learner an active role</h2>
        <p>Start a free classroom workspace in minutes.</p>
        <Link className="marketing-button" href="/signup">Create a school workspace <ArrowRight /></Link>
      </div>
    </main>
  );
}
