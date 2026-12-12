"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, CreditCard, HelpCircle, Laptop, Search, ShieldAlert } from "lucide-react";

const categories = [
  { id: "general", title: "General & Getting Started", icon: <HelpCircle />, items: [
    ["What is GreenLight?", "GreenLight is a real-time multiplayer quiz platform where hosts launch rooms and players join instantly in their browser."],
    ["Do players need an account?", "No. Players enter a Game PIN, select a nickname, and join the lobby."],
    ["What are the platform categories?", "Work, School, Home, and Study cover training, classrooms, family games, and self-paced practice."],
  ]},
  { id: "hosting", title: "Hosting & Creating Quizzes", icon: <Laptop />, items: [
    ["How do I host a match?", "Create a quiz in your dashboard, save it, then choose Host Live to generate a room PIN."],
    ["Is there a player limit?", "Starter rooms support small groups. Upgraded plans expand limits for larger events."],
    ["Can I add media?", "You can add images and media to questions when configuring your quiz."],
  ]},
  { id: "billing", title: "Subscriptions & Billing", icon: <CreditCard />, items: [
    ["How do I manage billing?", "Open Billing & Upgrades from your profile to view packages, invoices, and payment details."],
    ["Are payments secure?", "Transactions are processed securely through Stripe. Card numbers are not stored by GreenLight."],
    ["What is the refund policy?", "Subscriptions remain active until the end of the billing cycle after cancellation. Payments are generally non-refundable."],
  ]},
  { id: "troubleshooting", title: "Troubleshooting", icon: <ShieldAlert />, items: [
    ["Why did players disconnect?", "Check for restrictive networks or firewalls blocking WebSocket connections, then re-enter the active PIN."],
    ["Why is audio missing?", "Browsers may require a tap or click before enabling audio. Interact with the screen once to start it."],
    ["Why are dashboard metrics stale?", "Log out, clear cached browser state, and sign back in. Use an updated browser if issues remain."],
  ]},
] as const;

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const query = searchQuery.trim().toLowerCase();
  const filtered = categories.map((category) => ({
    ...category,
    items: category.items.filter(([question, answer]) =>
      `${question} ${answer}`.toLowerCase().includes(query),
    ),
  })).filter((category) => category.items.length);

  return (
    <main id="help-center" className="marketing-page marketing-page--narrow">
      <header id="help-center-header" className="marketing-hero">
        <span className="marketing-eyebrow">Self-service support</span>
        <h1>Help <em>Center</em></h1>
        <p>Find answers about hosting, billing, and troubleshooting.</p>
        <label className="marketing-search">
          <Search />
          <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search help articles..." />
        </label>
      </header>

      <div id="help-center-layout" className="help-layout">
        <nav id="help-center-categories" className="help-nav" aria-label="Help categories">
          {categories.map((category) => (
            <a href={`#${category.id}`} key={category.id}>{category.icon}<span>{category.title}</span></a>
          ))}
        </nav>
        <section id="help-center-results" className="help-results">
          {filtered.length === 0 ? (
            <article className="marketing-card"><h2>No matching articles</h2><p>Try a different keyword or contact support.</p></article>
          ) : filtered.map((category) => (
            <section id={category.id} className="help-category" key={category.id}>
              <h2>{category.icon}{category.title}</h2>
              {category.items.map(([question, answer]) => (
                <details className="help-item" key={question}>
                  <summary>{question}<ChevronDown /></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </section>
          ))}
          <article id="help-center-support" className="marketing-cta marketing-cta--compact">
            <h2>Still need assistance?</h2>
            <p>Submit a direct support ticket to our technical team.</p>
            <Link className="marketing-button" href="/contact-us">Submit support ticket</Link>
          </article>
        </section>
      </div>
    </main>
  );
}
