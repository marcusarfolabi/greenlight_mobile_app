"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, Clock, PlayCircle, Star, User } from "lucide-react";

const events = [
  { id: "ev-1", category: "work", badge: "Enterprise", title: "Transforming hybrid workforces with live gamified training", description: "Use multiplayer analytics and custom icebreakers to improve remote onboarding.", date: "July 14, 2026", time: "10:00 AM EST", duration: "45 min", host: "Sarah Jenkins", status: "live" },
  { id: "ev-2", category: "school", badge: "K-12", title: "Formative assessments that students look forward to", description: "Design diagnostic quiz stacks without creating test anxiety.", date: "July 22, 2026", time: "2:00 PM EST", duration: "60 min", host: "Dr. Marcus Vance", status: "upcoming" },
  { id: "ev-3", category: "study", badge: "Higher Ed", title: "Maximizing exam prep retention", description: "Configure feedback routines and spaced-repetition practice modes.", date: "August 5, 2026", time: "11:00 AM EST", duration: "45 min", host: "Elena Rostova", status: "upcoming" },
  { id: "ev-4", category: "home", badge: "Community", title: "Curating memorable virtual game nights", description: "Format trivia lobbies and manage leaderboards for family and friends.", date: "August 12, 2026", time: "7:00 PM EST", duration: "30 min", host: "Chris Miller", status: "on-demand" },
];

export default function WebinarsPage() {
  const [activeTab, setActiveTab] = useState("all");
  const filtered = activeTab === "all" ? events : events.filter((event) => event.category === activeTab);
  const tabs = [["all", "All"], ["work", "Work"], ["school", "School"], ["home", "Home"], ["study", "Study"]];

  return (
    <main id="webinars" className="marketing-page">
      <header id="webinars-header" className="marketing-hero">
        <span className="marketing-eyebrow">Masterclasses</span>
        <h1>Webinars & <em>masterclasses</em></h1>
        <p>Learn how to build engagement workflows that keep audiences active from lobby to podium.</p>
      </header>

      <article id="featured-masterclass" className="webinar-feature">
        <div className="webinar-feature__visual"><PlayCircle /><span>Featured session</span></div>
        <div>
          <span className="marketing-eyebrow"><Star /> Global masterclass</span>
          <h2>The science of interactive learning</h2>
          <p>Discover how pacing, score loops, and layout customizations sustain participant energy.</p>
          <div className="webinar-meta"><span><Calendar /> July 8, 2026</span><span><Clock /> 1:00 PM EST</span></div>
          <Link className="marketing-button" href="/signup">Secure free ticket</Link>
        </div>
      </article>

      <div id="webinar-tabs" className="webinar-tabs" aria-label="Filter events">
        {tabs.map(([id, label]) => (
          <button className={activeTab === id ? "is-active" : ""} onClick={() => setActiveTab(id)} key={id}>{label}</button>
        ))}
      </div>

      <section id="webinar-events" className="webinar-grid" aria-label="Events">
        {filtered.map((event) => (
          <article className="webinar-card" key={event.id}>
            <div className="webinar-card__top"><span>{event.badge}</span>{event.status === "live" && <b>Live</b>}</div>
            <h2>{event.title}</h2>
            <p>{event.description}</p>
            <div className="webinar-host"><User />{event.host}</div>
            <div className="webinar-card__meta"><span><small>Date</small>{event.date.split(",")[0]}</span><span><small>Time</small>{event.time.split(" ")[0]}</span><span><small>Length</small>{event.duration}</span></div>
            <Link className="marketing-button marketing-button--secondary" href={event.status === "on-demand" ? "/play" : "/signup"}>{event.status === "on-demand" ? "Watch on-demand" : "Register for access"}</Link>
          </article>
        ))}
      </section>

      <div id="webinars-cta" className="marketing-cta">
        <h2>Never miss an event</h2>
        <p>Get updates on new masterclasses and platform walkthroughs.</p>
        <Link className="marketing-button" href="/signup">Join mailing list</Link>
      </div>
    </main>
  );
}
