"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Gamepad2, Plus, Trophy, Users, Zap } from "lucide-react";
import { hostApi, type ArenaSummary } from "@/app/lib/host-api";
import { ArenaCard } from "@/app/components/common/ArenaCard";
import { ArenaRail } from "@/app/components/common/ArenaRail";

export default function ArenasPage() {
  const [arenas, setArenas] = useState<ArenaSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hostApi.listArenas(0, 50).then(setArenas).finally(() => setLoading(false));
  }, []);

  const totalPlayers = arenas.reduce((sum, arena) => sum + arena.total_players, 0);

  return (
    <main id="host-arenas" className="host-page">
      <header id="host-arenas-header" className="host-page__header"><div><span className="host-eyebrow">Arena management</span><h1>Arenas</h1><p>Manage live and draft sessions.</p></div><Link className="host-primary-button" href="/host/arenas/setup"><Plus /> Setup new</Link></header>
      <section id="host-arenas-stats" className="host-stats host-stats--four host-stats--scrollable">
        <article className="host-stat"><span className="host-stat__icon host-stat__icon--blue"><Users /></span><div><span>Players</span><strong>{loading ? "—" : totalPlayers}</strong></div></article>
        <article className="host-stat"><span className="host-stat__icon host-stat__icon--yellow"><Zap /></span><div><span>Live</span><strong>{loading ? "—" : arenas.filter((arena) => arena.total_players > 0).length}</strong></div></article>
        <article className="host-stat"><span className="host-stat__icon host-stat__icon--pink"><Gamepad2 /></span><div><span>Arenas</span><strong>{loading ? "—" : arenas.length}</strong></div></article>
        <article className="host-stat"><span className="host-stat__icon host-stat__icon--green"><Trophy /></span><div><span>Completion</span><strong>{loading ? "—" : "0%"}</strong></div></article>
      </section>
      <section id="host-arenas-list" className="host-section" aria-label="Arena list">
        {loading ? <div className="host-loading">Loading arenas...</div> : arenas.length === 0 ? (
          <article className="host-empty"><Gamepad2 /><h2>No arenas yet</h2><p>Create a quiz arena to get started.</p><Link className="host-primary-button" href="/host/arenas/setup"><Plus /> Setup arena</Link></article>
        ) : (
          <ArenaRail label="Arena registry">
            {arenas.map((arena) => (
              <ArenaCard
                key={arena.id}
                id={arena.id}
                name={arena.arena_name}
                href={`/host/arenas/manage?arenaId=${encodeURIComponent(arena.id)}`}
                isPublic={arena.is_public}
                accessCode={arena.access_code}
                questionCount={arena.total_questions}
                playerCount={arena.total_players}
                variant="host"
              />
            ))}
          </ArenaRail>
        )}
      </section>
    </main>
  );
}
