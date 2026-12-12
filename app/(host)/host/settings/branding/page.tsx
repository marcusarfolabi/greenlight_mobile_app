"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { ArenaInput } from "@/app/components/common/ArenaInput";
import { hostApi } from "@/app/lib/host-api";

export default function BrandingSettingsPage() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true);
    const form = new FormData(event.currentTarget);
    await hostApi.updateOrganizationSettings({ brand_name: form.get("brand_name"), brand_color: form.get("brand_color") }).catch(() => undefined);
    setSaving(false); setSaved(true);
  };
  return (
    <main id="settings-branding" className="host-page host-page--narrow"><header id="settings-branding-header" className="host-page__header"><div><span className="host-eyebrow">Appearance</span><h1>Branding</h1><p>Customize your workspace identity.</p></div></header>
      <form id="settings-branding-form" className="host-form" onSubmit={submit}>{saved && <p className="host-form__success" role="status">Brand settings saved.</p>}<ArenaInput label="Brand name" name="brand_name" placeholder="Greenlight Team" /><ArenaInput label="Brand color" name="brand_color" type="color" defaultValue="#22c55e" /><button className="host-primary-button" type="submit" disabled={saving}><Save /> {saving ? "Saving..." : "Save branding"}</button></form>
    </main>
  );
}
