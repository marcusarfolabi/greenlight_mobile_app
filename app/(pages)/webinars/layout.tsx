import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Webinars and Masterclasses",
  description: "Explore Greenlight Quiz webinars for work, school, home, and study.",
  alternates: { canonical: "/webinars" },
};

export default function WebinarsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
