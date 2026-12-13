import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import { ThemeProvider } from "./components/theme-provider";
import { AppChrome } from "./components/app-chrome";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const rubik = Rubik({
  display: "swap",
  variable: "--font-rubik",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://greenlightquiz.com"),
  title: {
    default: "Greenlight Quiz | Make every round count",
    template: "%s | Green Light Quiz",
  },
  description:
    "Create and join fast, interactive live quizzes, trivia, and competitive arenas with Greenlight Quiz.",
  applicationName: "Greenlight Quiz",
  keywords: [
    "live quiz",
    "trivia",
    "quiz app",
    "live arena",
    "team quiz",
    "classroom quiz",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://greenlightquiz.com",
    siteName: "Green Light Quiz",
    title: "Greenlight Quiz | Make every round count",
    description:
      "Create and join fast, interactive live quizzes, trivia, and competitive arenas.",
    images: [
      {
        url: "/greenlight.png",
        width: 512,
        height: 512,
        alt: "Green Light Quiz",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Greenlight Quiz | Make every round count",
    description:
      "Fast, interactive live quizzes and competitive arenas for every crowd.",
    images: ["/greenlight.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${rubik.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AppChrome>{children}</AppChrome>
          <Toaster position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
