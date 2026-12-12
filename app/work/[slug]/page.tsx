import Link from "next/link";

const slugs = ["presentations", "training", "onboarding", "icebreakers"] as const;

export function generateStaticParams() {
  return slugs.map((slug) => ({ slug }));
}

export default async function WorkPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const title = slug.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());
  return (
    <main id={`work-${slug}`} className="marketing-fallback">
      <span>GREENLIGHT QUIZ FOR WORK</span>
      <h1>{title}</h1>
      <p>Interactive training and team engagement tools for modern workplaces.</p>
      <Link href="/">Back to home</Link>
    </main>
  );
}
