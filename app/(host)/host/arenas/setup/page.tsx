"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save } from "lucide-react";
import { ArenaInput } from "@/app/components/common/ArenaInput";
import { ArenaTextarea } from "@/app/components/common/ArenaTextarea";
import { hostApi } from "@/app/lib/host-api";

export default function SetupArenaPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    const form = new FormData(event.currentTarget);
    try {
      const arena = await hostApi.createArena({
        arena_name: String(form.get("arena_name")),
        is_public: form.get("is_public") === "on",
        questions: [{
          prompt_text: String(form.get("prompt_text")),
          point_value: 10,
          time_limit_seconds: 30,
          type: "multiple_choice",
          options: String(form.get("options")).split(",").map((option) => option.trim()).filter(Boolean),
          correct_option_index: 0,
          correct_answers: [],
          correct_answer_string: "",
          is_ai_generated: false,
        }],
      });
      router.push(`/host/arenas/manage?arenaId=${encodeURIComponent(arena.id)}`);
    } catch {
      setError("The arena could not be created.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main id="setup-arena" className="host-page host-page--narrow">
      <header id="setup-arena-header" className="host-page__header"><div><span className="host-eyebrow">New session</span><h1>Setup arena</h1><p>Create a live quiz and add your first question.</p></div></header>
      <form id="setup-arena-form" className="host-form" onSubmit={submit}>
        {error && <p className="host-form__error" role="alert">{error}</p>}
        <ArenaInput label="Arena name" name="arena_name" required placeholder="Friday Quiz Night" />
        <label className="host-toggle"><input type="checkbox" name="is_public" /><span><strong>Public arena</strong><small>Allow anyone with the access link to join.</small></span></label>
        <ArenaTextarea label="First question" name="prompt_text" required rows={3} placeholder="Ask a clear question" />
        <ArenaTextarea label="Answer options" name="options" required rows={3} placeholder="London, Paris, Rome, Madrid" />
        <p className="host-form__hint">Separate answer options with commas. The first option is marked as correct.</p>
        <button className="host-primary-button" type="submit" disabled={saving}>{saving ? <Save /> : <Plus />} {saving ? "Creating..." : "Create arena"}</button>
      </form>
    </main>
  );
}
