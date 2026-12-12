"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { linkedInLogin } from "../../../lib/auth-api";
import { useAuthStore } from "../../../stores/use-auth-store";

function LinkedInCallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const handled = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const savedState = localStorage.getItem("oauth_state");
    const role =
      localStorage.getItem("oauth_role") === "host" ? "host" : "user";
    const phoneNumber = localStorage.getItem("oauth_phone") || undefined;
    const countryIso = localStorage.getItem("oauth_country") || undefined;

    if (!code) {
      queueMicrotask(() => setError("LinkedIn sign-in was cancelled."));
      return;
    }
    if (state && savedState && state !== savedState) {
      queueMicrotask(() =>
        setError("LinkedIn security verification failed."),
      );
      return;
    }

    void linkedInLogin(code, role, phoneNumber, countryIso)
      .then((result) => {
        setAuth(result.user, result.access_token, result.refresh_token);
        localStorage.removeItem("oauth_state");
        localStorage.removeItem("oauth_role");
        localStorage.removeItem("oauth_phone");
        localStorage.removeItem("oauth_country");
        router.replace("/");
      })
      .catch(() => {
        queueMicrotask(() =>
          setError("LinkedIn sign-in could not be completed."),
        );
      });
  }, [router, searchParams, setAuth]);

  return (
    <div className="auth-page auth-page--callback">
      {error ? (
        <>
          <h1>Sign-in issue</h1>
          <p role="alert">{error}</p>
          <button type="button" onClick={() => router.replace("/login")}>
            Back to login
          </button>
        </>
      ) : (
        <>
          <h1>Signing you in...</h1>
          <p>Please wait while LinkedIn finishes connecting.</p>
        </>
      )}
    </div>
  );
}

export default function LinkedInCallbackPage() {
  return (
    <Suspense fallback={<main className="auth-layout" />}>
      <LinkedInCallbackContent />
    </Suspense>
  );
}
