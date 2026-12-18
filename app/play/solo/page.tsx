"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Brain,
  Check,
  ChevronRight,
  Clock3,
  Crown,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import GuestArenaHeader from "@/app/components/common/GuestArenaHeader";
import { AccessibleTimerAnnouncement } from "@/app/components/common/AccessibleTimerAnnouncement";
import {
  getPublicSoloArena,
  type SoloArena,
} from "@/app/lib/play-api";
import {
  markLocalSoloPracticeAttemptSynced,
  saveLocalSoloPracticeAttempt,
  type LocalSoloPracticeAttempt,
} from "@/app/lib/solo-practice-progress";
import {
  playerApi,
  type SoloPracticeTimerMode,
} from "@/app/lib/player-api";
import { getRandomAnswerResultMessage } from "@/app/play/answer-result-messages";
import { useAuthStore } from "@/app/stores/use-auth-store";

const STANDARD_TIME_LIMIT_SECONDS = 15;
const RELAXED_TIME_LIMIT_SECONDS = 30;

function getTimerLimit(mode: SoloPracticeTimerMode): number | null {
  if (mode === "untimed") return null;
  return mode === "relaxed"
    ? RELAXED_TIME_LIMIT_SECONDS
    : STANDARD_TIME_LIMIT_SECONDS;
}

function createAttemptId() {
  return crypto.randomUUID();
}

function SoloBackdrop() {
  return (
    <div className="game-lobby__backdrop" aria-hidden="true">
      <span className="game-lobby__orb game-lobby__orb--one" />
      <span className="game-lobby__orb game-lobby__orb--two" />
      <span className="game-lobby__grid-light" />
      <span className="game-lobby__particles">
        {Array.from({ length: 12 }, (_, index) => (
          <i key={index} />
        ))}
      </span>
    </div>
  );
}

function SoloGameHeader({
  accessCode,
  arenaName,
  playerName,
  score,
  joinUrl,
  soundEnabled,
  volume,
  onToggleSound,
  onShare,
  onVolumeChange,
  onExit,
}: {
  accessCode: string;
  arenaName: string;
  playerName: string;
  score: number;
  joinUrl: string;
  soundEnabled: boolean;
  volume: number;
  onToggleSound: () => void;
  onShare: () => void | Promise<void>;
  onVolumeChange: (volume: number) => void;
  onExit: () => void;
}) {
  return (
    <>
      <GuestArenaHeader
        className="game-quiz__header solo-quiz__guest-header"
        accessCode={accessCode}
        joinUrl={joinUrl}
        soundEnabled={soundEnabled}
        soundLabel="solo game sounds"
        onToggleSound={onToggleSound}
        onShare={onShare}
        onLogout={onExit}
        logoutLabel="Exit solo game"
        volume={volume}
        volumeLabel="Game sound volume"
        onVolumeChange={onVolumeChange}
      />
      <div className="solo-quiz__playerbar">
        <div className="solo-quiz__identity">
          <h1>{arenaName}</h1>
          <p>Solo challenge · {playerName}</p>
        </div>
        <div className="solo-quiz__score-chip" aria-label={`Score ${score} points`}>
          <Trophy aria-hidden="true" />
          <strong>{score.toLocaleString()}</strong>
          <span>pts</span>
        </div>
      </div>
    </>
  );
}

function SoloPlayContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const accessCode = searchParams.get("access_code") || "";
  const playerName = searchParams.get("name")?.trim() || "Solo player";
  const user = useAuthStore((state) => state.user);
  const authHasHydrated = useAuthStore((state) => state.hasHydrated);
  const [arena, setArena] = useState<SoloArena | null>(null);
  const [roundQuestions, setRoundQuestions] =
    useState<SoloArena["questions"]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const joinUrl = `https://greenlightquiz.com/play?access_code=${encodeURIComponent(accessCode)}`;
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(100);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [visibleQuestionText, setVisibleQuestionText] = useState("");
  const [questionTypingComplete, setQuestionTypingComplete] = useState(false);
  const [countdownActive, setCountdownActive] = useState(false);
  const [answerResultMessage, setAnswerResultMessage] = useState("");
  const [score, setScore] = useState(0);
  const [answerPoints, setAnswerPoints] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [initialCountdown, setInitialCountdown] = useState<number | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [timerMode, setTimerMode] = useState<SoloPracticeTimerMode>("timed");
  const [hasInteractedWithTimer, setHasInteractedWithTimer] = useState(false);
  const [roundType, setRoundType] = useState<"full" | "retry_missed">("full");
  const [sourceAttemptId, setSourceAttemptId] = useState<string | undefined>();
  const [clientAttemptId, setClientAttemptId] = useState("");
  const [lastAttempt, setLastAttempt] =
    useState<LocalSoloPracticeAttempt | null>(null);
  const [syncError, setSyncError] = useState("");
  const answersRef = useRef<LocalSoloPracticeAttempt["answers"]>([]);
  const questionStartedAtRef = useRef(0);
  const elapsedSecondsRef = useRef(0);
  const [elapsedQuestionSeconds, setElapsedQuestionSeconds] = useState(0);
  const answerSoundRef = useRef<HTMLAudioElement | null>(null);
  const correctAnswerSoundRef = useRef<HTMLAudioElement | null>(null);
  const wrongAnswerSoundRef = useRef<HTMLAudioElement | null>(null);
  const countdownSoundRef = useRef<HTMLAudioElement | null>(null);
  const finishSoundRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const lastTypingClickAtRef = useRef(0);
  const countdownSoundPlayedRef = useRef(false);
  const timeoutSoundPlayedRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  const volumeRef = useRef(volume);
  const reduceMotion = useReducedMotion();

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }
    return audioContextRef.current;
  }, []);

  const playSound = useCallback(
    (kind: "answer" | "correct" | "wrong" | "countdown" | "finish") => {
      if (!soundEnabled || volume === 0) return;
      const soundRef =
        kind === "answer"
          ? answerSoundRef
          : kind === "correct"
            ? correctAnswerSoundRef
            : kind === "wrong"
              ? wrongAnswerSoundRef
              : kind === "countdown"
                ? countdownSoundRef
                : finishSoundRef;
      const path =
        kind === "answer"
          ? "/audios/join.mp3"
          : kind === "correct"
            ? "/audios/correct_answer_clapping.mp3"
            : kind === "wrong"
              ? "/audios/wrong_answer.mp3"
              : kind === "countdown"
                ? "/audios/countdown.wav"
                : "/audios/show-game.wav";
      if (!soundRef.current) soundRef.current = new Audio(path);
      soundRef.current.currentTime = 0;
      soundRef.current.volume =
        (kind === "answer"
          ? 0.42
          : kind === "correct"
            ? 0.65
            : kind === "wrong"
            ? 0.65
            : kind === "countdown"
              ? 0.6
              : 0.58) *
        (volume / 100);
      void soundRef.current.play().catch(() => undefined);
    },
    [soundEnabled, volume],
  );

  const playFeedbackTone = useCallback(
    (isCorrect: boolean) => {
      if (!soundEnabled || volume === 0) return;
      const context = getAudioContext();
      if (context.state === "suspended") {
        void context.resume().catch(() => undefined);
      }

      const notes = isCorrect ? [659, 880] : [294, 220];
      notes.forEach((frequency, index) => {
        const startAt = context.currentTime + index * 0.11;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = isCorrect ? "sine" : "triangle";
        oscillator.frequency.setValueAtTime(frequency, startAt);
        gain.gain.setValueAtTime(0.055 * (volume / 100), startAt);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.12);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(startAt);
        oscillator.stop(startAt + 0.13);
      });
    },
    [getAudioContext, soundEnabled, volume],
  );

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    volumeRef.current = volume;
    if (answerSoundRef.current) {
      answerSoundRef.current.volume = 0.42 * (volume / 100);
    }
    if (correctAnswerSoundRef.current) {
      correctAnswerSoundRef.current.volume = 0.65 * (volume / 100);
    }
    if (wrongAnswerSoundRef.current) {
      wrongAnswerSoundRef.current.volume = 0.65 * (volume / 100);
    }
    if (countdownSoundRef.current) {
      countdownSoundRef.current.volume = 0.6 * (volume / 100);
    }
    if (finishSoundRef.current) {
      finishSoundRef.current.volume = 0.58 * (volume / 100);
    }
    if (!soundEnabled || volume === 0) {
      answerSoundRef.current?.pause();
      correctAnswerSoundRef.current?.pause();
      wrongAnswerSoundRef.current?.pause();
      countdownSoundRef.current?.pause();
      finishSoundRef.current?.pause();
      void audioContextRef.current?.suspend().catch(() => undefined);
    }
  }, [soundEnabled, volume]);

  useEffect(
    () => () => {
      answerSoundRef.current?.pause();
      correctAnswerSoundRef.current?.pause();
      wrongAnswerSoundRef.current?.pause();
      countdownSoundRef.current?.pause();
      finishSoundRef.current?.pause();
      void audioContextRef.current?.close();
      audioContextRef.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!accessCode) {
      return;
    }

    const controller = new AbortController();
    getPublicSoloArena(accessCode, controller.signal)
      .then((result) => {
        if (!result.questions.length) {
          setError("This arena has no playable questions.");
          return;
        }
        setArena(result);
        setRoundQuestions(result.questions);
        setTimeRemaining(0);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        const detail =
          typeof cause === "object" &&
          cause !== null &&
          "response" in cause &&
          typeof cause.response === "object" &&
          cause.response !== null &&
          "data" in cause.response &&
          typeof cause.response.data === "object" &&
          cause.response.data !== null &&
          "detail" in cause.response.data &&
          typeof cause.response.data.detail === "string"
            ? cause.response.data.detail
            : "Could not load this public arena.";
        setError(detail);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [accessCode]);

  const question = roundQuestions[questionIndex];
  const activeTimeLimit = question ? getTimerLimit(timerMode) : null;

  useEffect(() => {
    if (initialCountdown === null) return;

    const timer = window.setTimeout(() => {
      setInitialCountdown((current) =>
        current === null || current <= 1 ? null : current - 1,
      );
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [initialCountdown]);

  useEffect(() => {
    if (!question || !hasStarted || initialCountdown !== null) {
      queueMicrotask(() => {
        setVisibleQuestionText("");
        setQuestionTypingComplete(false);
      });
      return;
    }
    if (reduceMotion) {
      queueMicrotask(() => {
        setVisibleQuestionText(question.prompt_text);
        setQuestionTypingComplete(true);
      });
      return;
    }

    queueMicrotask(() => {
      setVisibleQuestionText("");
      setQuestionTypingComplete(false);
    });
    let characterIndex = 0;
    const typingTimer = window.setInterval(() => {
      characterIndex += 1;
      setVisibleQuestionText(question.prompt_text.slice(0, characterIndex));

      const now = performance.now();
      if (
        soundEnabledRef.current &&
        volumeRef.current > 0 &&
        now - lastTypingClickAtRef.current >= 85
      ) {
        lastTypingClickAtRef.current = now;
        const context = getAudioContext();
        if (context.state === "suspended") {
          void context.resume().catch(() => undefined);
        }
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const startAt = context.currentTime;
        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(
          1250 + (characterIndex % 3) * 90,
          startAt,
        );
        oscillator.frequency.exponentialRampToValueAtTime(720, startAt + 0.025);
        gain.gain.setValueAtTime(
          0.018 * (volumeRef.current / 100),
          startAt,
        );
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.03);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(startAt);
        oscillator.stop(startAt + 0.03);
      }

      if (characterIndex >= question.prompt_text.length) {
        window.clearInterval(typingTimer);
        setQuestionTypingComplete(true);
      }
    }, 18);

    return () => window.clearInterval(typingTimer);
  }, [getAudioContext, hasStarted, initialCountdown, question, reduceMotion]);

  useEffect(() => {
    if (
      !question ||
      !hasStarted ||
      initialCountdown !== null ||
      !questionTypingComplete
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setTimeRemaining(activeTimeLimit ?? 0);
      setCountdownActive(true);
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [
    activeTimeLimit,
    hasStarted,
    initialCountdown,
    question,
    questionTypingComplete,
  ]);

  useEffect(() => {
    if (
      !question ||
      !hasStarted ||
      initialCountdown !== null ||
      !countdownActive ||
      selectedAnswer !== null ||
      timedOut ||
      finished
    ) {
      return;
    }

    questionStartedAtRef.current = Date.now();
    elapsedSecondsRef.current = 0;
    const timer = window.setInterval(() => {
      const elapsedSeconds =
        (Date.now() - questionStartedAtRef.current) / 1000;
      elapsedSecondsRef.current = Math.min(activeTimeLimit ?? 300, elapsedSeconds);
      setElapsedQuestionSeconds(elapsedSecondsRef.current);
      if (activeTimeLimit !== null) {
        const remaining = Math.max(
          0,
          Math.ceil(activeTimeLimit - elapsedSeconds),
        );
        setTimeRemaining(remaining);
        if (remaining === 0) {
          setTimedOut(true);
          setAnswerResultMessage(getRandomAnswerResultMessage(false));
          if (!answersRef.current.some((answer) => answer.question_id === question.id)) {
            answersRef.current = [
              ...answersRef.current,
              {
                question_id: question.id,
                selected_option_index: null,
                timed_out: true,
                elapsed_seconds: elapsedSecondsRef.current,
                is_correct: false,
                skill_tags: question.skill_tags ?? [],
              },
            ];
          }
        }
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [
    activeTimeLimit,
    countdownActive,
    finished,
    hasStarted,
    initialCountdown,
    questionIndex,
    question,
    selectedAnswer,
    timedOut,
  ]);

  useEffect(() => {
    if (
      timeRemaining !== 5 ||
      selectedAnswer !== null ||
      timedOut ||
      countdownSoundPlayedRef.current
    ) {
      return;
    }
    countdownSoundPlayedRef.current = true;
    playSound("countdown");
  }, [playSound, selectedAnswer, timeRemaining, timedOut]);

  useEffect(() => {
    if (!timedOut || timeoutSoundPlayedRef.current) return;
    timeoutSoundPlayedRef.current = true;
    playFeedbackTone(false);
  }, [playFeedbackTone, timedOut]);

  useEffect(() => {
    if (!finished || reduceMotion) return;
    confetti({
      particleCount: 90,
      spread: 76,
      origin: { y: 0.65 },
      colors: ["#22c55e", "#facc15", "#3b82f6", "#f97316"],
    });
  }, [finished, reduceMotion]);

  const recordAnswer = (answerIndex: number, isCorrect: boolean) => {
    if (
      !question ||
      answersRef.current.some((answer) => answer.question_id === question.id)
    ) {
      return;
    }
    const elapsedSeconds =
      Math.round(elapsedSecondsRef.current * 1000) / 1000;
    const answer = {
      question_id: question.id,
      selected_option_index: answerIndex,
      timed_out: false,
      elapsed_seconds: Math.round(elapsedSeconds * 1000) / 1000,
      is_correct: isCorrect,
      skill_tags: question.skill_tags ?? [],
    };
    answersRef.current = [...answersRef.current, answer];
  };

  const submitAnswer = (answerIndex: number) => {
    if (
      !question ||
      !hasStarted ||
      initialCountdown !== null ||
      selectedAnswer !== null ||
      timedOut
    ) {
      return;
    }
    const elapsedSeconds =
      Math.round(elapsedSecondsRef.current * 1000) / 1000;
    const isCorrect = answerIndex === question.correct_option_index;
    playSound(isCorrect ? "correct" : "wrong");
    if (isCorrect) {
      const scorePercentage =
        activeTimeLimit === null
          ? 1
          : (() => {
              const timePercentage = elapsedSeconds / activeTimeLimit;
              return timePercentage <= 0.2
                ? 1
                : Math.max(0, 1 - (timePercentage - 0.2) / 0.8);
            })();
      const points = Math.floor(question.point_value * scorePercentage);
      setAnswerPoints(points);
      setScore((current) => current + points);
      setCorrectCount((current) => current + 1);
    } else {
      setAnswerPoints(0);
    }
    setAnswerResultMessage(getRandomAnswerResultMessage(isCorrect));
    recordAnswer(answerIndex, isCorrect);
    setSelectedAnswer(answerIndex);
  };

  const finishRound = () => {
    if (!arena || !clientAttemptId) return;
    const attempt: LocalSoloPracticeAttempt = {
      client_attempt_id: clientAttemptId,
      arena_id: arena.arena_id,
      arena_name: arena.arena_name,
      timer_mode: timerMode,
      round_type: roundType,
      ...(sourceAttemptId ? { source_attempt_id: sourceAttemptId } : {}),
      answers: answersRef.current,
      score,
      correct_answers: correctCount,
      total_questions: roundQuestions.length,
      completed_at: new Date().toISOString(),
      ...(authHasHydrated && user?.role === "user"
        ? { owner_user_id: user.id }
        : {}),
    };
    setSyncError("");
    try {
      saveLocalSoloPracticeAttempt(attempt);
    } catch (caught) {
      console.error("Could not save solo practice progress on this device.", caught);
      setSyncError("This run could not be saved on the device.");
    }
    setLastAttempt(attempt);
    setFinished(true);

    if (authHasHydrated && user?.role === "user") {
      playerApi
        .recordPracticeAttempt({
          client_attempt_id: attempt.client_attempt_id,
          arena_id: attempt.arena_id,
          timer_mode: attempt.timer_mode,
          round_type: attempt.round_type,
          ...(attempt.source_attempt_id
            ? { source_attempt_id: attempt.source_attempt_id }
            : {}),
          answers: attempt.answers.map((answer) => ({
            question_id: answer.question_id,
            selected_option_index: answer.selected_option_index,
            timed_out: answer.timed_out,
            elapsed_seconds: answer.elapsed_seconds,
          })),
        })
        .then(() =>
          markLocalSoloPracticeAttemptSynced(
            attempt.client_attempt_id,
            user.id,
          ),
        )
        .catch((caught: unknown) => {
          console.error("Could not sync solo practice progress.", caught);
          setSyncError(
            "Progress is saved on this device. Sync it later from your progress page.",
          );
        });
    }
  };

  const continueQuiz = () => {
    if (!arena || (!timedOut && selectedAnswer === null)) return;
    countdownSoundRef.current?.pause();
    if (countdownSoundRef.current) {
      countdownSoundRef.current.currentTime = 0;
    }
    correctAnswerSoundRef.current?.pause();
    if (correctAnswerSoundRef.current) {
      correctAnswerSoundRef.current.currentTime = 0;
    }
    wrongAnswerSoundRef.current?.pause();
    if (wrongAnswerSoundRef.current) wrongAnswerSoundRef.current.currentTime = 0;
    if (questionIndex === roundQuestions.length - 1) {
      playSound("finish");
      finishRound();
      return;
    }
    const nextIndex = questionIndex + 1;
    setQuestionIndex(nextIndex);
    setSelectedAnswer(null);
    setAnswerPoints(0);
    setElapsedQuestionSeconds(0);
    setTimedOut(false);
    setCountdownActive(false);
    setTimeRemaining(0);
    countdownSoundPlayedRef.current = false;
    timeoutSoundPlayedRef.current = false;
  };

  const startFirstRound = () => {
    if (!arena) return;
    setClientAttemptId(createAttemptId());
    answersRef.current = [];
    setRoundType("full");
    setSourceAttemptId(undefined);
    setQuestionIndex(0);
    setScore(0);
    setCorrectCount(0);
    setElapsedQuestionSeconds(0);
    setHasStarted(true);
    setInitialCountdown(3);
    setCountdownActive(false);
    setTimeRemaining(0);
  };

  const retryMissedQuestions = () => {
    if (!lastAttempt) return;
    const missedQuestionIds = new Set(
      lastAttempt.answers
        .filter((answer) => !answer.is_correct)
        .map((answer) => answer.question_id),
    );
    const missedQuestions = roundQuestions.filter((item) =>
      missedQuestionIds.has(item.id),
    );
    if (!missedQuestions.length) return;

    setRoundQuestions(missedQuestions);
    setRoundType("retry_missed");
    setSourceAttemptId(lastAttempt.client_attempt_id);
    setClientAttemptId(createAttemptId());
    answersRef.current = [];
    setQuestionIndex(0);
    setScore(0);
    setCorrectCount(0);
    setElapsedQuestionSeconds(0);
    setSelectedAnswer(null);
    setTimedOut(false);
    setFinished(false);
    setHasStarted(true);
    setInitialCountdown(null);
    setCountdownActive(false);
    setTimeRemaining(0);
    countdownSoundPlayedRef.current = false;
    timeoutSoundPlayedRef.current = false;
  };

  const shareJoinUrl = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Join my Greenlight Quiz arena",
          text: `Join with access code ${accessCode}`,
          url: joinUrl,
        });
      } else {
        await navigator.clipboard.writeText(joinUrl);
      }
    } catch {
      // Sharing can be cancelled by the user.
    }
  };

  if (!accessCode) {
    return (
      <main className="game-quiz solo-quiz">
        <SoloBackdrop />
        <div className="game-quiz__shell">
          <section className="solo-quiz__card" role="alert">
            <h1>Solo play unavailable</h1>
            <p>Enter a public arena code to play solo.</p>
            <button type="button" onClick={() => router.replace("/play")}>
              Back to play
            </button>
          </section>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="game-quiz solo-quiz">
        <SoloBackdrop />
        <div className="game-quiz__shell">
          <section className="solo-quiz__card solo-quiz__loading" role="status">
            <span aria-hidden="true" />
            <p>Loading your solo challenge...</p>
          </section>
        </div>
      </main>
    );
  }

  if (error || !arena) {
    return (
      <main className="game-quiz solo-quiz">
        <SoloBackdrop />
        <div className="game-quiz__shell">
          <section className="solo-quiz__card" role="alert">
            <h1>Solo play unavailable</h1>
            <p>{error || "This arena could not be loaded."}</p>
            <button type="button" onClick={() => router.replace("/play")}>
              Back to play
            </button>
          </section>
        </div>
      </main>
    );
  }

  const soloHeaderProps = {
    accessCode,
    arenaName: arena.arena_name,
    playerName,
    score,
    joinUrl,
    soundEnabled,
    volume,
    onToggleSound: () => setSoundEnabled((current) => !current),
    onShare: shareJoinUrl,
    onVolumeChange: setVolume,
    onExit: () => router.replace("/play"),
  };

  const missedReviews =
    lastAttempt?.answers
      .filter((answer) => !answer.is_correct)
      .map((answer) => ({
        answer,
        question: roundQuestions.find((item) => item.id === answer.question_id),
      }))
      .filter((review) => review.question !== undefined) ?? [];

  if (!hasStarted && !finished) {
    return (
      <main className="game-quiz solo-quiz">
        <SoloBackdrop />
        <div className="game-quiz__shell">
          <SoloGameHeader {...soloHeaderProps} />
          <section className="solo-quiz__card solo-quiz__setup">
            <span className="player-eyebrow">Choose your pace</span>
            <h1>Prepare for {arena.arena_name}</h1>
            <div className="solo-quiz__timer-modes" role="group" aria-label="Practice timer">
              <button
                className={`solo-quiz__pace-option${hasInteractedWithTimer && timerMode === "timed" ? " is-description-visible" : ""}`}
                data-mode="timed"
                type="button"
                aria-pressed={timerMode === "timed"}
                aria-describedby="solo-pace-standard-description"
                onClick={() => {
                  setTimerMode("timed");
                  setHasInteractedWithTimer(true);
                }}
              >
                <span className="solo-quiz__pace-icon" aria-hidden="true">
                  <Zap />
                </span>
                <span className="solo-quiz__pace-copy">
                  <strong>Standard</strong>
                  <span
                    className="solo-quiz__pace-description"
                    id="solo-pace-standard-description"
                  >
                    15 seconds per question. A quick, focused challenge.
                  </span>
                </span>
                {timerMode === "timed" && <Check aria-hidden="true" />}
              </button>
              <button
                className={`solo-quiz__pace-option${hasInteractedWithTimer && timerMode === "relaxed" ? " is-description-visible" : ""}`}
                data-mode="relaxed"
                type="button"
                aria-pressed={timerMode === "relaxed"}
                aria-describedby="solo-pace-relaxed-description"
                onClick={() => {
                  setTimerMode("relaxed");
                  setHasInteractedWithTimer(true);
                }}
              >
                <span className="solo-quiz__pace-icon" aria-hidden="true">
                  <Clock3 />
                </span>
                <span className="solo-quiz__pace-copy">
                  <strong>Relaxed</strong>
                  <span
                    className="solo-quiz__pace-description"
                    id="solo-pace-relaxed-description"
                  >
                    30 seconds per question. More time to read and reason.
                  </span>
                </span>
                {timerMode === "relaxed" && <Check aria-hidden="true" />}
              </button>
              <button
                className={`solo-quiz__pace-option${hasInteractedWithTimer && timerMode === "untimed" ? " is-description-visible" : ""}`}
                data-mode="untimed"
                type="button"
                aria-pressed={timerMode === "untimed"}
                aria-describedby="solo-pace-untimed-description"
                onClick={() => {
                  setTimerMode("untimed");
                  setHasInteractedWithTimer(true);
                }}
              >
                <span className="solo-quiz__pace-icon" aria-hidden="true">
                  <Brain />
                </span>
                <span className="solo-quiz__pace-copy">
                  <strong>Untimed</strong>
                  <span
                    className="solo-quiz__pace-description"
                    id="solo-pace-untimed-description"
                  >
                    No clock or speed pressure. Earn full points at your own pace.
                  </span>
                </span>
                {timerMode === "untimed" && <Check aria-hidden="true" />}
              </button>
            </div>

            <button
              className="solo-quiz__finish player-primary-button "
              type="button"
              onClick={startFirstRound}
            >
              Start with a 3-second countdown
              <ChevronRight aria-hidden="true" />
            </button>
          </section>
        </div>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="game-quiz solo-quiz">
        <SoloBackdrop />
        <div className="game-quiz__shell">
          <SoloGameHeader {...soloHeaderProps} />
          <motion.section
            className="game-quiz__scoreboard solo-quiz__result"
            initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            aria-label="Solo game results"
          >
            <div className="game-quiz__scoreboard-heading">
              <Trophy aria-hidden="true" />
              <div>
                <span>
                  {roundType === "retry_missed"
                    ? "Missed-question retry complete"
                    : "Solo run complete"}
                </span>
                <h1>Your result</h1>
              </div>
            </div>
            <motion.article
              className="game-quiz__scoreboard-row game-quiz__scoreboard-row--you"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.15 }}
            >
              <strong className="game-quiz__rank">1</strong>
              <span className="game-quiz__avatar">
                {playerName.trim().slice(0, 1).toUpperCase() || "S"}
              </span>
              <div className="game-quiz__scoreboard-player">
                <strong>{playerName}</strong>
                <small><Crown aria-hidden="true" /> Solo champion</small>
                <div
                  className="game-quiz__score-progress"
                  role="progressbar"
                  aria-label="Your final score"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={100}
                >
                  <motion.span
                    initial={reduceMotion ? false : { width: 0 }}
                    animate={{ width: "100%" }}
                    transition={{ duration: reduceMotion ? 0 : 0.85 }}
                  />
                </div>
              </div>
              <div className="game-quiz__scoreboard-points">
                <b>{score.toLocaleString()}</b>
                <span>pts</span>
              </div>
            </motion.article>
            <div className="solo-quiz__result-summary">
              <div>
                <strong>{correctCount}/{roundQuestions.length}</strong>
                <span>Correct answers</span>
              </div>
              <div>
                <strong>
                  {Math.round((correctCount / roundQuestions.length) * 100)}%
                </strong>
                <span>Accuracy</span>
              </div>
            </div>
            {missedReviews.length > 0 && (
              <section className="solo-quiz__missed-review" aria-labelledby="missed-review-title">
                <h2 id="missed-review-title">Review missed questions</h2>
                {missedReviews.map(({ answer, question: missedQuestion }) => (
                  <article key={answer.question_id}>
                    <h3>{missedQuestion?.prompt_text}</h3>
                    <p>
                      Correct answer:{" "}
                      <strong>
                        {missedQuestion?.options[
                          missedQuestion.correct_option_index
                        ]}
                      </strong>
                    </p>
                    <p>
                      {missedQuestion?.explanation ||
                        "An explanation is not available for this question yet."}
                    </p>
                    {missedQuestion?.skill_tags?.length ? (
                      <span>{missedQuestion.skill_tags.join(" · ")}</span>
                    ) : null}
                  </article>
                ))}
              </section>
            )}
            {syncError && (
              <p className="solo-quiz__sync-error" role="alert">
                {syncError}
              </p>
            )}
            {missedReviews.length > 0 && (
              <button
                className="solo-quiz__finish"
                type="button"
                onClick={retryMissedQuestions}
              >
                Retry missed questions
                <ChevronRight aria-hidden="true" />
              </button>
            )}
            <Link className="solo-quiz__progress-link" href="/practice/progress">
              View learning progress <ChevronRight aria-hidden="true" />
            </Link>
            {user?.role !== "user" && (
              <Link
                className="solo-quiz__progress-link"
                href={
                  user
                    ? "/signup?role=user&next=%2Fpractice%2Fprogress"
                    : "/login?next=%2Fpractice%2Fprogress"
                }
              >
                {user
                  ? "Create a player account to sync device progress"
                  : "Sign in to sync device progress"}{" "}
                <ChevronRight aria-hidden="true" />
              </Link>
            )}
            <button
              className="solo-quiz__finish"
              type="button"
              onClick={() => router.replace("/play")}
            >
              Finish
              <ChevronRight aria-hidden="true" />
            </button>
          </motion.section>
        </div>
      </main>
    );
  }

  return (
    <main className="game-quiz solo-quiz">
      <SoloBackdrop />
      <div className="game-quiz__shell">
        <SoloGameHeader {...soloHeaderProps} />
        {question && (
          <motion.section
            className="game-quiz__question solo-quiz__question"
            aria-label="Solo question"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            key={question.id}
          >
            <div className="solo-quiz__progress">
              <div className="game-quiz__topline">
                <span>
                  Question {questionIndex + 1} of {roundQuestions.length}
                </span>
                <strong>{question.point_value} pts</strong>
              </div>
              <div
                className="solo-quiz__progress-track"
                role="progressbar"
                aria-label="Quiz progress"
                aria-valuemin={0}
                aria-valuemax={roundQuestions.length}
                aria-valuenow={questionIndex + 1}
              >
                <motion.span
                  initial={reduceMotion ? false : { width: 0 }}
                  animate={{
                    width: `${((questionIndex + 1) / roundQuestions.length) * 100}%`,
                  }}
                  transition={{ duration: reduceMotion ? 0 : 0.45 }}
                />
              </div>
            </div>

            {activeTimeLimit === null ? (
              <div className="solo-quiz__untimed-label">Untimed practice</div>
            ) : (
              <div
                className={`game-quiz__timer${timeRemaining <= 5 ? " game-quiz__timer--urgent" : ""}`}
                aria-label={`${timeRemaining} seconds remaining`}
              >
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle className="game-quiz__timer-track" cx="60" cy="60" r="52" />
                  <circle
                    className="game-quiz__timer-progress"
                    cx="60"
                    cy="60"
                    r="52"
                    style={{
                      strokeDashoffset:
                        326.73 * (1 - timeRemaining / activeTimeLimit),
                    }}
                  />
                </svg>
                <strong>{timeRemaining}</strong>
                <span>sec</span>
              </div>
            )}
            {activeTimeLimit !== null && (
              <AccessibleTimerAnnouncement
                key={`${questionIndex}-${timerMode}`}
                remainingSeconds={timeRemaining}
                timeLimitSeconds={activeTimeLimit}
                announceTimeUp={timedOut}
              />
            )}

            <motion.h1
              className="game-quiz__typed-question solo-quiz__question-text"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : 0.08 }}
            >
              {visibleQuestionText}
            </motion.h1>

            <div className="game-quiz__options">
              {question.options.map((option, index) => {
                const isSelected = selectedAnswer === index;
                const isCorrect = index === question.correct_option_index;
                const hasRevealed = selectedAnswer !== null || timedOut;
                return (
                  <motion.button
                    type="button"
                    key={`${question.id}-${index}`}
                    className={[
                      "game-quiz__option",
                      `game-quiz__option--${index % 4}`,
                      isSelected ? "game-quiz__option--selected" : "",
                      hasRevealed && isCorrect ? "game-quiz__option--correct" : "",
                      isSelected && !isCorrect ? "game-quiz__option--wrong" : "",
                    ].join(" ")}
                    disabled={hasRevealed}
                    onClick={() => submitAnswer(index)}
                    whileTap={reduceMotion ? undefined : { scale: 0.96, rotate: -1 }}
                    aria-pressed={isSelected}
                  >
                    <motion.span
                      animate={
                        isSelected && !reduceMotion
                          ? { scale: [1, 1.18, 1], rotate: [0, -5, 5, 0] }
                          : undefined
                      }
                      transition={{ duration: 0.42 }}
                    >
                      {isSelected ? (
                        isCorrect ? <Check /> : <X />
                      ) : (
                        String.fromCharCode(65 + index)
                      )}
                    </motion.span>
                    <strong>{option}</strong>
                    {isSelected && (
                      <motion.div
                        className="game-quiz__option-result"
                        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        <strong>{answerPoints.toLocaleString()} pts</strong>
                        <small>
                          {elapsedQuestionSeconds.toFixed(1)}s
                        </small>
                      </motion.div>
                    )}
                  </motion.button>
                );
              })}
            </div>

            {(selectedAnswer !== null || timedOut) && (
              <motion.div
                className={[
                  "solo-quiz__feedback",
                  timedOut
                    ? "solo-quiz__feedback--timeout"
                    : selectedAnswer === question.correct_option_index
                      ? "solo-quiz__feedback--correct"
                      : "solo-quiz__feedback--wrong",
                ].join(" ")}
                role="status"
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <strong>
                  {timedOut
                    ? "Time is up"
                    : selectedAnswer === question.correct_option_index
                      ? "Correct!"
                      : "Not quite"}
                </strong>
                <p>
                  {timedOut
                    ? `The answer was ${question.options[question.correct_option_index]}.`
                    : selectedAnswer === question.correct_option_index
                      ? `+${answerPoints.toLocaleString()} pts`
                      : `The answer was ${question.options[question.correct_option_index]}.`}
                </p>
                {!timedOut && answerResultMessage && (
                  <p className="solo-quiz__answer-message">
                    {answerResultMessage}
                  </p>
                )}
                {timedOut && answerResultMessage && (
                  <p className="solo-quiz__answer-message">
                    {answerResultMessage}
                  </p>
                )}
                <p className="solo-quiz__explanation">
                  {question.explanation ||
                    "An explanation is not available for this question yet."}
                </p>
                {question.skill_tags?.length ? (
                  <span className="solo-quiz__skill-tags">
                    {question.skill_tags.join(" · ")}
                  </span>
                ) : null}
                <button type="button" onClick={continueQuiz}>
                  {questionIndex === roundQuestions.length - 1
                    ? "See my result"
                    : "Continue"}
                  <ChevronRight aria-hidden="true" />
                </button>
              </motion.div>
            )}
          </motion.section>
        )}
      </div>
      {initialCountdown !== null && (
        <div className="solo-quiz__start-countdown" role="status" aria-live="assertive">
          <motion.div
            key={initialCountdown}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.7, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.35, ease: "easeOut" }}
          >
            <p>Get ready</p>
            <strong>{initialCountdown}</strong>
          </motion.div>
        </div>
      )}
    </main>
  );
}

export default function SoloPlayPage() {
  return (
    <Suspense fallback={<main className="solo-quiz" />}>
      <SoloPlayContent />
    </Suspense>
  );
}
