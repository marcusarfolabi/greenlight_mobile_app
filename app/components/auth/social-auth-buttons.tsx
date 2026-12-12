"use client";

export function GoogleSocialIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M21.35 12.3c0-.74-.07-1.46-.19-2.15H12v4.07h5.25a4.49 4.49 0 0 1-1.95 2.94v2.52h3.16c1.85-1.7 2.89-4.22 2.89-7.38Z" />
      <path fill="#34A853" d="M12 21.9c2.64 0 4.85-.87 6.46-2.36l-3.16-2.52c-.87.58-1.99.93-3.3.93-2.55 0-4.71-1.72-5.48-4.03H3.25v2.6A9.99 9.99 0 0 0 12 21.9Z" />
      <path fill="#FBBC05" d="M5.88 14.2a6.1 6.1 0 0 1 0-4.4L3.25 7.12A10 10 0 0 0 2 12c0 1.71.43 3.32 1.25 4.88l2.63-2.68Z" />
      <path fill="#EA4335" d="M12 7.85c1.43 0 2.72.49 3.73 1.46l2.81-2.81A9.58 9.58 0 0 0 12 2.1a9.99 9.99 0 0 0-8.75 5.12l3.27 2.6A5.5 5.5 0 0 1 12 7.85Z" />
    </svg>
  );
}

export function LinkedInSocialIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="3" fill="#0A66C2" />
      <path fill="#fff" d="M7.1 9.35H4.8V18h2.3V9.35ZM5.95 8.25A1.34 1.34 0 1 0 5.95 5.57a1.34 1.34 0 0 0 0 2.68ZM19.2 13.18c0-2.7-1.44-3.95-3.36-3.95-1.55 0-2.24.85-2.63 1.45V9.35H10.9V18h2.31v-4.37c0-1.15.22-2.27 1.65-2.27 1.41 0 1.43 1.32 1.43 2.35V18h2.31l.6-4.82Z" />
    </svg>
  );
}

interface SocialAuthButtonsProps {
  label?: string;
  onGoogle: () => void;
  onLinkedIn: () => void;
  disabled?: boolean;
}

export function SocialAuthButtons({
  label = "Or continue with",
  onGoogle,
  onLinkedIn,
  disabled = false,
}: SocialAuthButtonsProps) {
  return (
    <div className="auth-page__social auth-page__social--branded">
      <span>{label}</span>
      <div>
        <button
          type="button"
          onClick={onGoogle}
          disabled={disabled}
          aria-label="Continue with Google"
        >
          <GoogleSocialIcon />
          <span>Google</span>
        </button>
        <button
          type="button"
          onClick={onLinkedIn}
          disabled={disabled}
          aria-label="Continue with LinkedIn"
        >
          <LinkedInSocialIcon />
          <span>LinkedIn</span>
        </button>
      </div>
    </div>
  );
}
