"use client";

import { useState } from "react";
import { Building2, Check, Save } from "lucide-react";
import { ArenaInput } from "@/app/components/common/ArenaInput";
import { hostApi } from "@/app/lib/host-api";

export default function SetupWorkspacePage() {
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await hostApi.updateOrganizationProfile({
        name: String(form.get("organization_name") ?? ""),
        industry: String(form.get("workspace_type") ?? ""),
      });
      setSaved(true);
    } catch {
      setError("Unable to save workspace settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main id="setup-workspace" className="host-page">
      <header id="setup-workspace-header" className="host-page__header"><div><span className="host-eyebrow">Workspace</span><h1>Setup workspace</h1><p>Configure the organization that will host your arenas.</p></div></header>
      <form id="setup-workspace-form" className="host-form" onSubmit={submit}>
        {saved && <p className="host-form__success" role="status"><Check /> Workspace settings saved.</p>}
        {error && <p className="host-form__error" role="alert">{error}</p>}
        <div className="host-profile-avatar"><span><Building2 /></span><div><strong>Organization</strong><p>Workspace details</p></div></div>
        <ArenaInput label="Organization name" name="organization_name" required placeholder="Greenlight Team" />
        <ArenaInput label="Workspace type" name="workspace_type" required placeholder="School, business, or community" />
        <button className="host-primary-button" type="submit" disabled={saving}><Save /> {saving ? "Saving..." : "Save workspace"}</button>
      </form>
    </main>
  );
}
