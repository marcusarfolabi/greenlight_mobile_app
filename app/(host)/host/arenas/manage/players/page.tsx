"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Users } from "lucide-react";
import { hostApi, type HostPlayer } from "@/app/lib/host-api";
import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";
import { ArenaPlayerAvatar } from "@/app/components/common/ArenaPlayerAvatar";

function PlayersContent() {
  const arenaId = useSearchParams().get("arenaId") || "";
  const [players, setPlayers] = useState<HostPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!arenaId) return;
    hostApi.listArenaPlayers(arenaId).then(setPlayers).finally(() => setLoading(false));
  }, [arenaId]);
  return <main id={`arena-players-${arenaId}`} className="host-page"><ArenaBackButton arenaId={arenaId} /><header id="arena-players-header" className="host-page__header"><div><h1>Participants</h1><p>People who joined this arena.</p></div></header><section id="arena-players-list" className="host-section">{!arenaId ? <article className="host-empty host-empty--compact"><h2>Arena unavailable</h2><p>Arena ID is missing.</p></article> : loading ? <div className="host-loading">Loading participants...</div> : players.length ? <div className="host-player-list">{players.map((player) => <article className="host-player-row" key={player.id}><ArenaPlayerAvatar className="host-player-row__avatar" name={player.username} avatar={player.avatar} /><div><strong>{player.username}</strong><span>{player.status || "joined"}</span></div><b>{player.score ?? 0} pts</b></article>)}</div> : <article className="host-empty host-empty--compact"><Users /><h2>No participants yet</h2><p>They will appear here after joining.</p></article>}</section></main>;
}
export default function PlayersPage() { return <Suspense fallback={<main className="host-page" />}><PlayersContent /></Suspense>; }
