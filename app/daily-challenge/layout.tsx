import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Daily Quiz Challenge",
  description:
    "Play Greenlight Quiz's daily challenge, compare your result on the opt-in leaderboard, and share the challenge with friends.",
  alternates: { canonical: "/daily-challenge" },
};

export default function DailyChallengeLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
