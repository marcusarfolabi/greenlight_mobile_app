"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Play, Users } from "lucide-react";
import { hostApi, type ArenaDetail, type ArenaLobby } from "@/app/lib/host-api";
import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";

function StartContent() {
  const arenaId = useSearchParams().get("arenaId") || "";
  const [arena, setArena] = useState<ArenaDetail | null>(null);
  const [lobby, setLobby] = useState<ArenaLobby | null>(null);
  useEffect(() => {
    if (!arenaId) return;
    hostApi.getArena(arenaId).then((data) => {
      setArena(data);
      return hostApi.getArenaLobby(data.access_code);
    }).then(setLobby).catch(() => undefined);
  }, [arenaId]);
  useEffect(() => {
    if (!arena?.access_code) return;
    const interval = window.setInterval(() => {
      hostApi.getArenaLobby(arena.access_code!).then(setLobby).catch(() => undefined);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [arena]);
  const startCountdown = async () => {
    await hostApi.startArenaCountdown(arenaId, 30);
  };
  return <main id={`arena-start-${arenaId}`} className="host-page"><ArenaBackButton arenaId={arenaId} /><header id="arena-start-header" className="host-page__header"><div><h1>{arena?.arena_name || "Start arena"}</h1><p>Open the lobby and wait for participants.</p></div></header><section id="arena-start-lobby" className="host-lobby"><div className="host-lobby__pin"><span>Lobby access</span><strong>{arena ? `#${arena.access_code}` : "• • • •"}</strong></div><div className="host-lobby__status"><Users /><span><strong>{lobby?.total_players ?? 0} players</strong><small>Waiting in lobby</small></span></div><button type="button" className="host-primary-button" onClick={startCountdown}><Play /> Start countdown</button><Link className="host-primary-button" href={`/host/arenas/manage/control?arenaId=${encodeURIComponent(arenaId)}`}><Play /> Open control room</Link></section></main>;
}
export default function StartPage() { return <Suspense fallback={<main className="host-page" />}><StartContent /></Suspense>; }
