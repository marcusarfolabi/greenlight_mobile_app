import { Save } from "lucide-react";
import { ArenaInput } from "@/app/components/common/ArenaInput";

export function generateStaticParams() { return [{ arenaId: "demo" }]; }

export default async function EditArenaPage({ params }: { params: Promise<{ arenaId: string }> }) {
  const { arenaId } = await params;
  return (
    <main id={`arena-edit-${arenaId}`} className="host-page host-page--narrow">
      <header id="arena-edit-header" className="host-page__header"><div><span className="host-eyebrow">Arena editor</span><h1>Edit arena</h1><p>Update arena identity and visibility.</p></div></header>
      <form id="arena-edit-form" className="host-form">
        <ArenaInput label="Arena name" name="arena_name" defaultValue="" required />
        <label className="host-toggle"><input type="checkbox" name="is_public" /><span><strong>Public arena</strong><small>Players can discover this arena.</small></span></label>
        <button className="host-primary-button" type="submit"><Save /> Save changes</button>
      </form>
    </main>
  );
}
