"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { ArenaInput } from "@/app/components/common/ArenaInput";
import { hostApi } from "@/app/lib/host-api";

export default function PayoutSettingsPage() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true);
    const form = new FormData(event.currentTarget);
    await hostApi.updateOrganizationSettings({ payout_email: form.get("payout_email"), payout_method: form.get("payout_method") }).catch(() => undefined);
    setSaving(false); setSaved(true);
  };
  return (
    <main id="settings-payouts" className="host-page host-page--narrow"><header id="settings-payouts-header" className="host-page__header"><div><span className="host-eyebrow">Payments</span><h1>Payouts</h1><p>Configure how event rewards are delivered.</p></div></header>
      <form id="settings-payouts-form" className="host-form" onSubmit={submit}>{saved && <p className="host-form__success" role="status">Payout settings saved.</p>}<ArenaInput label="Payout email" name="payout_email" type="email" placeholder="finance@example.com" /><ArenaInput label="Payout method" name="payout_method" placeholder="Bank transfer or Stripe" /><button className="host-primary-button" type="submit" disabled={saving}><Save /> {saving ? "Saving..." : "Save payouts"}</button></form>
    </main>
  );
}
