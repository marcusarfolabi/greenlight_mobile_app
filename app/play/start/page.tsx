"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Zap } from "lucide-react";

function GameStartContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pin = searchParams.get("access_code") || "";
  const playerName = searchParams.get("name") || "";
  const [phase, setPhase] = useState<"starting" | "ready" | "loading">("starting");

  useEffect(() => {
    if (!pin) {
      router.replace("/play");
      return;
    }

    const readyTimer = window.setTimeout(() => setPhase("ready"), 900);
    const loadingTimer = window.setTimeout(() => setPhase("loading"), 2200);
    const quizTimer = window.setTimeout(() => {
      router.replace(
        `/play/quiz?access_code=${encodeURIComponent(pin)}&name=${encodeURIComponent(playerName)}`,
      );
    }, 3600);

    return () => {
      window.clearTimeout(readyTimer);
      window.clearTimeout(loadingTimer);
      window.clearTimeout(quizTimer);
    };
  }, [pin, playerName, router]);

  return (
    <main id="game-start" className="game-start">
      <div className="game-start__glow" aria-hidden="true" />
      <div className="game-start__content">
        <span className="game-start__icon"><Zap /></span>
        <span className="game-start__eyebrow">Arena {pin}</span>
        <h1>
          {phase === "starting"
            ? "Get ready"
            : phase === "ready"
              ? "3 · 2 · 1"
              : "Go!"}
        </h1>
        {playerName && <p>{playerName}, the round is starting.</p>}
      </div>
    </main>
  );
}

export default function GameStartPage() {
  return (
    <Suspense fallback={<main className="game-start" />}>
      <GameStartContent />
    </Suspense>
  );
}
