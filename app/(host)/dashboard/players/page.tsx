"use client";

import { useEffect, useState } from "react";
import { Search, Users } from "lucide-react";
import { hostApi, type HostPlayer } from "@/app/lib/host-api";

export default function PlayersPage() {
  const [players, setPlayers] = useState<HostPlayer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hostApi.listPlayers(0, 100, search).then(setPlayers).finally(() => setLoading(false));
  }, [search]);

  return (
    <main id="host-participants" className="host-page">
      <header id="host-participants-header" className="host-page__header"><div><span className="host-eyebrow">Audience</span><h1>Participants</h1><p>Review participant performance across arenas.</p></div></header>
      <section id="host-participants-tools" className="host-toolbar"><label><Search /><input value={search} onChange={(event) => { setLoading(true); setSearch(event.target.value); }} placeholder="Search participants" /></label><article><Users /><div><span>Total</span><strong>{loading ? "—" : players.length}</strong></div></article></section>
      <section id="host-participants-list" className="host-section">
        {loading ? <div className="host-loading">Loading participants...</div> : players.length === 0 ? <article className="host-empty host-empty--compact"><Users /><h2>No participants found</h2><p>Try another search or invite players to an arena.</p></article> : (
          <div className="host-player-list">{players.map((player) => (
            <article className="host-player-row" key={player.id}><span className="host-player-row__avatar">{player.username?.slice(0, 1).toUpperCase()}</span><div><strong>{player.username}</strong><span>{player.arena_name || "Arena participant"}</span></div><b>{player.score ?? 0} pts</b></article>
          ))}</div>
        )}
      </section>
    </main>
  );
}
