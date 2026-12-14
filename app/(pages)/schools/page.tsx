import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, School, Users } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "School Quiz Activities for Educators",
  description:
    "Explore teacher-led Greenlight quiz activities for lesson review. Contact us before student use or submitting student data.",
  alternates: { canonical: "/schools" },
};

const schoolUses = [
  {
    icon: <BookOpen />,
    title: "Prepare lesson review questions",
    text: "Create a quiz around your own lesson material; GreenLight does not provide a built-in curriculum or lesson-plan library.",
  },
  {
    icon: <Users />,
    title: "Host a live quiz arena",
    text: "Start a host-led quiz and share its access code so eligible participants can join from a browser.",
  },
  {
    icon: <CheckCircle2 />,
    title: "Review answers together",
    text: "Use answer reveals and game results to guide discussion, not as validated assessment data or a gradebook.",
  },
];

const schoolUseNotice =
  "GreenLight does not permit users under 13 to participate, including under adult or school supervision. Before using the service with students or entering student personal information, contact GreenLight and your institution to confirm suitability, written terms, and safeguards.";

export default function SchoolsSolutionsPage() {
  return (
    <main id="schools" className="marketing-page">
      <header id="schools-header" className="marketing-hero">
        <span className="marketing-eyebrow">GreenLight for Educators</span>
        <h1>Host quiz activities for lesson review</h1>
        <p>
          Create questions around your teaching material, host a live quiz
          arena, and use the answers to start a classroom discussion.
        </p>
        <div className="marketing-actions">
          <Link
            className="marketing-button"
            href="mailto:sales@greenlightquiz.com"
          >
            Ask about school use <ArrowRight />
          </Link>
        </div>
      </header>

      <section id="school-use-cases" className="marketing-section">
        <span className="marketing-eyebrow">Educator-led activities</span>
        <h2>Use quizzes as one part of your lesson</h2>
        <div className="marketing-grid marketing-grid--two">
          {schoolUses.map((item) => (
            <article className="marketing-card" key={item.title}>
              <span className="marketing-card__icon">{item.icon}</span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <aside
        id="school-use-requirements"
        className="marketing-panel"
        aria-label="School use requirements"
      >
        <div className="marketing-panel__top">
          <School />
          <b>Before student use</b>
        </div>
        <p>{schoolUseNotice}</p>
        <Link
          className="marketing-button"
          href="mailto:sales@greenlightquiz.com"
        >
          Request a school-use review <ArrowRight />
        </Link>
      </aside>
    </main>
  );
}
