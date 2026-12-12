import Link from "next/link";

const slugs = ["teachers", "games", "assessment", "lessons"] as const;

export function generateStaticParams() {
  return slugs.map((slug) => ({ slug }));
}

export default async function SchoolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const title = slug.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());
  return (
    <main id={`school-${slug}`} className="marketing-fallback">
      <span>GREENLIGHT QUIZ FOR SCHOOL</span>
      <h1>{title}</h1>
      <p>Classroom and student engagement tools for every academic tier.</p>
      <Link href="/">Back to home</Link>
    </main>
  );
}
