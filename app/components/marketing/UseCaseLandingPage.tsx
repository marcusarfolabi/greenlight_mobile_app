import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getUseCaseContent,
  type UseCaseGroup,
} from "@/app/lib/use-case-pages";

type UseCaseLandingPageProps = {
  group: UseCaseGroup;
  slug: string;
};

const groupNames: Record<UseCaseGroup, string> = {
  work: "Work",
  school: "School",
  home: "Home",
  study: "Study",
};

export function UseCaseLandingPage({
  group,
  slug,
}: UseCaseLandingPageProps) {
  const content = getUseCaseContent(group, slug);
  if (!content) notFound();

  return (
    <main id={`${group}-${slug}`} className="marketing-page">
      <header className="marketing-hero">
        <span className="marketing-eyebrow">
          GreenLight Quiz for {groupNames[group]}
        </span>
        <h1>{content.title}</h1>
        <p>{content.intro}</p>
        <div className="marketing-actions">
          <Link className="marketing-button" href={content.primaryAction.href}>
            {content.primaryAction.label}
          </Link>
          {content.secondaryAction && (
            <Link
              className="marketing-button marketing-button--secondary"
              href={content.secondaryAction.href}
            >
              {content.secondaryAction.label}
            </Link>
          )}
        </div>
      </header>

      {content.notice && (
        <aside className="marketing-panel" aria-label="Important use information">
          <p>{content.notice}</p>
        </aside>
      )}

      <section
        className="marketing-section"
        aria-labelledby={`${group}-${slug}-features`}
      >
        <span className="marketing-eyebrow">What you can do</span>
        <h2 id={`${group}-${slug}-features`}>A practical way to use quiz arenas</h2>
        <div className="marketing-grid marketing-grid--two">
          {content.sections.map((section) => (
            <article className="marketing-card" key={section.title}>
              <h3>{section.title}</h3>
              <p>{section.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        className="marketing-section"
        aria-labelledby={`${group}-${slug}-steps`}
      >
        <span className="marketing-eyebrow">Getting started</span>
        <h2 id={`${group}-${slug}-steps`}>How to get started</h2>
        <ol className="marketing-list">
          {content.steps.map((step, index) => (
            <li className="marketing-list__item" key={step}>
              <strong>{String(index + 1).padStart(2, "0")}</strong>
              <p>{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        className="marketing-section"
        aria-labelledby={`${group}-${slug}-faq`}
      >
        <span className="marketing-eyebrow">Common questions</span>
        <h2 id={`${group}-${slug}-faq`}>Frequently asked questions</h2>
        <div className="marketing-grid marketing-grid--two">
          {content.faqs.map((faq) => (
            <article className="marketing-card" key={faq.question}>
              <h3>{faq.question}</h3>
              <p>{faq.answer}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="marketing-cta">
        <h2>
          {group === "school"
            ? "Discuss school use with GreenLight"
            : "Make your next quiz more engaging"}
        </h2>
        <p>
          {group === "school"
            ? "Contact our team before student use or submitting student data. GreenLight does not permit users under 13 to participate."
            : "Create a GreenLight arena, invite participants with an access code, and review the answers together."}
        </p>
        <Link className="marketing-button" href={content.primaryAction.href}>
          {content.primaryAction.label}
        </Link>
      </div>
    </main>
  );
}
