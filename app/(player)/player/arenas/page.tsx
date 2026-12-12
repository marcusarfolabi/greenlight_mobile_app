"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Gamepad2, Trophy, Users } from "lucide-react";
import { playerApi, type PlayerArena } from "@/app/lib/player-api";

export default function PlayerArenasPage() {
  const [arenas, setArenas] = useState<PlayerArena[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    playerApi.listArenas(0, 50).then(setArenas).catch(() => setArenas([])).finally(() => setLoading(false));
  }, []);

  return (
    <main id="player-arenas" className="player-page">
      <header className="player-page__header">
        <div><span className="player-eyebrow">Arena registry</span><h1>Arenas</h1><p>Browse active and upcoming quiz sessions.</p></div>
        <Link className="player-primary-button" href="/play"><Gamepad2 /> Enter code</Link>
      </header>

      {loading ? (
        <div className="player-loading">Loading arenas...</div>
      ) : arenas.length === 0 ? (
        <article className="player-empty"><Gamepad2 /><h2>No arenas available</h2><p>Enter a play code to join a live arena.</p><Link className="player-primary-button" href="/play">Join game</Link></article>
      ) : (
        <div className="player-arena-grid">
          {arenas.map((arena) => (
            <Link className="player-arena-card" href="/play" key={arena.id}>
              <div className="player-arena-card__top"><span>{arena.is_public ? "Public" : "Private"}</span>{arena.access_code && <strong>#{arena.access_code}</strong>}</div>
              <h2>{arena.arena_name}</h2>
              <div className="player-arena-card__meta"><span><Trophy /> {arena.total_questions} questions</span><span><Users /> {arena.total_players} players</span></div>
              <span className="player-card-link">Enter arena <ArrowRight /></span>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
