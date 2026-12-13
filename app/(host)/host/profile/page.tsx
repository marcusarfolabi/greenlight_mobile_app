"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Building2, Save, UserRound } from "lucide-react";
import { ArenaInput } from "@/app/components/common/ArenaInput";
import { ArenaSelect } from "@/app/components/common/ArenaSelect";
import { PhoneCountrySelect } from "@/app/components/common/PhoneCountrySelect";
import {
  COUNTRY_DIAL_CODES,
  PHONE_COUNTRY_OPTIONS,
} from "@/app/lib/country-dial-codes";
import { INDUSTRY_OPTIONS } from "@/app/lib/industry-options";
import {
  hostApi,
  type HostUserProfile,
  type OrganizationProfile,
} from "@/app/lib/host-api";

function getPhoneParts(phoneNumber: string | null) {
  const digits = (phoneNumber ?? "").replace(/\D/g, "");
  if (!digits) return { countryCode: "gb", nationalNumber: "" };

  const match = Object.entries(COUNTRY_DIAL_CODES)
    .sort(([, left], [, right]) => right.dialCode.length - left.dialCode.length)
    .find(([, country]) => digits.startsWith(country.dialCode));

  if (!match) {
    return {
      countryCode: "gb",
      nationalNumber: digits.replace(/^0+/, ""),
    };
  }

  const [countryCode, country] = match;
  return {
    countryCode,
    nationalNumber: digits.slice(country.dialCode.length),
  };
}

