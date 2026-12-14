import type { Metadata } from "next";
import { UseCaseLandingPage } from "@/app/components/marketing/UseCaseLandingPage";
import {
  getUseCaseMetadata,
  getUseCaseSlugs,
} from "@/app/lib/use-case-pages";

type StudyPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getUseCaseSlugs("study").map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: StudyPageProps): Promise<Metadata> {
  const { slug } = await params;
  return getUseCaseMetadata("study", slug);
}

export default async function StudyPage({ params }: StudyPageProps) {
  const { slug } = await params;
  return <UseCaseLandingPage group="study" slug={slug} />;
}
