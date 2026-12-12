import Link from "next/link";

const slugs = ["family", "friends", "birthdays", "celebrations"] as const;

export function generateStaticParams() {
  return slugs.map((slug) => ({ slug }));
}

export default async function HomePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const title = slug.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());
  return (
    <main id={`home-${slug}`} className="marketing-fallback">
      <span>GREENLIGHT QUIZ AT HOME</span>
      <h1>{title}</h1>
      <p>Family game nights, friendly trivia, and social celebrations.</p>
      <Link href="/">Back to home</Link>
    </main>
  );
}
