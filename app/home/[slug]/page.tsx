import type { Metadata } from "next";
import { UseCaseLandingPage } from "@/app/components/marketing/UseCaseLandingPage";
import {
  getUseCaseMetadata,
  getUseCaseSlugs,
} from "@/app/lib/use-case-pages";

type HomePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getUseCaseSlugs("home").map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { slug } = await params;
  return getUseCaseMetadata("home", slug);
}

export default async function HomePage({ params }: HomePageProps) {
  const { slug } = await params;
  return <UseCaseLandingPage group="home" slug={slug} />;
}
