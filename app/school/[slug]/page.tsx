import type { Metadata } from "next";
import { UseCaseLandingPage } from "@/app/components/marketing/UseCaseLandingPage";
import {
  getUseCaseMetadata,
  getUseCaseSlugs,
} from "@/app/lib/use-case-pages";

type SchoolPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getUseCaseSlugs("school").map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: SchoolPageProps): Promise<Metadata> {
  const { slug } = await params;
  return getUseCaseMetadata("school", slug);
}

export default async function SchoolPage({ params }: SchoolPageProps) {
  const { slug } = await params;
  return <UseCaseLandingPage group="school" slug={slug} />;
}
