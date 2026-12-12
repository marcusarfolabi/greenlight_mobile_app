"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import {
  forgotPassword,
  resendOtp,
  resetPassword,
  verifyOtp,
} from "../../lib/auth-api";

function getError(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const detail = (
      error as { response?: { data?: { detail?: string } } }
    ).response?.data?.detail;
    if (detail) return detail;
  }
  return "Could not complete this request.";
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "verify" | "password">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [timer, setTimer] = useState(60);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== "verify" || timer <= 0) return;
    const interval = window.setInterval(() => {
      setTimer((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [step, timer]);

  const sendCode = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    setIsSubmitting(true);
    try {
      await forgotPassword(email.trim());
      setStep("verify");
      setTimer(60);
    } catch (caught) {
      setError(getError(caught));
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateOtp = (index: number, value: string) => {
    const digits = otp.split("");
    while (digits.length < 4) digits.push("");
    digits[index] = value.replace(/\D/g, "").slice(-1);
    setOtp(digits.join("").replace(/\s/g, "").slice(0, 4));
    setError("");
    if (digits[index] && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  useEffect(() => {
    if (step !== "verify" || otp.length !== 4) return;
    const timeout = window.setTimeout(async () => {
      setIsSubmitting(true);
      setError("");
      try {
        const result = await verifyOtp(email.trim(), otp);
        setResetToken(result.reset_token);
        setStep("password");
      } catch (caught) {
        setError(getError(caught));
      } finally {
        setIsSubmitting(false);
      }
    }, 150);
    return () => window.clearTimeout(timeout);
  }, [otp, step, email]);

  const resend = async () => {
    setError("");
    try {
      await resendOtp(email.trim());
      setTimer(60);
    } catch (caught) {
      setError(getError(caught));
    }
  };

  const submitPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    try {
      await resetPassword(resetToken, password);
      router.push("/login");
    } catch (caught) {
      setError(getError(caught));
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
          window.location.assign("/");
        }}
      >
        <Image src="/greenlight.png" alt="" width={38} height={38} priority />
        <span>Green <b>Light Quiz</b></span>
      </Link>

      {step === "email" && (
        <>
          <header className="auth-page__heading">
            <p>Account recovery</p>
            <h1>Forgot password?</h1>
            <span>We&apos;ll send a 4-digit reset code.</span>
          </header>
          <form className="auth-page__form" onSubmit={sendCode}>
            <label>
              <span>Email</span>
              <div className="auth-page__field">
                <Mail size={18} aria-hidden="true" />
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  type="email"
                  placeholder="name@company.com"
                  autoComplete="email"
                />
              </div>
            </label>
            {error && <p className="auth-page__error" role="alert">{error}</p>}
            <button className="auth-page__submit" type="submit" disabled={isSubmitting}>
              <span>{isSubmitting ? "Sending..." : "Send reset code"}</span>
              <ArrowRight size={18} />
            </button>
          </form>
        </>
      )}

      {step === "verify" && (
        <>
          <header className="auth-page__heading">
            <p><ShieldCheck size={14} /> Identity check</p>
            <h1>Enter reset code</h1>
            <span>Code sent to {email}</span>
          </header>
          <div className="auth-otp">
            {Array.from({ length: 4 }, (_, index) => (
              <input
                key={index}
                ref={(element) => {
                  otpRefs.current[index] = element;
                }}
                value={otp[index] || ""}
                onChange={(event) => updateOtp(index, event.target.value)}
                maxLength={1}
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label={`Reset code digit ${index + 1} of 4`}
              />
            ))}
          </div>
          {error && <p className="auth-page__error" role="alert">{error}</p>}
          <button
            type="button"
            className="auth-page__resend"
            disabled={timer > 0 || isSubmitting}
            onClick={resend}
          >
            {timer > 0 ? `Resend code in ${timer}s` : "Resend code"}
          </button>
        </>
      )}

      {step === "password" && (
        <>
          <header className="auth-page__heading">
            <p><LockKeyhole size={14} /> Secure account</p>
            <h1>New password</h1>
          </header>
          <form className="auth-page__form" onSubmit={submitPassword}>
            <label>
              <span>New password</span>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </label>
            <label>
              <span>Confirm password</span>
              <input
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </label>
            {error && <p className="auth-page__error" role="alert">{error}</p>}
            <button className="auth-page__submit" type="submit" disabled={isSubmitting}>
              <span>{isSubmitting ? "Updating..." : "Update password"}</span>
              <ArrowRight size={18} />
            </button>
          </form>
        </>
      )}

      <Link
        className="auth-page__back auth-page__back--link"
        href="/login"
        onClick={(event) => {
          event.preventDefault();
          window.location.assign("/login");
        }}
      >
        <ArrowLeft size={16} /> Back to login
      </Link>
    </div>
  );
}
