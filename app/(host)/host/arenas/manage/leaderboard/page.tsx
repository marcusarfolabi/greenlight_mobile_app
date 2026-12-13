"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Trophy } from "lucide-react";
import { hostApi, type ArenaScoreboardEntry } from "@/app/lib/host-api";
import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";
import { ArenaPlayerAvatar } from "@/app/components/common/ArenaPlayerAvatar";

function LeaderboardContent() {
  const arenaId = useSearchParams().get("arenaId") || "";
  const [rows, setRows] = useState<ArenaScoreboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!arenaId) return;
    hostApi.getArenaScoreboard(arenaId).then(setRows).finally(() => setLoading(false));
  }, [arenaId]);
  return <main id={`arena-leaderboard-${arenaId}`} className="host-page"><ArenaBackButton arenaId={arenaId} /><header id="arena-leaderboard-header" className="host-page__header"><div><h1>Leaderboard</h1><p>Review scores and podium placements.</p></div></header><section id="arena-leaderboard-list" className="host-leaderboard">{!arenaId ? <article className="host-empty host-empty--compact"><h2>Arena unavailable</h2><p>Arena ID is missing.</p></article> : loading ? <div className="host-loading">Loading leaderboard...</div> : rows.length ? <div className="host-player-list">{rows.map((row) => <article className="host-player-row host-player-row--leaderboard" key={row.player_id}><span className="host-player-row__rank">{row.rank || "-"}</span><ArenaPlayerAvatar className="host-player-row__avatar" name={row.username} avatar={row.avatar} /><div><strong>{row.username || "Player"}</strong><span>{row.answers_correct}/{row.answers_total} correct</span></div><b>{row.total_score} pts</b></article>)}</div> : <article className="host-empty host-empty--compact"><Trophy /><h2>Results will appear here</h2><p>Rankings update as participants complete the arena.</p></article>}</section></main>;
}
export default function LeaderboardPage() { return <Suspense fallback={<main className="host-page" />}><LeaderboardContent /></Suspense>; }
