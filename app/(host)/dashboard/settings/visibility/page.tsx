"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { hostApi } from "@/app/lib/host-api";

export default function VisibilitySettingsPage() {
  const [publicProfile, setPublicProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const save = async () => { setSaving(true); await hostApi.updateOrganizationSettings({ public_profile: publicProfile }).catch(() => undefined); setSaving(false); };
  return (
    <main id="settings-visibility" className="host-page host-page--narrow"><header id="settings-visibility-header" className="host-page__header"><div><span className="host-eyebrow">Access</span><h1>Visibility</h1><p>Control who can discover your workspace.</p></div></header>
      <section id="settings-visibility-options" className="host-form"><label className="host-toggle"><input type="checkbox" checked={publicProfile} onChange={(event) => setPublicProfile(event.target.checked)} /><span><strong>Public workspace profile</strong><small>Allow players to see your organization profile.</small></span></label><button className="host-primary-button" type="button" onClick={save} disabled={saving}><Save /> {saving ? "Saving..." : "Save visibility"}</button></section>
    </main>
  );
}
