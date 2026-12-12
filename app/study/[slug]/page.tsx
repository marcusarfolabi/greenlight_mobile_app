import Link from "next/link";

const slugs = ["flashcards", "groups", "practice", "prep"] as const;

export function generateStaticParams() {
  return slugs.map((slug) => ({ slug }));
}

export default async function StudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const title = slug.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());
  return (
    <main id={`study-${slug}`} className="marketing-fallback">
      <span>GREENLIGHT QUIZ FOR STUDY</span>
      <h1>{title}</h1>
      <p>Self-paced practice, flashcards, study groups, and exam preparation.</p>
      <Link href="/">Back to home</Link>
    </main>
  );
}
