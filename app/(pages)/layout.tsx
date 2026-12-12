import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Greenlight Quiz",
    template: "%s | Greenlight Quiz",
  },
  description:
    "Create and join live quizzes, trivia, and competitive arenas for work, school, home, and study.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "Greenlight Quiz",
    url: "https://greenlightquiz.com",
  },
};

export default function MarketingPagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Greenlight Quiz",
    url: "https://greenlightquiz.com",
    logo: "https://greenlightquiz.com/greenlight.png",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      {children}
    </>
  );
}
