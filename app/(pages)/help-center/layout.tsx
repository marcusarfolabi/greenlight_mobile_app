import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help Center",
  description: "Find answers about Greenlight Quiz hosting, billing, accounts, and troubleshooting.",
  alternates: { canonical: "/help-center" },
};

export default function HelpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
