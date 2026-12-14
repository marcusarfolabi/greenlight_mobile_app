import type { Metadata } from "next";
import { UseCaseLandingPage } from "@/app/components/marketing/UseCaseLandingPage";
import {
  getUseCaseMetadata,
  getUseCaseSlugs,
} from "@/app/lib/use-case-pages";

type WorkPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getUseCaseSlugs("work").map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: WorkPageProps): Promise<Metadata> {
  const { slug } = await params;
  return getUseCaseMetadata("work", slug);
}

export default async function WorkPage({ params }: WorkPageProps) {
  const { slug } = await params;
  return <UseCaseLandingPage group="work" slug={slug} />;
}