export default function HostProfilePage() {
  const [profile, setProfile] = useState<HostUserProfile | null>(null);
  const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
  const [phoneCountryCode, setPhoneCountryCode] = useState("gb");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [organizationLoading, setOrganizationLoading] = useState(true);
  const [profileLoadingError, setProfileLoadingError] = useState("");
  const [organizationLoadingError, setOrganizationLoadingError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [organizationMessage, setOrganizationMessage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingOrganization, setSavingOrganization] = useState(false);
  const organizationIndustryOptions =
    organization?.industry &&
    !INDUSTRY_OPTIONS.some((option) => option.value === organization.industry)
      ? [
          { value: organization.industry, label: organization.industry },
          ...INDUSTRY_OPTIONS,
        ]
      : INDUSTRY_OPTIONS;

  useEffect(() => {
    let active = true;

    hostApi
      .getProfile()
      .then((data) => {
        if (active) {
          setProfile(data);
          const phoneParts = getPhoneParts(data.phone_number);
          setPhoneCountryCode(phoneParts.countryCode);
          setPhoneNumber(phoneParts.nationalNumber);
        }
      })
      .catch(() => {
        if (active) setProfileLoadingError("Unable to load your personal profile.");
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    hostApi
      .getOrganizationProfile()
      .then((data) => {
        if (active) setOrganization(data);
      })
      .catch(() => {
        if (active) {
          setOrganizationLoadingError("Unable to load your organization profile.");
        }
      })
      .finally(() => {
        if (active) setOrganizationLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const savePersonalProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileMessage("");
    const form = new FormData(event.currentTarget);
    const nationalNumber = phoneNumber.replace(/\D/g, "").replace(/^0+/, "");
    const dialCode = COUNTRY_DIAL_CODES[phoneCountryCode].dialCode;

    try {
      setProfile(
        await hostApi.updateProfile({
          username: String(form.get("username") ?? ""),
          email: String(form.get("email") ?? ""),
          first_name: String(form.get("first_name") ?? ""),
          last_name: String(form.get("last_name") ?? ""),
          phone_number: nationalNumber ? `+${dialCode}${nationalNumber}` : "",
        }),
      );
      setProfileMessage("Personal profile updated.");
    } catch {
      setProfileMessage("Unable to update your personal profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const saveOrganizationProfile = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setSavingOrganization(true);
    setOrganizationMessage("");
    const form = new FormData(event.currentTarget);

    try {
      setOrganization(
        await hostApi.updateOrganizationProfile({
          name: String(form.get("organization_name") ?? ""),
          industry: String(form.get("industry") ?? ""),
        }),
      );
      setOrganizationMessage("Organization profile updated.");
    } catch {
      setOrganizationMessage("Unable to update your organization profile.");
    } finally {
      setSavingOrganization(false);
    }
  };

  return (
    <section id="host-profile" className="host-page">
      <header id="host-profile-header" className="host-page__header">
        <div>
          <span className="host-eyebrow">Account</span>
          <h1>Profile</h1>
          <p>Manage your personal details and organization profile.</p>
        </div>
      </header>

      <div className="host-profile-sections">
        <section aria-labelledby="personal-profile-heading">
          <h2 id="personal-profile-heading">Personal profile</h2>
          {profileLoading ? (
            <div className="host-loading" aria-live="polite">
              Loading personal profile...
            </div>
          ) : profileLoadingError || !profile ? (
            <p className="host-form__error" role="alert">
              <AlertCircle /> {profileLoadingError || "Personal profile unavailable."}
            </p>
          ) : (
            <form
              id="host-profile-form"
              className="host-form"
              onSubmit={savePersonalProfile}
            >
              {profileMessage && (
                <p
                  className={
                    profileMessage.includes("updated")
                      ? "host-form__success"
                      : "host-form__error"
                  }
                  role="status"
                >
                  {!profileMessage.includes("updated") && <AlertCircle />}
                  {profileMessage}
                </p>
              )}
              <div className="host-profile-avatar">
                <span><UserRound /></span>
                <div>
                  <strong>{profile.username || "Host"}</strong>
                  <p>{profile.email}</p>
                </div>
              </div>
              <ArenaInput
                label="First name"
                name="first_name"
                defaultValue={profile.first_name ?? ""}
              />
              <ArenaInput
                label="Last name"
                name="last_name"
                defaultValue={profile.last_name ?? ""}
              />
              <ArenaInput
                label="Username"
                name="username"
                defaultValue={profile.username}
                required
              />
              <ArenaInput
                label="Email"
                name="email"
                type="email"
                defaultValue={profile.email}
                required
              />
              <label>
                <span>Phone number</span>
                <div className="auth-page__phone">
                  <div className="auth-page__phone-number">
                    <PhoneCountrySelect
                      value={phoneCountryCode}
                      onChange={setPhoneCountryCode}
                      options={PHONE_COUNTRY_OPTIONS}
                    />
                    <input
                      name="phone_number"
                      value={phoneNumber}
                      onChange={(event) =>
                        setPhoneNumber(
                          event.target.value.replace(/\D/g, "").replace(/^0+/, ""),
                        )
                      }
                      placeholder="Phone number"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                    />
                  </div>
                </div>
              </label>
              <button
                className="host-primary-button"
                type="submit"
                disabled={savingProfile}
              >
                <Save /> {savingProfile ? "Saving..." : "Save personal profile"}
              </button>
            </form>
          )}
        </section>

        <section aria-labelledby="organization-profile-heading">
          <h2 id="organization-profile-heading">Organization profile</h2>
          {organizationLoading ? (
            <div className="host-loading" aria-live="polite">
              Loading organization profile...
            </div>
          ) : organizationLoadingError || !organization ? (
            <p className="host-form__error" role="alert">
              <AlertCircle />{" "}
              {organizationLoadingError || "Organization profile unavailable."}
            </p>
          ) : (
            <form
              id="host-organization-profile-form"
              className="host-form"
              onSubmit={saveOrganizationProfile}
            >
              {organizationMessage && (
                <p
                  className={
                    organizationMessage.includes("updated")
                      ? "host-form__success"
                      : "host-form__error"
                  }
                  role="status"
                >
                  {!organizationMessage.includes("updated") && <AlertCircle />}
                  {organizationMessage}
                </p>
              )}
              <div className="host-profile-avatar">
                <span><Building2 /></span>
                <div>
                  <strong>{organization.name}</strong>
                  <p>{organization.industry}</p>
                </div>
              </div>
              <ArenaInput
                label="Organization name"
                name="organization_name"
                defaultValue={organization.name}
                maxLength={100}
                required
              />
              <ArenaSelect
                label="Industry"
                name="industry"
                options={organizationIndustryOptions}
                value={organization.industry}
                onChange={(industry) =>
                  setOrganization((current) =>
                    current ? { ...current, industry } : current,
                  )
                }
                placeholder="Choose your industry"
              />
              <button
                className="host-primary-button"
                type="submit"
                disabled={savingOrganization}
              >
                <Save />{" "}
                {savingOrganization ? "Saving..." : "Save organization profile"}
              </button>
            </form>
          )}
        </section>
      </div>
    </section>
  );
}
