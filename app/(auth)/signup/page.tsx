"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import {
  register,
  resendOtp,
  verifyOtp,
} from "../../lib/auth-api";
import {
  COUNTRY_DIAL_CODES,
  PHONE_COUNTRY_OPTIONS,
} from "../../lib/country-dial-codes";
import { INDUSTRY_OPTIONS } from "../../lib/industry-options";
import { resolveMarketingHref } from "../../lib/urls";
import { ArenaSelect } from "../../components/common/ArenaSelect";
import { PhoneCountrySelect } from "../../components/common/PhoneCountrySelect";

type Step = "role" | "details" | "verify";

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const detail = (
      error as { response?: { data?: { detail?: string } } }
    ).response?.data?.detail;
    if (detail) return detail;
  }
  return "Could not complete sign up. Please try again.";
}

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const nextPath = searchParams.get("next");
  const loginHref = nextPath
    ? `/login?next=${encodeURIComponent(nextPath)}`
    : "/login";
  const hasRole = roleParam === "host" || roleParam === "user";
  const [step, setStep] = useState<Step>(hasRole ? "details" : "role");
  const [role, setRole] = useState<"user" | "host">(
    roleParam === "host" ? "host" : "user",
  );
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [industry, setIndustry] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [countryCode, setCountryCode] = useState("gb");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timer, setTimer] = useState(60);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      const locale = navigator.language || "";
      try {
        const region = new Intl.Locale(locale).region?.toLowerCase();
        if (region && COUNTRY_DIAL_CODES[region]) {
          setCountryCode(region);
        }
      } catch {
        // Keep the GB default when the browser locale cannot be parsed.
      }
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    if (step !== "verify" || timer <= 0) return;
    const interval = window.setInterval(() => {
      setTimer((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [step, timer]);

  const submitDetails = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (username.trim().length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (!email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    const cleanPhone = phoneNumber.replace(/\D/g, "").replace(/^0+/, "");
    if (cleanPhone.length < 7 || cleanPhone.length > 14) {
      setError("Enter a valid phone number.");
      return;
    }
    if (role === "host" && !organizationName.trim()) {
      setError("Enter your organization name.");
      return;
    }
    if (role === "host" && !industry.trim()) {
      setError("Enter your industry.");
      return;
    }
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Use 8+ characters with one uppercase letter and one number.");
      return;
    }
    if (!acceptedTerms) {
      setError("Accept the Terms and Privacy Policy to continue.");
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
        role,
        accepted_terms: acceptedTerms,
        phone_number: `+${COUNTRY_DIAL_CODES[countryCode].dialCode}${cleanPhone}`,
        ...(role === "host"
          ? {
              organization_name: organizationName.trim(),
              industry: industry.trim(),
            }
          : {}),
      });
      setStep("verify");
      setTimer(60);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateOtp = (index: number, value: string) => {
    const digits = otp.split("");
    while (digits.length < 4) digits.push("");
    digits[index] = value.replace(/\D/g, "").slice(-1);
    const nextOtp = digits.join("").replace(/\s/g, "").slice(0, 4);
    setOtp(nextOtp);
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
        await verifyOtp(email.trim(), otp);
        router.push(loginHref);
      } catch (caught) {
        setError(getErrorMessage(caught));
      } finally {
        setIsSubmitting(false);
      }
    }, 150);
    return () => window.clearTimeout(timeout);
  }, [otp, step, email, loginHref, router]);

  const resend = async () => {
    setError("");
    try {
      await resendOtp(email.trim());
      setTimer(60);
    } catch (caught) {
      setError(getErrorMessage(caught));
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

      {step === "role" && (
        <>
          <header className="auth-page__heading">
            <p>Create account</p>
            <h1>How will you play?</h1>
          </header>
          <div className="auth-role-grid">
            <button
              type="button"
              onClick={() => {
                setRole("user");
                setStep("details");
              }}
            >
              <span className="auth-role-grid__icon"><UserRound size={25} /></span>
              <span>
                <strong>Player</strong>
                <small>Join live arenas</small>
              </span>
              <ArrowRight size={18} />
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("host");
                setStep("details");
              }}
            >
              <span className="auth-role-grid__icon auth-role-grid__icon--host"><ShieldCheck size={25} /></span>
              <span>
                <strong>Host</strong>
                <small>Create and run games</small>
              </span>
              <ArrowRight size={18} />
            </button>
          </div>
          <p className="auth-page__switch">
            Already have an account?{" "}
            <Link
              href={loginHref}
              onClick={(event) => {
                event.preventDefault();
                router.push(loginHref);
              }}
            >
              Log in
            </Link>
          </p>
        </>
      )}

      {step === "details" && (
        <>
          <button
            type="button"
            className="auth-page__back"
            onClick={() => setStep(hasRole ? "role" : "role")}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <header className="auth-page__heading">
            <p>{role === "host" ? "Host account" : "Player account"}</p>
            <h1>{role === "host" ? "Ignite your crowd" : "Join the arena"}</h1>
          </header>
          <form className="auth-page__form" onSubmit={submitDetails}>
            <label>
              <span>Username</span>
              <div className="auth-page__field">
                <UserRound size={18} aria-hidden="true" />
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Choose a username"
                  autoComplete="username"
                />
              </div>
            </label>
            <label>
              <span>Email</span>
              <div className="auth-page__field">
                <Mail size={18} aria-hidden="true" />
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="name@company.com"
                  type="email"
                  autoComplete="email"
                />
              </div>
            </label>
            <label>
              <span>Phone number</span>
              <div className="auth-page__phone">
                <div className="auth-page__phone-number">
                  <PhoneCountrySelect
                    value={countryCode}
                    onChange={setCountryCode}
                    options={PHONE_COUNTRY_OPTIONS}
                  />
                  <input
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
            {role === "host" && (
              <>
                <label>
                  <span>Organization name</span>
                  <div className="auth-page__field">
                    <input
                      value={organizationName}
                      onChange={(event) => setOrganizationName(event.target.value)}
                      placeholder="Your organization"
                      autoComplete="organization"
                      maxLength={100}
                      required
                    />
                  </div>
                </label>
                <ArenaSelect
                  label="Industry"
                  name="industry"
                  options={INDUSTRY_OPTIONS}
                  value={industry}
                  onChange={setIndustry}
                  placeholder="Choose your industry"
                />
              </>
            )}
            <label>
              <span>Password</span>
              <div className="auth-page__field">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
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
              <small>8+ characters, one uppercase letter and one number</small>
            </label>
            <div className="auth-page__check">
              <input
                id="accepted-terms"
                type="checkbox"
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
              />
              <label htmlFor="accepted-terms">
                <span><Check size={14} /></span>
                <p>
                  I agree to the{" "}
                  <Link
                    href={resolveMarketingHref("/terms-and-conditions")}
                    rel="noopener noreferrer"
                  >
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link
                    href={resolveMarketingHref("/privacy-policy")}
                    rel="noopener noreferrer"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </label>
            </div>
            {error && <p className="auth-page__error" role="alert">{error}</p>}
            <button className="auth-page__submit" type="submit" disabled={isSubmitting}>
              <span>{isSubmitting ? "Creating account..." : "Create account"}</span>
              <ArrowRight size={18} />
            </button>
          </form>
        </>
      )}

      {step === "verify" && (
        <>
          <header className="auth-page__heading">
            <p>Email verification</p>
            <h1>Verify your email</h1>
            <span>Enter the 4-digit code sent to {email}</span>
          </header>
          <div className="auth-otp" aria-label="Email verification code">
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
                aria-label={`Verification digit ${index + 1} of 4`}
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
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<main className="auth-layout" />}>
      <SignupContent />
    </Suspense>
  );
}
