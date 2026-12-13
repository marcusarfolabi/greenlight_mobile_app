"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { ArenaInput } from "@/app/components/common/ArenaInput";
import { hostApi, type OrganizationSettings } from "@/app/lib/host-api";

export default function BrandingSettingsPage() {
  const [settings, setSettings] = useState<OrganizationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    hostApi
      .getOrganizationSettings()
      .then((data) => {
        if (active) setSettings(data);
      })
      .catch(() => {
        if (active) setLoadError("Could not load branding and visibility settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settings) return;

    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      await hostApi.updateOrganizationSettings({
        branding: {
          brand_name: settings.name.trim(),
          brand_color: settings.brand_color,
        },
        visibility: {
          show_leaderboard: settings.show_leaderboard,
          show_final_podium: settings.show_final_podium,
          engagement_overlays: settings.engagement_overlays,
          is_public: settings.is_public,
          timer_enabled: settings.timer_enabled,
          waiting_lobby: settings.waiting_lobby,
        },
      });
      setSettings((current) =>
        current ? { ...current, name: current.name.trim() } : current,
      );
      setSaved(true);
    } catch {
      setSaveError("Could not save branding and visibility settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section id="settings-branding" className="host-page">
      <header id="settings-branding-header" className="host-page__header">
        <div>
          <span className="host-eyebrow">Appearance</span>
          <h1>Branding</h1>
          <p>Customize your workspace identity and visibility.</p>
        </div>
      </header>
      {loading ? (
        <div className="host-loading" aria-live="polite">
          Loading branding and visibility settings...
        </div>
      ) : loadError || !settings ? (
        <div className="host-form__error" role="alert">
          <p>{loadError || "Settings are unavailable."}</p>
          <button
            className="host-primary-button"
            type="button"
            onClick={() => {
              setLoading(true);
              setLoadError("");
              setLoadAttempt((attempt) => attempt + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <form id="settings-branding-form" className="host-form" onSubmit={submit}>
          {saved && (
            <p className="host-form__success" role="status">
              Branding and visibility settings saved.
            </p>
          )}
          {saveError && (
            <p className="host-form__error" role="alert">{saveError}</p>
          )}
          <ArenaInput
            label="Brand name"
            name="brand_name"
            value={settings.name}
            maxLength={100}
            required
            onChange={(event) =>
              setSettings((current) =>
                current ? { ...current, name: event.target.value } : current,
              )
            }
          />
          <ArenaInput
            label="Brand color"
            name="brand_color"
            type="color"
            value={settings.brand_color}
            onChange={(event) =>
              setSettings((current) =>
                current
                  ? { ...current, brand_color: event.target.value }
                  : current,
              )
            }
          />
          <label className="host-toggle">
            <input
              type="checkbox"
              name="is_public"
              checked={settings.is_public}
              onChange={(event) =>
                setSettings((current) =>
                  current
                    ? { ...current, is_public: event.target.checked }
                    : current,
                )
              }
            />
            <span>
              <strong>Public workspace profile</strong>
              <small>Allow players to see your organization profile.</small>
            </span>
          </label>
          <button className="host-primary-button" type="submit" disabled={saving}>
            <Save /> {saving ? "Saving..." : "Save settings"}
          </button>
        </form>
      )}
    </section>
  );
}
