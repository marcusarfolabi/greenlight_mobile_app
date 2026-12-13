"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Save, UserRound } from "lucide-react";
import { hostApi } from "@/app/lib/host-api";
import { ArenaInput } from "@/app/components/common/ArenaInput";

export default function PlayerProfilePage() {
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
        username: String(form.get("username") ?? ""),
        email: String(form.get("email") ?? ""),
        phone_number: String(form.get("phone_number") ?? ""),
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
    <main id="player-profile" className="player-page player-page--narrow">
      <header className="player-page__header"><div><span className="player-eyebrow">Account</span><h1>Profile</h1><p>Manage your player identity and contact details.</p></div></header>
      {loading ? <div className="player-loading">Loading profile...</div> : (
        <form className="player-form" onSubmit={saveProfile}>
          {message && <p className={message.includes("updated") ? "player-form__success" : "player-form__error"} role="status">{!message.includes("updated") && <AlertCircle />}{message}</p>}
          <div className="player-profile-avatar"><span><UserRound /></span><div><strong>{String(profile.username || "Player")}</strong><p>{String(profile.email || "")}</p></div></div>
          <ArenaInput label="Username" name="username" defaultValue={String(profile.username || "")} required />
          <ArenaInput label="Email" name="email" type="email" defaultValue={String(profile.email || "")} required />
          <ArenaInput label="Phone number" name="phone_number" type="tel" defaultValue={String(profile.phone_number || "")} />
          <button className="player-primary-button" type="submit" disabled={saving}><Save /> {saving ? "Saving..." : "Save profile"}</button>
        </form>
      )}
    </main>
  );
}
