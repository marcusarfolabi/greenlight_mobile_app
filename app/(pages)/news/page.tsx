import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "News",
  description: "Platform updates, product launches, and quiz strategy insights from Greenlight Quiz.",
  alternates: { canonical: "/news" },
};

type NewsItem = {
  slug: string;
  title: string;
  summary?: string;
};

async function getNews(): Promise<NewsItem[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.greenlightquiz.com/v1";
  try {
    const response = await fetch(`${apiUrl}/news`, { next: { revalidate: 900 } });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export default async function NewsPage() {
  const news = await getNews();
  return (
    <main id="news" className="marketing-page marketing-page--narrow">
      <header id="news-header" className="marketing-hero">
        <span className="marketing-eyebrow">Platform updates</span>
        <h1>Greenlight <em>News</em></h1>
        <p>Product launches, platform updates, and quiz strategy insights.</p>
      </header>
      {news.length === 0 ? (
        <article id="news-empty" className="marketing-card"><h2>No news published yet</h2><p>Check back soon for the latest Greenlight Quiz updates.</p></article>
      ) : (
        <section id="news-articles" className="news-grid" aria-label="News articles">
          {news.map((item) => (
            <article className="news-card" key={item.slug}>
              <h2>{item.title}</h2>
              {item.summary && <p>{item.summary}</p>}
              <Link href={`/news/${item.slug}`}>Read article</Link>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
