import Link from "next/link";

const marketingRoutes = [
  ["work", "presentations"],
  ["work", "training"],
  ["work", "onboarding"],
  ["work", "icebreakers"],
  ["school", "teachers"],
  ["school", "games"],
  ["school", "assessment"],
  ["school", "lessons"],
  ["home", "family"],
  ["home", "friends"],
  ["home", "birthdays"],
  ["home", "celebrations"],
  ["study", "flashcards"],
  ["study", "groups"],
  ["study", "practice"],
  ["study", "prep"],
  ["contact-us"],
  ["about-us"],
  ["news"],
  ["businesses"],
  ["schools"],
  ["help-center"],
  ["webinars"],
  ["terms-and-conditions"],
  ["privacy-policy"],
  ["cookie-policy"],
] as const;

export function generateStaticParams() {
  return marketingRoutes.map((slug) => ({ slug: [...slug] }));
}

export default async function MarketingPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const title = slug
    .join(" ")
    .replace(/(^|[- ])\w/g, (letter) => letter.toUpperCase());

  return (
    <main className="marketing-fallback">
      <span>GREENLIGHT QUIZ</span>
      <h1>{title}</h1>
      <p>This page is being prepared. Explore live quizzes and arenas from the home page.</p>
      <Link href="/">Back to home</Link>
    </main>
  );
}
