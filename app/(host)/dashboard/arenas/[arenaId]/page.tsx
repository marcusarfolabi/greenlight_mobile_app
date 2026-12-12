import Link from "next/link";
import { Edit3, Play, Trophy, Users } from "lucide-react";

export function generateStaticParams() { return [{ arenaId: "demo" }]; }

export default async function ArenaDetailPage({ params }: { params: Promise<{ arenaId: string }> }) {
  const { arenaId } = await params;
  const base = `/dashboard/arenas/${arenaId}`;
  return (
    <main id={`arena-detail-${arenaId}`} className="host-page host-page--narrow">
      <header id="arena-detail-header" className="host-page__header"><div><span className="host-eyebrow">Arena</span><h1>Arena workspace</h1><p>Manage your live quiz session.</p></div><Link className="host-primary-button" href={`${base}/start`}><Play /> Start</Link></header>
      <section id="arena-detail-actions" className="host-action-grid">
        <Link id="arena-detail-control" href={`${base}/control`}><Play /><span><strong>Control room</strong><small>Manage live rounds</small></span></Link>
        <Link id="arena-detail-edit" href={`${base}/edit`}><Edit3 /><span><strong>Edit arena</strong><small>Update questions</small></span></Link>
        <Link id="arena-detail-players" href={`${base}/players`}><Users /><span><strong>Participants</strong><small>View joined players</small></span></Link>
        <Link id="arena-detail-leaderboard" href={`${base}/leaderboard`}><Trophy /><span><strong>Leaderboard</strong><small>View rankings</small></span></Link>
      </section>
      <section id="arena-detail-questions" className="host-section"><div className="host-section__heading"><div><span>Question set</span><h2>Questions</h2></div></div><article className="host-empty host-empty--compact"><p>Arena questions will load when this arena is opened.</p></article></section>
    </main>
  );
}
