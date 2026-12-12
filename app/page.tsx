import { HomeHero } from "./components/home-hero";
import { CategoryDiscovery } from "./components/category-discovery";
import { FAQ } from "./components/landing/faq";
import { StickyActionFooter } from "./components/landing/sticky-action-footer";

export default function Home() {
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Green Light Quiz",
    url: "https://greenlightquiz.com",
    description:
      "Fast, interactive live quizzes, trivia, and competitive arenas.",
  };

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Green Light Quiz",
    url: "https://greenlightquiz.com",
    logo: "https://greenlightquiz.com/greenlight.png",
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How do I know there won't be any lag?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Greenlight is built for split-second moments. Every player sees the same question and every timer runs in sync, whether they are in the same room or across the world.",
        },
      },
      {
        "@type": "Question",
        name: "Will this keep my audience's attention?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Fast rounds, live rankings, and a dramatic countdown turn a regular quiz into a show players cannot look away from.",
        },
      },
      {
        "@type": "Question",
        name: "Can I reward winners instantly?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "You can set up winner payouts and prizes for the final podium.",
        },
      },
      {
        "@type": "Question",
        name: "Can it handle thousands of players?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The platform scales from a private team to a large live event.",
        },
      },
      {
        "@type": "Question",
        name: "Can I customize it for my brand?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "You can customize colors, branding, themes, and quiz content.",
        },
      },
      {
        "@type": "Question",
        name: "Can I control the game while it is running?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The host can start rounds, pause play, manage the leaderboard, and guide the event.",
        },
      },
    ],
  };

  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <HomeHero />
      <CategoryDiscovery />
      <FAQ />
      <StickyActionFooter />
    </main>
  );
}
