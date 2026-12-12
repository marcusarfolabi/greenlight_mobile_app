"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Gamepad2 } from "lucide-react";
import { playerApi, type PlayerArena } from "@/app/lib/player-api";
import { ArenaCard } from "@/app/components/common/ArenaCard";
import { ArenaRail } from "@/app/components/common/ArenaRail";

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
        <ArenaRail label="Arena registry">
          {arenas.map((arena) => (
            <ArenaCard
              key={arena.id}
              id={arena.id}
              name={arena.arena_name}
              href="/play"
              isPublic={arena.is_public}
              accessCode={arena.access_code}
              questionCount={arena.total_questions}
              playerCount={arena.total_players}
              variant="player"
            />
          ))}
        </ArenaRail>
      )}
    </main>
  );
}
