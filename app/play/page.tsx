"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, RefreshCw, Shuffle, Target } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import {
  DICEBEAR_GAMY_STYLES,
  getAvatarUrl,
  getDeterministicAvatarIndex,
} from "../lib/game-avatar";
import { clearArenaSessionStorage } from "../lib/play";
import {
  getArenaAccessCodeVisibility,
  validateAccessCode,
} from "../lib/play-api";
import { ArenaInputCheck } from "../components/common/ArenaInputCheck";

const NICKNAME_THEMES = [
  ["Mighty", "Golden", "Turbo", "Legendary"],
  ["Ninja", "Wizard", "Dragon", "Phoenix"],
  ["Seeker", "Champion", "Explorer", "Rebel"],
] as const;

let lastGeneratedNickname = "";

function randomIndex(length: number) {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return values[0] % length;
  }
  return Math.floor(Math.random() * length);
}

function generateNickname() {
  let nickname = "";

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const theme = NICKNAME_THEMES[randomIndex(NICKNAME_THEMES.length)];
    const adjective = theme[randomIndex(theme.length)];
    const nounTheme =
      NICKNAME_THEMES[randomIndex(NICKNAME_THEMES.length)];
    const noun = nounTheme[randomIndex(nounTheme.length)];
    const number = 10 + randomIndex(90);
    nickname = `${adjective}${noun}${number}`;

    if (nickname !== lastGeneratedNickname) break;
  }

  lastGeneratedNickname = nickname;
  return nickname;
}

function PlayEntryContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const rawCode = searchParams.get("access_code") || searchParams.get("pin") || "";
  const [pin, setPin] = useState(rawCode.replace(/\D/g, "").slice(0, 4));
  const [nickname, setNickname] = useState("");
  const [avatarIndex, setAvatarIndex] = useState(() =>
    getDeterministicAvatarIndex(rawCode ? "Arena Player" : "Arena Player"),
  );
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState("");
  const [soloPlay, setSoloPlay] = useState(false);
  const [arenaIsPublic, setArenaIsPublic] = useState<boolean | null>(null);
  const [visibilityCheckFailed, setVisibilityCheckFailed] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const step = pin.length === 4 ? "nickname" : "pin";
  const displayName = nickname.trim() || "Arena Player";
  const avatarStyle = DICEBEAR_GAMY_STYLES[avatarIndex];

  useEffect(() => {
    clearArenaSessionStorage();
  }, []);

  useEffect(() => {
    if (!/^\d{4}$/.test(pin)) return;

    const controller = new AbortController();
    getArenaAccessCodeVisibility(pin, controller.signal)
      .then(({ is_public }) => setArenaIsPublic(is_public))
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Could not check arena visibility", caught);
        setVisibilityCheckFailed(true);
      });

    return () => controller.abort();
  }, [pin]);

  const updatePin = (index: number, value: string) => {
    const digits = pin.split("");
    while (digits.length < 4) digits.push("");
    const digit = value.replace(/\D/g, "").slice(-1);
    digits[index] = digit;
    const nextPin = digits.join("").replace(/\s/g, "").slice(0, 4);
    setPin(nextPin);
    setError("");
    setSoloPlay(false);
    setArenaIsPublic(null);
    setVisibilityCheckFailed(false);

    if (digit && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const digits = event.clipboardData
      .getData("text/plain")
      .replace(/\D/g, "")
      .slice(0, 4);
    if (digits) {
      setPin(digits);
      setSoloPlay(false);
      setArenaIsPublic(null);
      setVisibilityCheckFailed(false);
      inputRefs.current[Math.min(digits.length - 1, 3)]?.focus();
    }
  };

  const changeAvatar = () => {
    setAvatarIndex((current) => (current + 1) % DICEBEAR_GAMY_STYLES.length);
  };

  const submitJoin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^\d{4}$/.test(pin)) {
      setError("Enter a valid 4-digit play code.");
      return;
    }

    setIsJoining(true);
    setError("");
    let existingGuestPlayerToken: string | undefined;
    try {
      const activeSession = localStorage.getItem("active_arena_session");
      if (activeSession) {
        const parsed = JSON.parse(activeSession) as {
          guest_player_token?: string;
        };
        existingGuestPlayerToken = parsed.guest_player_token;
      }
    } catch {
      existingGuestPlayerToken = undefined;
    }
    clearArenaSessionStorage();

    const selectedName = nickname.trim() || generateNickname();
    try {
      if (soloPlay) {
        router.push(
          `/play/solo?access_code=${encodeURIComponent(pin)}&name=${encodeURIComponent(selectedName)}`,
        );
        return;
      }

      const result = await validateAccessCode(
        pin,
        selectedName,
        avatarStyle,
        undefined,
        existingGuestPlayerToken,
      );

      localStorage.setItem(
        "active_arena_session",
        JSON.stringify({
          player_id: result.player_id,
          guest_player_token: result.guest_player_token,
          player_username: result.player_username,
          arena_id: result.arena_id,
          joined_at: Date.now(),
        }),
      );
      localStorage.setItem("current_access_code", pin);
      localStorage.setItem("current_player_name", result.player_username);
      localStorage.setItem(`joined_arena_${pin}`, JSON.stringify(result));
      localStorage.setItem(
        `player_avatar_style_${result.player_username}`,
        avatarStyle,
      );

      router.push(
        `/play/lobby?access_code=${encodeURIComponent(pin)}&name=${encodeURIComponent(result.player_username)}`,
      );
    } catch (caught) {
      const response = caught as {
        response?: { data?: { detail?: string } };
      };
      setError(
        response.response?.data?.detail ||
          "Could not join this arena. Check the play code and try again.",
      );
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <main id="play-entry" className="play-entry">
      <div className="play-entry__glow" aria-hidden="true" />
      <button
        type="button"
        className="play-entry__home"
        onClick={() => router.push("/")}
        aria-label="Back to Home"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Home</span>
      </button>
      <motion.section
        className="play-entry__card"
        aria-labelledby="play-entry-title"
        initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.38 }}
      >
        {step === "pin" ? (
          <>
            <div className="play-entry__eyebrow">
              <Target size={14} aria-hidden="true" />
              Live Arena
            </div>
            <h1 id="play-entry-title">Enter the <span>Arena</span></h1>
            <p>Enter the 4-digit code from your host.</p>
            <form onSubmit={(event) => event.preventDefault()} className="play-entry__pin-form">
              <div className="play-entry__digits" onPaste={handlePaste}>
                {Array.from({ length: 4 }, (_, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      inputRefs.current[index] = element;
                    }}
                    className="play-entry__digit"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    value={pin[index] || ""}
                    aria-label={`Play code digit ${index + 1} of 4`}
                    onChange={(event) => updatePin(index, event.target.value)}
                    onPaste={handlePaste}
                  />
                ))}
              </div>
            </form>
          </>
        ) : (
          <>
            <div className="play-entry__eyebrow">
              <Target size={14} aria-hidden="true" />
              Code {pin}
            </div>
            <h1 id="play-entry-title">Choose your <span>Nickname</span></h1>
            <p>Your nickname is optional. Leave it blank for a random player name.</p>

            <form onSubmit={submitJoin} className="play-entry__nickname-form">
              <motion.div
                className="play-entry__avatar"
                key={`${avatarStyle}-${displayName}`}
                initial={reduceMotion ? false : { scale: 0.78, rotate: -8, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 280, damping: 18 }}
              >
                {/* DiceBear is a remote SVG avatar service. */}
                <Image
                  src={getAvatarUrl(displayName, avatarStyle)}
                  alt={`${displayName} avatar`}
                  width={132}
                  height={132}
                  unoptimized
                  loading="eager"
                />
                <button
                  type="button"
                  onClick={changeAvatar}
                  aria-label="Change avatar"
                  title="Change avatar"
                >
                  <Shuffle size={16} aria-hidden="true" />
                </button>
              </motion.div>

              <div className="play-entry__nickname-row">
                <input
                  type="text"
                  maxLength={40}
                  value={nickname}
                  onChange={(event) => {
                    const nextName = event.target.value;
                    setNickname(nextName);
                    setAvatarIndex(
                      getDeterministicAvatarIndex(nextName || "Arena Player"),
                    );
                  }}
                  placeholder="Optional nickname"
                  aria-label="Nickname"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextName = generateNickname();
                    setNickname(nextName);
                    setAvatarIndex(getDeterministicAvatarIndex(nextName));
                    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
                      navigator.vibrate(20);
                    }
                  }}
                  aria-label="Generate nickname"
                  title="Generate nickname"
                >
                  <RefreshCw size={17} aria-hidden="true" />
                </button>
              </div>

              {arenaIsPublic && (
                <ArenaInputCheck
                  id="solo-play"
                  checked={soloPlay}
                  onChange={setSoloPlay}
                  label="Play solo"
                  description="You control when to continue."
                  className="play-entry__solo-option"
                />
              )}
              {visibilityCheckFailed && (
                <p className="play-entry__error" role="status">
                  Solo availability could not be checked. You can still join a
                  hosted game.
                </p>
              )}

              {error && <p className="play-entry__error" role="alert">{error}</p>}

              <button
                type="submit"
                className="play-entry__join"
                disabled={isJoining}
              >
                {isJoining
                  ? soloPlay
                    ? "Loading..."
                    : "Joining..."
                  : soloPlay
                    ? "Start Solo Game"
                    : "Join Game"}
              </button>
              <button
                type="button"
                className="play-entry__back"
                onClick={() => {
                  setPin("");
                  setNickname("");
                  setError("");
                  setSoloPlay(false);
                  setArenaIsPublic(null);
                  setVisibilityCheckFailed(false);
                  clearArenaSessionStorage();
                }}
              >
                Change play code
              </button>
            </form>
          </>
        )}

        {step === "pin" && error && (
          <p className="play-entry__error" role="alert">{error}</p>
        )}
      </motion.section>
    </main>
  );
}

export default function PlayEntryPage() {
  return (
    <Suspense fallback={<main className="play-entry" />}>
      <PlayEntryContent />
    </Suspense>
  );
}
