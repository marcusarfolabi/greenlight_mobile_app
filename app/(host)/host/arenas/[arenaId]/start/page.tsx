import Link from "next/link";
import { Play, Users } from "lucide-react";

export function generateStaticParams() { return [{ arenaId: "demo" }]; }

export default async function StartArenaPage({ params }: { params: Promise<{ arenaId: string }> }) {
  const { arenaId } = await params;
  const base = `/dashboard/arenas/${arenaId}`;
  return (
    <main id={`arena-start-${arenaId}`} className="host-page host-page--narrow">
      <header id="arena-start-header" className="host-page__header"><div><span className="host-eyebrow">Ready to launch</span><h1>Start arena</h1><p>Open the lobby and wait for participants.</p></div></header>
      <section id="arena-start-lobby" className="host-lobby"><div className="host-lobby__pin"><span>Lobby access</span><strong>• • • •</strong></div><div className="host-lobby__status"><Users /><span><strong>0 players</strong><small>Waiting in lobby</small></span></div><Link className="host-primary-button" href={`${base}/control`}><Play /> Open control room</Link></section>
    </main>
  );
}
