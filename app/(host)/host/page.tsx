"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Gamepad2, Plus, Trophy, Users, Zap } from "lucide-react";
import { hostApi, type ArenaSummary, type HostPlayer } from "@/app/lib/host-api";
import { useAuthStore } from "../../stores/use-auth-store";
import { ArenaCard } from "@/app/components/common/ArenaCard";
import { ArenaRail } from "@/app/components/common/ArenaRail";
import { MetricCard } from "@/app/components/common/MetricCard";

export default function HostDashboardPage() {
  const user = useAuthStore((state) => state.user);
  const [arenas, setArenas] = useState<ArenaSummary[]>([]);
  const [players, setPlayers] = useState<HostPlayer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([hostApi.listArenas(0, 6), hostApi.listPlayers(0, 6)])
      .then(([arenaData, playerData]) => {
        setArenas(arenaData);
        setPlayers(playerData);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalPlayers = arenas.reduce((sum, arena) => sum + (arena.total_players || 0), 0);
  const liveArenas = arenas.filter((arena) => (arena.total_players || 0) > 0).length;
  const stats = [
    { label: "Total players", value: totalPlayers, icon: Users, tone: "blue" as const, href: "/host/players" },
    { label: "Live arenas", value: liveArenas, icon: Zap, tone: "yellow" as const, href: "/host/arenas" },
    { label: "Active arenas", value: arenas.length, icon: Trophy, tone: "green" as const, href: "/host/arenas" },
  ];

  return (
    <main id="host-dashboard-overview" className="host-page">
      <header id="host-dashboard-header" className="host-page__header">
        <div><h1>Welcome back, {user?.username?.split(" ")[0] || "Host"}</h1><p>Run arenas and follow your audience in one place.</p></div>
        <Link className="host-primary-button" href="/host/arenas/setup"><Plus /> New arena</Link>
      </header>

      <section id="host-dashboard-stats" aria-label="Host statistics">
        <ArenaRail label="Host statistics">
          {stats.map((stat) => (
            <MetricCard
              key={stat.label}
              label={stat.label}
              value={loading ? "—" : stat.value}
              icon={stat.icon}
              tone={stat.tone}
              href={stat.href}
            />
          ))}
        </ArenaRail>
      </section>

      <section id="host-dashboard-arenas" className="host-section">
        <div className="host-section__heading"><div><span>Recent activity</span><h2>Your arenas</h2></div><Link href="/host/arenas">View all <ArrowRight /></Link></div>
        {loading ? <div className="host-loading">Loading arenas...</div> : arenas.length === 0 ? (
          <article className="host-empty"><Gamepad2 /><h2>No arenas yet</h2><p>Create your first live arena and invite players.</p><Link className="host-primary-button" href="/host/arenas/setup"><Plus /> Create arena</Link></article>
        ) : (
          <ArenaRail label="Your arenas">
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
                actionLabel="Open arena"
                variant="host"
              />
            ))}
          </ArenaRail>
        )}
      </section>

      <section id="host-dashboard-participants" className="host-section">
        <div className="host-section__heading"><div><span>Community</span><h2>Recent participants</h2></div><Link href="/host/players">View players <ArrowRight /></Link></div>
        {players.length === 0 ? <article className="host-empty host-empty--compact"><Users /><p>Participants will appear after they join an arena.</p></article> : (
          <div className="host-player-list">{players.slice(0, 6).map((player) => (
            <article className="host-player-row" key={player.id}><span className="host-player-row__avatar">{player.username?.slice(0, 1).toUpperCase()}</span><div><strong>{player.username}</strong><span>{player.arena_name || "Arena participant"}</span></div><b>{player.score ?? 0} pts</b></article>
          ))}</div>
        )}
      </section>
    </main>
  );
}
