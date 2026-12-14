"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { googleLogin, login } from "../../lib/auth-api";
import { useAuthStore } from "../../stores/use-auth-store";
import { SocialAuthButtons } from "../../components/auth/social-auth-buttons";
import { getPostLoginPath } from "../../lib/auth-routing";

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { detail?: string } } }
    ).response;
    if (response?.data?.detail) return response.data.detail;
  }
  return "Could not sign you in. Please try again.";
}

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const requestedPath = () =>
    new URLSearchParams(window.location.search).get("next");

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) return;

    const existing = document.querySelector(
      'script[data-google-identity="true"]',
    );
    if (existing) return;

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentity = "true";
    document.head.appendChild(script);
  }, []);

  const continueWithGoogle = () => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const googleIdentity = (
      window as typeof window & {
        google?: {
          accounts?: {
            id?: {
              initialize: (config: {
                client_id: string;
                callback: (response: { credential: string }) => void;
              }) => void;
              prompt: () => void;
            };
          };
        };
      }
    ).google;

    if (!clientId || !googleIdentity?.accounts?.id) {
      setError("Google sign-in is not available in this browser.");
      return;
    }

    googleIdentity.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        setIsSubmitting(true);
        setError("");
        googleLogin(response.credential, "user")
          .then((result) => {
            setAuth(result.user, result.access_token, result.refresh_token);
            router.replace(getPostLoginPath(result.user.role, requestedPath()));
          })
          .catch((caught) => {
            setError(getErrorMessage(caught));
          })
          .finally(() => {
            setIsSubmitting(false);
          });
      },
    });
    googleIdentity.accounts.id.prompt();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Enter your username or email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login(username.trim(), password);
      setAuth(result.user, result.access_token, result.refresh_token);
      router.replace(getPostLoginPath(result.user.role, requestedPath()));
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Link
        className="auth-page__brand"
        href="/"
        aria-label="Green Light Quiz home"
        onClick={(event) => {
          event.preventDefault();
          router.push("/");
        }}
      >
        <Image src="/greenlight.png" alt="" width={38} height={38} priority />
        <span>Green <b>Light Quiz</b></span>
      </Link>

      <header className="auth-page__heading">
        <p>Welcome back</p>
        <h1>Log in</h1>
        <span>Pick up where you left off.</span>
      </header>

      <form className="auth-page__form" onSubmit={submit}>
        <label>
          <span>Username or email</span>
          <div className="auth-page__field">
            <UserRound size={18} aria-hidden="true" />
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="name@company.com"
              autoComplete="username"
            />
          </div>
        </label>

        <label>
          <span>Password</span>
          <div className="auth-page__field">
            <LockKeyhole size={18} aria-hidden="true" />
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </label>

        <Link
          className="auth-page__forgot"
          href="/forgot"
          onClick={(event) => {
            event.preventDefault();
            router.push("/forgot");
          }}
        >
          Forgot password?
        </Link>

        {error && (
          <p className="auth-page__error" role="alert">
            {error}
          </p>
        )}

        <button className="auth-page__submit" type="submit" disabled={isSubmitting}>
          <span>{isSubmitting ? "Signing in..." : "Log in"}</span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>

      <SocialAuthButtons
        label="Or continue with"
        disabled={isSubmitting}
        onGoogle={continueWithGoogle}
        onLinkedIn={() => {
              const state =
                typeof crypto !== "undefined"
                  ? crypto.randomUUID()
                  : Math.random().toString(36).slice(2);
              localStorage.setItem("oauth_state", state);
              localStorage.setItem("oauth_role", "user");
              localStorage.setItem(
                "auth_return_to",
                getPostLoginPath("user", requestedPath()),
              );
              const clientId = process.env.NEXT_PUBLIC_LINKEDIN_CLIENT_ID;
              const redirectUri =
                process.env.NEXT_PUBLIC_LINKEDIN_REDIRECT_URI ||
                `${window.location.origin}/callback/linkedin`;
              if (clientId) {
                window.location.href =
                  `https://www.linkedin.com/oauth/v2/authorization?response_type=code` +
                  `&client_id=${encodeURIComponent(clientId)}` +
                  `&redirect_uri=${encodeURIComponent(redirectUri)}` +
                  `&state=${encodeURIComponent(state)}` +
                  `&scope=openid%20profile%20email`;
              }
            }}
        />

      <p className="auth-page__switch">
        New to Green Light Quiz?{" "}
        <Link
          href="/signup"
          onClick={(event) => {
            event.preventDefault();
            const nextPath = requestedPath();
            const query = nextPath
              ? `?role=user&next=${encodeURIComponent(nextPath)}`
              : "";
            router.push(`/signup${query}`);
          }}
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
