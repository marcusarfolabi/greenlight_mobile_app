import { Pause, Play, SkipForward, Users } from "lucide-react";

export function generateStaticParams() { return [{ arenaId: "demo" }]; }

export default async function ArenaControlPage({ params }: { params: Promise<{ arenaId: string }> }) {
  const { arenaId } = await params;
  return (
    <main id={`arena-control-${arenaId}`} className="host-page host-page--narrow">
      <header id="arena-control-header" className="host-page__header"><div><span className="host-eyebrow">Live control</span><h1>Control room</h1><p>Manage the active arena round.</p></div></header>
      <section id="arena-control-state" className="host-control"><div className="host-control__round"><span>Round</span><strong>01</strong></div><h2>Waiting for the arena to begin</h2><div className="host-control__buttons"><button type="button"><Play /> Start</button><button type="button"><Pause /> Pause</button><button type="button"><SkipForward /> Next</button></div><div className="host-control__players"><Users /><span><strong>0</strong><small>Participants</small></span></div></section>
    </main>
  );
}
