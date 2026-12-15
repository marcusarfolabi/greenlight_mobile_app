import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Public Quiz Practice",
  description:
    "Browse public quizzes, play solo in timed or untimed modes, and review your answers with Greenlight Quiz.",
  alternates: { canonical: "/practice" },
};

export default function PracticeLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <div className="practice-content">{children}</div>;
}
