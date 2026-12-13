"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { Save } from "lucide-react";
import { ArenaInput } from "@/app/components/common/ArenaInput";
import { hostApi, type ArenaDetail } from "@/app/lib/host-api";
import { ArenaQuestionTable, type EditableArenaQuestion } from "@/app/components/common/ArenaQuestionTable";
import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";

function EditContent() {
  const arenaId = useSearchParams().get("arenaId") || "";
  const router = useRouter();
  const [arena, setArena] = useState<ArenaDetail | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [questions, setQuestions] = useState<EditableArenaQuestion[]>([]);

  useEffect(() => {
    if (arenaId) {
      hostApi.getArena(arenaId).then((data) => {
        setArena(data);
        setQuestions(data.questions || []);
      }).catch(() => {
        setMessage("Could not load this arena.");
        toast.error("Could not load this arena.");
      });
    }
  }, [arenaId]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!arena) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setMessage("");
    try {
      await hostApi.updateArena(arenaId, {
        arena_name: String(form.get("arena_name")),
        is_public: form.get("is_public") === "on",
        questions,
      });
      toast.success("Arena updated.");
      router.replace(`/host/arenas/manage?arenaId=${encodeURIComponent(arenaId)}`);
    } catch {
      toast.error("Could not update this arena. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!arena) return <main className="host-page"><div className="host-loading">{message || "Loading arena..."}</div></main>;

  return (
    <main id={`arena-edit-${arenaId}`} className="host-page">
      <ArenaBackButton arenaId={arenaId} />
      <header id="arena-edit-header" className="host-page__header"><div><h1>Edit arena</h1><p>Update arena identity, visibility, and questions.</p></div></header>
      <form id="arena-edit-form" className="host-form" onSubmit={submit}>
        <ArenaInput label="Arena name" name="arena_name" defaultValue={arena.arena_name} required />
        <label className="host-toggle"><input type="checkbox" name="is_public" defaultChecked={arena.is_public} /><span><strong>Public arena</strong><small>Players can discover this arena.</small></span></label>
        <section className="host-section arena-question-editor">
          <div className="host-section__heading"><div><span>Question set</span><h2>Edit questions</h2></div></div>
          {questions.length ? (
            <ArenaQuestionTable questions={questions} onChange={setQuestions} editable />
          ) : (
            <article className="host-empty host-empty--compact"><p>No questions are currently in this arena.</p></article>
          )}
        </section>
        <button className="host-primary-button" type="submit" disabled={saving}><Save /> {saving ? "Saving..." : "Save changes"}</button>
      </form>
    </main>
  );
}
export default function EditPage() { return <Suspense fallback={<main className="host-page" />}><EditContent /></Suspense>; }
