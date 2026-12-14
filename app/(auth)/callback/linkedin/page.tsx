"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { linkedInLogin } from "../../../lib/auth-api";
import { useAuthStore } from "../../../stores/use-auth-store";
import { getPostLoginPath } from "../../../lib/auth-routing";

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

    void linkedInLogin(code, role)
      .then((result) => {
        setAuth(result.user, result.access_token, result.refresh_token);
        localStorage.removeItem("oauth_state");
        localStorage.removeItem("oauth_role");
        const returnTo = localStorage.getItem("auth_return_to");
        localStorage.removeItem("auth_return_to");
        router.replace(getPostLoginPath(result.user.role, returnTo));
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
