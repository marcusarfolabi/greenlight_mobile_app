"use client";

import { useEffect, useState } from "react";
import { Bot, Sparkles } from "lucide-react";
import { hostApi } from "@/app/lib/host-api";

export default function AIUsagePage() {
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  useEffect(() => { hostApi.getOrganizationSettings().then(setSettings).catch(() => setSettings({})).finally(() => setLoading(false)); }, []);
  return (
    <main id="settings-ai-usage" className="host-page host-page--narrow"><header id="settings-ai-usage-header" className="host-page__header"><div><span className="host-eyebrow">AI tools</span><h1>AI usage</h1><p>Review question-generation usage and limits.</p></div></header>
      <section id="settings-ai-summary" className="host-stats"><article className="host-stat"><span className="host-stat__icon host-stat__icon--green"><Bot /></span><div><span>Status</span><strong>{loading ? "—" : settings.use_ai_for_arenas ? "Enabled" : "Disabled"}</strong></div></article><article className="host-stat"><span className="host-stat__icon host-stat__icon--yellow"><Sparkles /></span><div><span>Available credits</span><strong>{loading ? "—" : String(settings.ai_tokens ?? 0)}</strong></div></article></section>
    </main>
  );
}
