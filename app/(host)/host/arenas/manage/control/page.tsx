"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Pause, Play, SkipForward, Users } from "lucide-react";
import { hostApi, type ArenaDetail, type ArenaLobby } from "@/app/lib/host-api";
import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";

function ControlContent() {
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
  return <main id={`arena-control-${arenaId}`} className="host-page"><ArenaBackButton arenaId={arenaId} /><header id="arena-control-header" className="host-page__header"><div><h1>{arena?.arena_name || "Control room"}</h1><p>{arena ? `Lobby #${arena.access_code}` : "Manage the active arena round."}</p></div></header><section id="arena-control-state" className="host-control"><div className="host-control__round"><span>Round</span><strong>01</strong></div><h2>Waiting for the arena to begin</h2><div className="host-control__buttons"><button type="button" onClick={startCountdown}><Play /> Start</button><button type="button"><Pause /> Pause</button><button type="button"><SkipForward /> Next</button></div><div className="host-control__players"><Users /><span><strong>{lobby?.total_players ?? 0}</strong><small>Participants</small></span></div></section></main>;
}
export default function ControlPage() { return <Suspense fallback={<main className="host-page" />}><ControlContent /></Suspense>; }
