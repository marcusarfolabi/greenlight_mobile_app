import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quiz Practice Progress",
  description:
    "Review solo quiz attempts, question accuracy, and skill-tag progress. Choose whether to sync practice results to your account.",
  alternates: { canonical: "/practice/progress" },
};

export default function PracticeProgressLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
