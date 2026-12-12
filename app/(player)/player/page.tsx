"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Gamepad2, Trophy, Users } from "lucide-react";
import { playerApi, type PlayerArena } from "@/app/lib/player-api";
import { useAuthStore } from "../../stores/use-auth-store";

export default function PlayerPage() {
  const user = useAuthStore((state) => state.user);
  const [arenas, setArenas] = useState<PlayerArena[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    playerApi.listArenas(0, 5).then(setArenas).catch(() => setArenas([])).finally(() => setLoading(false));
  }, []);

  return (
    <main id="player-overview" className="player-page">
      <header className="player-page__header">
        <div>
          <span className="player-eyebrow">Player dashboard</span>
          <h1>Welcome, {user?.username?.split(" ")[0] || "Player"}</h1>
          <p>Find an arena and make every round count.</p>
        </div>
        <Link className="player-primary-button" href="/play"><Gamepad2 /> Join a game</Link>
      </header>

      <section className="player-section" aria-labelledby="recent-arenas-title">
        <div className="player-section__heading">
          <div><span>Discover</span><h2 id="recent-arenas-title">Available arenas</h2></div>
          <Link href="/player/arenas">View all <ArrowRight /></Link>
        </div>

        {loading ? (
          <div className="player-loading">Loading arenas...</div>
        ) : arenas.length === 0 ? (
          <article className="player-empty">
            <Gamepad2 />
            <h2>No arenas available</h2>
            <p>When an arena opens, it will appear here.</p>
            <Link className="player-primary-button" href="/play">Enter play code</Link>
          </article>
        ) : (
          <div className="player-arena-grid">
            {arenas.map((arena) => (
              <Link className="player-arena-card" href="/play" key={arena.id}>
                <div className="player-arena-card__top">
                  <span>{arena.is_public ? "Public" : "Private"}</span>
                  {arena.access_code && <strong>#{arena.access_code}</strong>}
                </div>
                <h2>{arena.arena_name}</h2>
                <div className="player-arena-card__meta">
                  <span><Trophy /> {arena.total_questions} questions</span>
                  <span><Users /> {arena.total_players} players</span>
                </div>
                <span className="player-card-link">Enter arena <ArrowRight /></span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
