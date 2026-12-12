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
  googleLogin,
  register,
  resendOtp,
  verifyOtp,
} from "../../lib/auth-api";
import { useAuthStore } from "../../stores/use-auth-store";
import { resolveMarketingHref } from "../../lib/urls";
import { PhoneCountrySelect } from "../../components/common/PhoneCountrySelect";
import { SocialAuthButtons } from "../../components/auth/social-auth-buttons";

type Step = "role" | "details" | "verify";

const COUNTRY_DIAL_CODES: Record<string, { dialCode: string; label: string }> = {
  af: { dialCode: "93", label: "Afghanistan" },
  al: { dialCode: "355", label: "Albania" },
  dz: { dialCode: "213", label: "Algeria" },
  ad: { dialCode: "376", label: "Andorra" },
  ao: { dialCode: "244", label: "Angola" },
  ag: { dialCode: "1268", label: "Antigua and Barbuda" },
  ar: { dialCode: "54", label: "Argentina" },
  am: { dialCode: "374", label: "Armenia" },
  aw: { dialCode: "297", label: "Aruba" },
  au: { dialCode: "61", label: "Australia" },
  at: { dialCode: "43", label: "Austria" },
  az: { dialCode: "994", label: "Azerbaijan" },
  bs: { dialCode: "1242", label: "Bahamas" },
  bh: { dialCode: "973", label: "Bahrain" },
  bd: { dialCode: "880", label: "Bangladesh" },
  bb: { dialCode: "1246", label: "Barbados" },
  by: { dialCode: "375", label: "Belarus" },
  be: { dialCode: "32", label: "Belgium" },
  bz: { dialCode: "501", label: "Belize" },
  bj: { dialCode: "229", label: "Benin" },
  bm: { dialCode: "1441", label: "Bermuda" },
  bt: { dialCode: "975", label: "Bhutan" },
  bo: { dialCode: "591", label: "Bolivia" },
  ba: { dialCode: "387", label: "Bosnia and Herzegovina" },
  bw: { dialCode: "267", label: "Botswana" },
  br: { dialCode: "55", label: "Brazil" },
  bn: { dialCode: "673", label: "Brunei" },
  bg: { dialCode: "359", label: "Bulgaria" },
  bf: { dialCode: "226", label: "Burkina Faso" },
  bi: { dialCode: "257", label: "Burundi" },
  cv: { dialCode: "238", label: "Cabo Verde" },
  kh: { dialCode: "855", label: "Cambodia" },
  cm: { dialCode: "237", label: "Cameroon" },
  ca: { dialCode: "1", label: "Canada" },
  ky: { dialCode: "1345", label: "Cayman Islands" },
  cf: { dialCode: "236", label: "Central African Republic" },
  td: { dialCode: "235", label: "Chad" },
  cl: { dialCode: "56", label: "Chile" },
  cn: { dialCode: "86", label: "China" },
  co: { dialCode: "57", label: "Colombia" },
  km: { dialCode: "269", label: "Comoros" },
  cg: { dialCode: "242", label: "Congo" },
  cd: { dialCode: "243", label: "Congo (DRC)" },
  cr: { dialCode: "506", label: "Costa Rica" },
  ci: { dialCode: "225", label: "Cote d'Ivoire" },
  hr: { dialCode: "385", label: "Croatia" },
  cu: { dialCode: "53", label: "Cuba" },
  cy: { dialCode: "357", label: "Cyprus" },
  cz: { dialCode: "420", label: "Czechia" },
  dk: { dialCode: "45", label: "Denmark" },
  dj: { dialCode: "253", label: "Djibouti" },
  dm: { dialCode: "1767", label: "Dominica" },
  do: { dialCode: "1809", label: "Dominican Republic" },
  ec: { dialCode: "593", label: "Ecuador" },
  eg: { dialCode: "20", label: "Egypt" },
  sv: { dialCode: "503", label: "El Salvador" },
  gq: { dialCode: "240", label: "Equatorial Guinea" },
  er: { dialCode: "291", label: "Eritrea" },
  ee: { dialCode: "372", label: "Estonia" },
  sz: { dialCode: "268", label: "Eswatini" },
  et: { dialCode: "251", label: "Ethiopia" },
  fj: { dialCode: "679", label: "Fiji" },
  fi: { dialCode: "358", label: "Finland" },
  fr: { dialCode: "33", label: "France" },
  ga: { dialCode: "241", label: "Gabon" },
  gm: { dialCode: "220", label: "Gambia" },
  ge: { dialCode: "995", label: "Georgia" },
  de: { dialCode: "49", label: "Germany" },
  gh: { dialCode: "233", label: "Ghana" },
  gr: { dialCode: "30", label: "Greece" },
  gd: { dialCode: "1473", label: "Grenada" },
  gt: { dialCode: "502", label: "Guatemala" },
  gn: { dialCode: "224", label: "Guinea" },
  gw: { dialCode: "245", label: "Guinea-Bissau" },
  gy: { dialCode: "592", label: "Guyana" },
  ht: { dialCode: "509", label: "Haiti" },
  hn: { dialCode: "504", label: "Honduras" },
  hk: { dialCode: "852", label: "Hong Kong" },
  hu: { dialCode: "36", label: "Hungary" },
  is: { dialCode: "354", label: "Iceland" },
  in: { dialCode: "91", label: "India" },
  id: { dialCode: "62", label: "Indonesia" },
  ir: { dialCode: "98", label: "Iran" },
  iq: { dialCode: "964", label: "Iraq" },
  ie: { dialCode: "353", label: "Ireland" },
  il: { dialCode: "972", label: "Israel" },
  it: { dialCode: "39", label: "Italy" },
  jm: { dialCode: "1876", label: "Jamaica" },
  jp: { dialCode: "81", label: "Japan" },
  jo: { dialCode: "962", label: "Jordan" },
  kz: { dialCode: "7", label: "Kazakhstan" },
  ke: { dialCode: "254", label: "Kenya" },
  ki: { dialCode: "686", label: "Kiribati" },
  kp: { dialCode: "850", label: "North Korea" },
  kr: { dialCode: "82", label: "South Korea" },
  kw: { dialCode: "965", label: "Kuwait" },
  kg: { dialCode: "996", label: "Kyrgyzstan" },
  la: { dialCode: "856", label: "Laos" },
  lv: { dialCode: "371", label: "Latvia" },
  lb: { dialCode: "961", label: "Lebanon" },
  ls: { dialCode: "266", label: "Lesotho" },
  lr: { dialCode: "231", label: "Liberia" },
  ly: { dialCode: "218", label: "Libya" },
  li: { dialCode: "423", label: "Liechtenstein" },
  lt: { dialCode: "370", label: "Lithuania" },
  lu: { dialCode: "352", label: "Luxembourg" },
  mo: { dialCode: "853", label: "Macao" },
  mg: { dialCode: "261", label: "Madagascar" },
  mw: { dialCode: "265", label: "Malawi" },
  my: { dialCode: "60", label: "Malaysia" },
  mv: { dialCode: "960", label: "Maldives" },
  ml: { dialCode: "223", label: "Mali" },
  mt: { dialCode: "356", label: "Malta" },
  mh: { dialCode: "692", label: "Marshall Islands" },
  mr: { dialCode: "222", label: "Mauritania" },
  mu: { dialCode: "230", label: "Mauritius" },
  mx: { dialCode: "52", label: "Mexico" },
  fm: { dialCode: "691", label: "Micronesia" },
  md: { dialCode: "373", label: "Moldova" },
  mc: { dialCode: "377", label: "Monaco" },
  mn: { dialCode: "976", label: "Mongolia" },
  me: { dialCode: "382", label: "Montenegro" },
  ma: { dialCode: "212", label: "Morocco" },
  mz: { dialCode: "258", label: "Mozambique" },
  mm: { dialCode: "95", label: "Myanmar" },
  na: { dialCode: "264", label: "Namibia" },
  nr: { dialCode: "674", label: "Nauru" },
  np: { dialCode: "977", label: "Nepal" },
  nl: { dialCode: "31", label: "Netherlands" },
  nz: { dialCode: "64", label: "New Zealand" },
  ni: { dialCode: "505", label: "Nicaragua" },
  ne: { dialCode: "227", label: "Niger" },
  ng: { dialCode: "234", label: "Nigeria" },
  mk: { dialCode: "389", label: "North Macedonia" },
  no: { dialCode: "47", label: "Norway" },
  om: { dialCode: "968", label: "Oman" },
  pk: { dialCode: "92", label: "Pakistan" },
  pw: { dialCode: "680", label: "Palau" },
  pa: { dialCode: "507", label: "Panama" },
  pg: { dialCode: "675", label: "Papua New Guinea" },
  py: { dialCode: "595", label: "Paraguay" },
  pe: { dialCode: "51", label: "Peru" },
  ph: { dialCode: "63", label: "Philippines" },
  pl: { dialCode: "48", label: "Poland" },
  pt: { dialCode: "351", label: "Portugal" },
  qa: { dialCode: "974", label: "Qatar" },
  ro: { dialCode: "40", label: "Romania" },
  ru: { dialCode: "7", label: "Russia" },
  rw: { dialCode: "250", label: "Rwanda" },
  kn: { dialCode: "1869", label: "Saint Kitts and Nevis" },
  lc: { dialCode: "1758", label: "Saint Lucia" },
  vc: { dialCode: "1784", label: "Saint Vincent and the Grenadines" },
  ws: { dialCode: "685", label: "Samoa" },
  sm: { dialCode: "378", label: "San Marino" },
  st: { dialCode: "239", label: "Sao Tome and Principe" },
  sa: { dialCode: "966", label: "Saudi Arabia" },
  sn: { dialCode: "221", label: "Senegal" },
  rs: { dialCode: "381", label: "Serbia" },
  sc: { dialCode: "248", label: "Seychelles" },
  sl: { dialCode: "232", label: "Sierra Leone" },
  sg: { dialCode: "65", label: "Singapore" },
  sk: { dialCode: "421", label: "Slovakia" },
  si: { dialCode: "386", label: "Slovenia" },
  sb: { dialCode: "677", label: "Solomon Islands" },
  so: { dialCode: "252", label: "Somalia" },
  za: { dialCode: "27", label: "South Africa" },
  ss: { dialCode: "211", label: "South Sudan" },
  es: { dialCode: "34", label: "Spain" },
  lk: { dialCode: "94", label: "Sri Lanka" },
  sd: { dialCode: "249", label: "Sudan" },
  sr: { dialCode: "597", label: "Suriname" },
  se: { dialCode: "46", label: "Sweden" },
  ch: { dialCode: "41", label: "Switzerland" },
  sy: { dialCode: "963", label: "Syria" },
  tw: { dialCode: "886", label: "Taiwan" },
  tj: { dialCode: "992", label: "Tajikistan" },
  tz: { dialCode: "255", label: "Tanzania" },
  th: { dialCode: "66", label: "Thailand" },
  tl: { dialCode: "670", label: "Timor-Leste" },
  tg: { dialCode: "228", label: "Togo" },
  to: { dialCode: "676", label: "Tonga" },
  tt: { dialCode: "1868", label: "Trinidad and Tobago" },
  tn: { dialCode: "216", label: "Tunisia" },
  tr: { dialCode: "90", label: "Turkiye" },
  tm: { dialCode: "993", label: "Turkmenistan" },
  tv: { dialCode: "688", label: "Tuvalu" },
  ug: { dialCode: "256", label: "Uganda" },
  ua: { dialCode: "380", label: "Ukraine" },
  ae: { dialCode: "971", label: "United Arab Emirates" },
  gb: { dialCode: "44", label: "United Kingdom" },
  us: { dialCode: "1", label: "United States" },
  uy: { dialCode: "598", label: "Uruguay" },
  uz: { dialCode: "998", label: "Uzbekistan" },
  vu: { dialCode: "678", label: "Vanuatu" },
  va: { dialCode: "379", label: "Vatican City" },
  ve: { dialCode: "58", label: "Venezuela" },
  vn: { dialCode: "84", label: "Vietnam" },
  ye: { dialCode: "967", label: "Yemen" },
  zm: { dialCode: "260", label: "Zambia" },
  zw: { dialCode: "263", label: "Zimbabwe" },
};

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
  const setAuth = useAuthStore((state) => state.setAuth);
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const hasRole = roleParam === "host" || roleParam === "user";
  const [step, setStep] = useState<Step>(hasRole ? "details" : "role");
  const [role, setRole] = useState<"user" | "host">(
    roleParam === "host" ? "host" : "user",
  );
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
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
        router.push("/login");
      } catch (caught) {
        setError(getErrorMessage(caught));
      } finally {
        setIsSubmitting(false);
      }
    }, 150);
    return () => window.clearTimeout(timeout);
  }, [otp, step, email, router]);

  const resend = async () => {
    setError("");
    try {
      await resendOtp(email.trim());
      setTimer(60);
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  };

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) return;
    if (document.querySelector('script[data-google-identity="true"]')) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentity = "true";
    document.head.appendChild(script);
  }, []);

  const formattedPhone = () => {
    const cleanPhone = phoneNumber.replace(/\D/g, "").replace(/^0+/, "");
    return `+${COUNTRY_DIAL_CODES[countryCode].dialCode}${cleanPhone}`;
  };

  const startGoogle = () => {
    const cleanPhone = phoneNumber.replace(/\D/g, "").replace(/^0+/, "");
    if (cleanPhone.length < 7 || cleanPhone.length > 14) {
      setError("Enter your phone number before continuing.");
      return;
    }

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
      setError("Google sign-up is not available in this browser.");
      return;
    }

    googleIdentity.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        setIsSubmitting(true);
        setError("");
        googleLogin(
          response.credential,
          role,
          formattedPhone(),
          countryCode,
        )
          .then((result) => {
            setAuth(result.user, result.access_token, result.refresh_token);
            router.push("/");
          })
          .catch((caught) => setError(getErrorMessage(caught)))
          .finally(() => setIsSubmitting(false));
      },
    });
    googleIdentity.accounts.id.prompt();
  };

  const startLinkedIn = () => {
    const cleanPhone = phoneNumber.replace(/\D/g, "").replace(/^0+/, "");
    if (cleanPhone.length < 7 || cleanPhone.length > 14) {
      setError("Enter your phone number before continuing.");
      return;
    }

    const clientId = process.env.NEXT_PUBLIC_LINKEDIN_CLIENT_ID;
    const state =
      typeof crypto !== "undefined"
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2);
    const redirectUri =
      process.env.NEXT_PUBLIC_LINKEDIN_REDIRECT_URI ||
      `${window.location.origin}/callback/linkedin`;

    localStorage.setItem("oauth_state", state);
    localStorage.setItem("oauth_role", role);
    localStorage.setItem("oauth_phone", formattedPhone());
    localStorage.setItem("oauth_country", countryCode);

    if (clientId) {
      window.location.href =
        `https://www.linkedin.com/oauth/v2/authorization?response_type=code` +
        `&client_id=${encodeURIComponent(clientId)}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&state=${encodeURIComponent(state)}` +
        `&scope=openid%20profile%20email`;
    } else {
      setError("LinkedIn sign-up is not configured.");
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
              href="/login"
              onClick={(event) => {
                event.preventDefault();
                window.location.assign("/login");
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
                    options={Object.entries(COUNTRY_DIAL_CODES).map(
                      ([value, country]) => ({
                        value,
                        label: country.label,
                        dialCode: country.dialCode,
                      }),
                    )}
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
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link
                    href={resolveMarketingHref("/privacy-policy")}
                    target="_blank"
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

            <SocialAuthButtons
              label="Or sign up with"
              disabled={isSubmitting}
              onGoogle={startGoogle}
              onLinkedIn={startLinkedIn}
            />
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
