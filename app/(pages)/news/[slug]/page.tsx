import type { Metadata } from "next";
import { notFound } from "next/navigation";

type NewsItem = {
  slug: string;
  title: string;
  summary?: string;
  content?: string;
  published_at?: string;
  created_at?: string;
};

async function getNewsItem(slug: string): Promise<NewsItem | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.greenlightquiz.com/v1";
  try {
    const response = await fetch(`${apiUrl}/news?slug=${encodeURIComponent(slug)}`, { next: { revalidate: 900 } });
    if (!response.ok) return null;
    const data = await response.json();
    if (Array.isArray(data)) return data[0] || null;
    return data;
  } catch {
    return null;
  }
}

export async function generateStaticParams() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.greenlightquiz.com/v1";
  try {
    const response = await fetch(`${apiUrl}/news`, { next: { revalidate: 900 } });
    if (!response.ok) return [{ slug: "__none" }];
    const data = await response.json();
    const params = Array.isArray(data)
      ? data.map((item: NewsItem) => ({ slug: item.slug }))
      : [];
    return params.length > 0 ? params : [{ slug: "__none" }];
  } catch {
    return [{ slug: "__none" }];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "__none") {
    return {
      title: "No Articles Published",
      robots: { index: false, follow: false },
    };
  }
  const item = await getNewsItem(slug);
  if (!item) return { title: "Article Not Found", robots: { index: false, follow: false } };
  return {
    title: item.title,
    description: item.summary || `Read the latest update from Greenlight Quiz.`,
    alternates: { canonical: `/news/${item.slug}` },
    openGraph: { title: item.title, description: item.summary, type: "article", url: `https://greenlightquiz.com/news/${item.slug}` },
  };
}

export default async function NewsDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "__none") {
    return (
      <main id="news-empty" className="marketing-page marketing-page--narrow">
        <header id="news-empty-header" className="marketing-hero">
          <span className="marketing-eyebrow">Greenlight News</span>
          <h1>No articles published</h1>
          <p>Check back soon for the latest platform updates.</p>
        </header>
      </main>
    );
  }
  const item = await getNewsItem(slug);
  if (!item) notFound();

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: item.title,
    description: item.summary,
    datePublished: item.published_at || item.created_at,
    mainEntityOfPage: { "@type": "WebPage", "@id": `https://greenlightquiz.com/news/${item.slug}` },
  };

  return (
    <main id={`news-${item.slug}`} className="marketing-page marketing-page--article">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <header id={`news-${item.slug}-header`} className="marketing-hero"><span className="marketing-eyebrow">Greenlight News</span><h1>{item.title}</h1><p>{item.summary || "Read the latest update from Greenlight Quiz."}</p></header>
      {item.content && <article id={`news-${item.slug}-content`} className="news-article" dangerouslySetInnerHTML={{ __html: item.content }} />}
    </main>
  );
}
