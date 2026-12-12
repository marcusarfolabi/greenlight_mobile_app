import { Trophy } from "lucide-react";

export function generateStaticParams() { return [{ arenaId: "demo" }]; }

export default async function ArenaLeaderboardPage({ params }: { params: Promise<{ arenaId: string }> }) {
  const { arenaId } = await params;
  return (
    <main id={`arena-leaderboard-${arenaId}`} className="host-page host-page--narrow">
      <header id="arena-leaderboard-header" className="host-page__header"><div><span className="host-eyebrow">Final rankings</span><h1>Leaderboard</h1><p>Review scores and podium placements.</p></div></header>
      <section id="arena-leaderboard-list" className="host-leaderboard"><article className="host-empty host-empty--compact"><Trophy /><h2>Results will appear here</h2><p>Rankings update as participants complete the arena.</p></article></section>
    </main>
  );
}
