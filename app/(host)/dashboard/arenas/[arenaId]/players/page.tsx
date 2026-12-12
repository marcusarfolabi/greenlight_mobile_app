import { Users } from "lucide-react";

export function generateStaticParams() { return [{ arenaId: "demo" }]; }

export default async function ArenaPlayersPage({ params }: { params: Promise<{ arenaId: string }> }) {
  const { arenaId } = await params;
  return (
    <main id={`arena-players-${arenaId}`} className="host-page host-page--narrow">
      <header id="arena-players-header" className="host-page__header"><div><span className="host-eyebrow">Arena audience</span><h1>Participants</h1><p>People who joined this arena.</p></div></header>
      <section id="arena-players-list" className="host-section"><article className="host-empty host-empty--compact"><Users /><h2>No participants yet</h2><p>They will appear here after joining.</p></article></section>
    </main>
  );
}
