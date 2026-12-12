"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Save, UserRound } from "lucide-react";
import { hostApi } from "@/app/lib/host-api";
import { ArenaInput } from "@/app/components/common/ArenaInput";

export default function HostProfilePage() {
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    hostApi.getProfile().then(setProfile).catch(() => setMessage("Unable to load your profile.")).finally(() => setLoading(false));
  }, []);

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const updated = await hostApi.updateProfile({
        username: form.get("username"),
        email: form.get("email"),
        phone_number: form.get("phone_number"),
      });
      setProfile(updated);
      setMessage("Profile updated.");
    } catch {
      setMessage("Unable to update your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main id="host-profile" className="host-page host-page--narrow">
      <header id="host-profile-header" className="host-page__header"><div><span className="host-eyebrow">Account</span><h1>Profile</h1><p>Manage your host identity and contact details.</p></div></header>
      {loading ? <div className="host-loading">Loading profile...</div> : (
        <form id="host-profile-form" className="host-form" onSubmit={saveProfile}>
          {message && <p className={message.includes("updated") ? "host-form__success" : "host-form__error"} role="status">{!message.includes("updated") && <AlertCircle />}{message}</p>}
          <div className="host-profile-avatar"><span><UserRound /></span><div><strong>{String(profile.username || "Host")}</strong><p>{String(profile.email || "")}</p></div></div>
          <ArenaInput label="Username" name="username" defaultValue={String(profile.username || "")} required />
          <ArenaInput label="Email" name="email" type="email" defaultValue={String(profile.email || "")} required />
          <ArenaInput label="Phone number" name="phone_number" type="tel" defaultValue={String(profile.phone_number || "")} />
          <button className="host-primary-button" type="submit" disabled={saving}><Save /> {saving ? "Saving..." : "Save profile"}</button>
        </form>
      )}
    </main>
  );
}
