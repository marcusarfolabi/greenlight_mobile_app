"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Clock3,
  Crown,
  Trophy,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import GuestArenaHeader from "@/app/components/common/GuestArenaHeader";
import { AccessibleTimerAnnouncement } from "@/app/components/common/AccessibleTimerAnnouncement";
import {
  ArenaFinalPodium,
  type ArenaFinalResultRow,
} from "@/app/components/common/ArenaFinalPodium";
import { DICEBEAR_GAMY_STYLES, getAvatarUrl } from "@/app/lib/game-avatar";
import { getRandomAnswerResultMessage } from "@/app/play/answer-result-messages";
import type { ArenaDetail } from "@/app/lib/host-api";
import {
  buildLobbyWebSocketUrl,
  getLobbyReconnectDelay,
  leaveLobby,
  leaveLobbyBeacon,
  saveGuestPlayerBankingDetails,
  startLobbyHeartbeat,
  type PlayerBankingDetails,
} from "@/app/lib/play-api";
import { clearArenaSessionStorage } from "@/app/lib/play";

type QuizQuestion = NonNullable<ArenaDetail["questions"]>[number];

type QuizScoreboardRow = ArenaFinalResultRow;

function QuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pin = searchParams.get("access_code") || "";
  const playerName = searchParams.get("name") || "";
  const joinUrl = `https://greenlightquiz.com/play?access_code=${encodeURIComponent(pin)}`;
  const [avatarStyle, setAvatarStyle] =
    useState<(typeof DICEBEAR_GAMY_STYLES)[number]>(DICEBEAR_GAMY_STYLES[0]);
  const [arena, setArena] = useState<{
    questions: QuizQuestion[];
  } | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [scoreboardVisible, setScoreboardVisible] = useState(false);
  const [scoreboard, setScoreboard] = useState<QuizScoreboardRow[]>([]);
  const [arenaConcluded, setArenaConcluded] = useState(false);
  const [payoutDetailsRequested, setPayoutDetailsRequested] = useState(false);
  const [payoutFormDismissed, setPayoutFormDismissed] = useState(false);
  const [payoutDetailsSaved, setPayoutDetailsSaved] = useState(false);
  const [payoutSubmitting, setPayoutSubmitting] = useState(false);
  const [payoutError, setPayoutError] = useState("");
  const [guestPayoutTokenAvailable, setGuestPayoutTokenAvailable] =
    useState(false);
  const [payoutForm, setPayoutForm] = useState<PlayerBankingDetails>({
    account_holder_name: "",
    email: "",
    phone_number: "",
    routing_number: "",
    account_number: "",
    bank_code: "",
    payout_method: "bank_transfer",
  });
  const [countdown, setCountdown] = useState<number | null>(null);
  const [answerFeedback, setAnswerFeedback] = useState<{
    index: number;
    isCorrect: boolean;
    timeTaken: number;
    pointsEarned: number | null;
    resultMessage: string;
  } | null>(null);
  const [answerRevealVisible, setAnswerRevealVisible] = useState(false);
  const [visibleQuestionText, setVisibleQuestionText] = useState("");
  const [questionTypingComplete, setQuestionTypingComplete] = useState(false);
  const [pendingQuestionTime, setPendingQuestionTime] = useState(0);
  const [socketReady, setSocketReady] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [leavingArena, setLeavingArena] = useState(false);
  const [leaveError, setLeaveError] = useState("");
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const socketRef = useRef<WebSocket | null>(null);
  const stopHeartbeatRef = useRef<(() => void) | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const answerSoundRef = useRef<HTMLAudioElement | null>(null);
  const correctAnswerSoundRef = useRef<HTMLAudioElement | null>(null);
  const wrongAnswerSoundRef = useRef<HTMLAudioElement | null>(null);
  const scoreboardSoundRef = useRef<HTMLAudioElement | null>(null);
  const podiumSoundRef = useRef<HTMLAudioElement | null>(null);
  const countdownSoundRef = useRef<HTMLAudioElement | null>(null);
  const revealSoundRef = useRef<HTMLAudioElement | null>(null);
  const waitingMusicRef = useRef<HTMLAudioElement | null>(null);
  const typingAudioContextRef = useRef<AudioContext | null>(null);
  const lastTypingClickAtRef = useRef(0);
  const previousScoreboardVisibleRef = useRef(false);
  const countdownSoundPlayedRef = useRef(false);
  const answerResultSoundPlayedRef = useRef(false);
  const revealSoundPlayedRef = useRef(false);
  const podiumSoundPlayedRef = useRef(false);
  const confettiTimeoutRef = useRef<number | null>(null);
  const soundMutedRef = useRef(soundMuted);
  const volumeRef = useRef(volume);
  const reduceMotion = useReducedMotion();

  const getStoredPlayerId = useCallback((): number | string | null => {
    try {
      const activeSession = localStorage.getItem("active_arena_session");
      return activeSession
        ? (JSON.parse(activeSession) as {
            player_id?: number | string;
          }).player_id ?? null
        : null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    soundMutedRef.current = soundMuted;
  }, [soundMuted]);

  useEffect(() => {
    const savedStyle = localStorage.getItem(`player_avatar_style_${playerName}`);
    const matchingStyle = DICEBEAR_GAMY_STYLES.find(
      (style) => style === savedStyle,
    );
    if (matchingStyle) {
      queueMicrotask(() => setAvatarStyle(matchingStyle));
    }
  }, [playerName]);

  useEffect(() => {
    volumeRef.current = volume;
    if (answerSoundRef.current) answerSoundRef.current.volume = 0.42 * volume / 100;
    if (correctAnswerSoundRef.current) correctAnswerSoundRef.current.volume = 0.65 * volume / 100;
    if (wrongAnswerSoundRef.current) wrongAnswerSoundRef.current.volume = 0.65 * volume / 100;
    if (scoreboardSoundRef.current) scoreboardSoundRef.current.volume = 0.58 * volume / 100;
    if (podiumSoundRef.current) podiumSoundRef.current.volume = 0.65 * volume / 100;
    if (countdownSoundRef.current) countdownSoundRef.current.volume = 0.6 * volume / 100;
    if (revealSoundRef.current) revealSoundRef.current.volume = 0.2 * volume / 100;
    if (waitingMusicRef.current) waitingMusicRef.current.volume = 0.08 * volume / 100;
  }, [volume]);

  useEffect(
    () => () => {
      void typingAudioContextRef.current?.close();
      typingAudioContextRef.current = null;
      if (confettiTimeoutRef.current) {
        window.clearTimeout(confettiTimeoutRef.current);
        confettiTimeoutRef.current = null;
      }
      answerSoundRef.current?.pause();
      correctAnswerSoundRef.current?.pause();
      wrongAnswerSoundRef.current?.pause();
      scoreboardSoundRef.current?.pause();
      podiumSoundRef.current?.pause();
      countdownSoundRef.current?.pause();
      revealSoundRef.current?.pause();
      waitingMusicRef.current?.pause();
    },
    [],
  );

  const playSound = useCallback(
    (kind: "answer" | "scoreboard") => {
      if (soundMuted) return;
      const ref = kind === "answer" ? answerSoundRef : scoreboardSoundRef;
      if (!ref.current) {
        ref.current = new Audio(
          kind === "answer" ? "/audios/join.mp3" : "/audios/show-game.wav",
        );
      }
      ref.current.currentTime = 0;
      ref.current.volume = (kind === "answer" ? 0.42 : 0.58) * volume / 100;
      void ref.current.play().catch(() => undefined);
    },
    [soundMuted, volume],
  );

  const playAnswerResultSound = useCallback((isCorrect: boolean) => {
    if (soundMutedRef.current || answerResultSoundPlayedRef.current) return;
    answerResultSoundPlayedRef.current = true;
    const soundRef = isCorrect ? correctAnswerSoundRef : wrongAnswerSoundRef;
    if (!soundRef.current) {
      soundRef.current = new Audio(
        isCorrect
          ? "/audios/correct_answer_clapping.mp3"
          : "/audios/wrong_answer.mp3",
      );
    }
    soundRef.current.currentTime = 0;
    soundRef.current.volume = 0.65 * volumeRef.current / 100;
    void soundRef.current.play().catch(() => undefined);
  }, []);

  const stopQuizFeedbackSounds = useCallback(() => {
    correctAnswerSoundRef.current?.pause();
    if (correctAnswerSoundRef.current) {
      correctAnswerSoundRef.current.currentTime = 0;
    }
    wrongAnswerSoundRef.current?.pause();
    if (wrongAnswerSoundRef.current) {
      wrongAnswerSoundRef.current.currentTime = 0;
    }
    podiumSoundRef.current?.pause();
    if (podiumSoundRef.current) podiumSoundRef.current.currentTime = 0;
    countdownSoundRef.current?.pause();
    if (countdownSoundRef.current) {
      countdownSoundRef.current.currentTime = 0;
    }
    answerResultSoundPlayedRef.current = false;
  }, []);

  const playPodiumSound = useCallback(() => {
    if (soundMutedRef.current || podiumSoundPlayedRef.current) return;
    podiumSoundPlayedRef.current = true;
    if (!podiumSoundRef.current) {
      podiumSoundRef.current = new Audio("/audios/podium_clapping.mp3");
    }
    podiumSoundRef.current.currentTime = 0;
    podiumSoundRef.current.volume = 0.65 * volumeRef.current / 100;
    void podiumSoundRef.current.play().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!pin || arenaConcluded) {
      if (!pin) router.replace("/play");
      return;
    }

    reconnectAttemptsRef.current = 0;
    let mounted = true;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    const connect = () => {
      if (!mounted || document.hidden) return;
      if (
        socketRef.current?.readyState === WebSocket.OPEN ||
        socketRef.current?.readyState === WebSocket.CONNECTING
      ) {
        return;
      }
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      const socket = new WebSocket(buildLobbyWebSocketUrl(pin));
      socketRef.current = socket;
      let stopHeartbeat: (() => void) | null = null;
      socket.onopen = () => {
        reconnectAttemptsRef.current = 0;
        if (socketRef.current === socket) setSocketReady(true);
        stopHeartbeat = startLobbyHeartbeat(socket);
        if (socketRef.current === socket) {
          stopHeartbeatRef.current = stopHeartbeat;
        }
        socket.send(
          JSON.stringify({
            type: "register_player",
            payload: {
              player_name: playerName,
              player_id: getStoredPlayerId(),
            },
          }),
        );
      };
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as {
            type?: string;
            payload?: {
              question_index?: number;
              current_question?: QuizQuestion;
              question?: QuizQuestion;
              time_remaining?: number;
              countdown?: number;
              scoreboard?: QuizScoreboardRow[];
              payout_details_requested?: boolean;
              player_id?: number;
              player_name?: string;
              is_correct?: boolean;
              time_taken?: number;
              points_earned?: number;
              answer_selected?: number;
            };
          };
          const storedPlayerId = getStoredPlayerId();
          const matchesRemovedPlayer =
            storedPlayerId !== null
              ? Number(message.payload?.player_id) === Number(storedPlayerId)
              : message.payload?.player_name?.toLowerCase() ===
                playerName.toLowerCase();
          if (message.type === "player_removed" && matchesRemovedPlayer) {
            clearArenaSessionStorage();
            socketRef.current?.close();
            router.replace("/play");
            return;
          }
          if (
            message.type === "game_state_sync" &&
            message.payload?.current_question
          ) {
            stopQuizFeedbackSounds();
            const index = message.payload.question_index || 0;
            const question = message.payload.current_question;
            setQuestionIndex(index);
            setArena({ questions: [question] });
            setSelectedAnswer(null);
            setAnswerFeedback(null);
            setAnswerRevealVisible(false);
            revealSoundPlayedRef.current = false;
            setScoreboardVisible(false);
            countdownSoundPlayedRef.current = false;
            setPendingQuestionTime(
              Number(message.payload.time_remaining) > 0
                ? Number(message.payload.time_remaining)
                : question.time_limit_seconds,
            );
            setTimeRemaining(0);
            setQuestionTypingComplete(false);
            setCountdown(null);
          }
          if (
            message.type === "game_state_sync" &&
            Number.isFinite(message.payload?.countdown)
          ) {
            setArena(null);
            setScoreboardVisible(false);
            setCountdown(Number(message.payload?.countdown));
          }
          if (
            message.type === "game_state_sync" &&
            !message.payload?.current_question &&
            message.payload?.scoreboard
          ) {
            setArena(null);
            setCountdown(null);
            setAnswerRevealVisible(true);
            setScoreboardVisible(true);
            setScoreboard(
              message.payload.scoreboard
                .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
                .slice(0, 10),
            );
          }
          if (message.type === "question_display") {
            const question = message.payload?.question;
            if (question) {
              stopQuizFeedbackSounds();
              setQuestionIndex(message.payload?.question_index || 0);
              setArena({ questions: [question] });
              setSelectedAnswer(null);
              setAnswerFeedback(null);
              setAnswerRevealVisible(false);
              setScoreboardVisible(false);
              countdownSoundPlayedRef.current = false;
              revealSoundPlayedRef.current = false;
              setPendingQuestionTime(question.time_limit_seconds);
              setTimeRemaining(0);
              setQuestionTypingComplete(false);
              setCountdown(null);
            }
          }
          if (message.type === "hide_question") {
            stopQuizFeedbackSounds();
            setArena(null);
            setCountdown(null);
            setSelectedAnswer(null);
            setAnswerFeedback(null);
            setAnswerRevealVisible(false);
            setScoreboardVisible(false);
            setTimeRemaining(0);
          }
          if (
            message.type === "player_score_update" &&
            message.payload?.player_name?.toLowerCase() === playerName.toLowerCase()
          ) {
            const answerIndex = Number(message.payload.answer_selected);
            if (Number.isInteger(answerIndex)) {
              const isCorrect = Boolean(message.payload.is_correct);
              setAnswerFeedback({
                index: answerIndex,
                isCorrect,
                timeTaken: Number(message.payload.time_taken || 0),
                pointsEarned: Number(message.payload.points_earned || 0),
                resultMessage: getRandomAnswerResultMessage(isCorrect),
              });
              playAnswerResultSound(isCorrect);
            }
          }
          if (message.type === "countdown") {
            const remaining = Number(message.payload?.countdown);
            if (Number.isFinite(remaining)) {
              setArena(null);
              setScoreboardVisible(false);
              setCountdown(remaining);
              if (remaining === 0) setCountdown(null);
            }
          }
          if (message.type === "game_start") {
            setCountdown(null);
          }
          if (
            message.type === "scoreboard_update" ||
            message.type === "all_players_answered"
          ) {
            setAnswerRevealVisible(true);
            setScoreboardVisible(true);
            setTimeRemaining(0);
            if (!soundMutedRef.current && !revealSoundPlayedRef.current) {
              revealSoundPlayedRef.current = true;
              if (!revealSoundRef.current) {
                revealSoundRef.current = new Audio("/audios/lobby5.mp3");
              }
              revealSoundRef.current.volume = 0.2 * volumeRef.current / 100;
              revealSoundRef.current.currentTime = 0;
              void revealSoundRef.current.play().catch(() => undefined);
            }
            setScoreboard(
              (message.payload?.scoreboard || [])
                .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
                .slice(0, 10),
            );
          }
          if (message.type === "arena_concluded") {
            stopQuizFeedbackSounds();
            mounted = false;
            stopHeartbeat?.();
            stopHeartbeat = null;
            stopHeartbeatRef.current = null;
            if (reconnectTimer) {
              clearTimeout(reconnectTimer);
              reconnectTimer = null;
            }
            const finalRows = [...(message.payload?.scoreboard || [])].sort(
              (a, b) => (a.rank ?? 999) - (b.rank ?? 999),
            );
            try {
              const activeSession = localStorage.getItem("active_arena_session");
              const parsed = activeSession
                ? (JSON.parse(activeSession) as {
                    guest_player_token?: string;
                  })
                : null;
              setGuestPayoutTokenAvailable(
                Boolean(parsed?.guest_player_token),
              );
            } catch {
              setGuestPayoutTokenAvailable(false);
            }
            setScoreboard(finalRows);
            playPodiumSound();
            setArenaConcluded(true);
            setPayoutDetailsRequested(
              Boolean(message.payload?.payout_details_requested),
            );
            setPayoutFormDismissed(false);
            setArena(null);
            setCountdown(null);
            setAnswerRevealVisible(true);
            setScoreboardVisible(true);
            setTimeRemaining(0);
            setSocketReady(false);
            socket.close(1000, "Arena concluded");
          }
        } catch {
          // Ignore malformed websocket events.
        }
      };
      socket.onclose = () => {
        stopHeartbeat?.();
        stopHeartbeat = null;
        if (socketRef.current === socket) {
          setSocketReady(false);
          stopHeartbeatRef.current = null;
        }
        if (mounted && !reconnectTimer) {
          const delay = getLobbyReconnectDelay(reconnectAttemptsRef.current);
          reconnectAttemptsRef.current += 1;
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connect();
          }, delay);
        }
      };
    };
    connect();
    const handleVisibility = () => {
      if (!document.hidden) connect();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      mounted = false;
      stopHeartbeatRef.current?.();
      stopHeartbeatRef.current = null;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socketRef.current?.close();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [
    arenaConcluded,
    getStoredPlayerId,
    pin,
    playerName,
    playAnswerResultSound,
    playPodiumSound,
    router,
    reconnectAttempt,
    stopQuizFeedbackSounds,
  ]);

  useEffect(() => {
    if (timeRemaining <= 0) return;
    if (
      timeRemaining === 5 &&
      !countdownSoundPlayedRef.current &&
      !soundMuted
    ) {
      countdownSoundPlayedRef.current = true;
      if (!countdownSoundRef.current) {
        countdownSoundRef.current = new Audio("/audios/countdown.wav");
      }
      countdownSoundRef.current.volume = 0.6 * volumeRef.current / 100;
      countdownSoundRef.current.currentTime = 0;
      void countdownSoundRef.current.play().catch(() => undefined);
    }
    const timer = window.setInterval(() => {
      setTimeRemaining((current) => {
        const next = Math.max(0, current - 1);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [soundMuted, timeRemaining]);

  useEffect(() => {
    if (scoreboardVisible && !previousScoreboardVisibleRef.current) {
      if (arenaConcluded) {
        playPodiumSound();
      } else {
        playSound("scoreboard");
      }
      if (!reduceMotion) {
        const colors = ["#22c55e", "#38bdf8", "#facc15", "#f97316", "#ec4899"];
        void confetti({
          particleCount: 90,
          spread: 70,
          origin: { x: 0.5, y: 0.18 },
          colors,
          scalar: 0.9,
        });
        confettiTimeoutRef.current = window.setTimeout(() => {
          void confetti({
            particleCount: 45,
            angle: 60,
            spread: 55,
            origin: { x: 0, y: 0.7 },
            colors,
          });
          void confetti({
            particleCount: 45,
            angle: 120,
            spread: 55,
            origin: { x: 1, y: 0.7 },
            colors,
          });
        }, 180);
      }
    }
    previousScoreboardVisibleRef.current = scoreboardVisible;
  }, [arenaConcluded, playPodiumSound, playSound, reduceMotion, scoreboardVisible]);

  const question = arena?.questions?.[questionIndex] || arena?.questions?.[0];
  const highestScore = Math.max(
    0,
    ...scoreboard.map((row) => row.total_score),
  );

  useEffect(() => {
    if (!question) {
      queueMicrotask(() => setVisibleQuestionText(""));
      queueMicrotask(() => setQuestionTypingComplete(false));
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
      if (!soundMutedRef.current && now - lastTypingClickAtRef.current >= 85) {
        lastTypingClickAtRef.current = now;
        const audioContext =
          typingAudioContextRef.current ??
          (typingAudioContextRef.current = new AudioContext());
        if (audioContext.state === "suspended") {
          void audioContext.resume().catch(() => undefined);
        }
        const oscillator = audioContext.createOscillator();
        const volume = audioContext.createGain();
        const startAt = audioContext.currentTime;
        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(
          1250 + (characterIndex % 3) * 90,
          startAt,
        );
        oscillator.frequency.exponentialRampToValueAtTime(720, startAt + 0.025);
        volume.gain.setValueAtTime(0.018 * volumeRef.current / 100, startAt);
        volume.gain.exponentialRampToValueAtTime(0.001, startAt + 0.03);
        oscillator.connect(volume);
        volume.connect(audioContext.destination);
        oscillator.start(startAt);
        oscillator.stop(startAt + 0.03);
      }
      if (characterIndex >= question.prompt_text.length) {
        window.clearInterval(typingTimer);
        setQuestionTypingComplete(true);
      }
    }, 18);

    return () => window.clearInterval(typingTimer);
  }, [question, reduceMotion]);

  useEffect(() => {
    if (
      !question ||
      scoreboardVisible ||
      !questionTypingComplete ||
      pendingQuestionTime <= 0
    ) return;

    const timer = window.setTimeout(() => {
      setTimeRemaining(pendingQuestionTime);
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [pendingQuestionTime, question, questionTypingComplete, scoreboardVisible]);

  useEffect(() => {
    const isWaiting = !question && !scoreboardVisible;

    if (!isWaiting || soundMuted) {
      waitingMusicRef.current?.pause();
      return;
    }

    if (!waitingMusicRef.current) {
      waitingMusicRef.current = new Audio("/audios/lobby7.mp3");
      waitingMusicRef.current.loop = true;
    }
    waitingMusicRef.current.volume = 0.08 * volumeRef.current / 100;
    void waitingMusicRef.current.play().catch(() => undefined);

    const resumeWaitingMusic = () => {
      if (waitingMusicRef.current && !waitingMusicRef.current.paused) return;
      void waitingMusicRef.current?.play().catch(() => undefined);
    };
    document.addEventListener("pointerdown", resumeWaitingMusic);
    document.addEventListener("keydown", resumeWaitingMusic);

    return () => {
      waitingMusicRef.current?.pause();
      document.removeEventListener("pointerdown", resumeWaitingMusic);
      document.removeEventListener("keydown", resumeWaitingMusic);
    };
  }, [countdown, question, scoreboardVisible, soundMuted]);

  const submitAnswer = (optionIndex: number) => {
    if (selectedAnswer !== null || !question) return;
    setSelectedAnswer(optionIndex);
    setAnswerFeedback({
      index: optionIndex,
      isCorrect: optionIndex === question.correct_option_index,
      timeTaken: Math.max(
        0,
        question.time_limit_seconds - timeRemaining,
      ),
      pointsEarned: null,
      resultMessage: getRandomAnswerResultMessage(
        optionIndex === question.correct_option_index,
      ),
    });
    playSound("answer");
    const timeTaken = Math.max(0, question.time_limit_seconds - timeRemaining);
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: "player_answer",
          payload: {
            question_id: question.id,
            answer_selected: optionIndex,
            is_correct: optionIndex === question.correct_option_index,
            time_taken: timeTaken,
            question_time_limit: question.time_limit_seconds,
            max_points: question.point_value,
          },
        }),
      );
    }
  };

  const leaveAndRejoin = async () => {
    setLeavingArena(true);
    setLeaveError("");
    try {
      const activeSession = localStorage.getItem("active_arena_session");
      if (activeSession) {
        const parsed = JSON.parse(activeSession) as {
          player_id?: number | string;
        };
        if (parsed.player_id) {
          await leaveLobby(pin, parsed.player_id);
        }
      }
      socketRef.current?.close();
      clearArenaSessionStorage();
      router.replace(`/play?access_code=${encodeURIComponent(pin)}`);
    } catch (error) {
      console.error("Could not leave the arena", error);
      setLeaveError("Could not leave the arena right now. Check your connection and try again.");
    } finally {
      setLeavingArena(false);
    }
  };

  const hasPayoutEligibility = scoreboard.some(
    (row) =>
      row.username?.toLowerCase() === playerName.toLowerCase() &&
      row.payout_eligible,
  );

  const handleSavePayoutDetails = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setPayoutError("");
    let playerId: number | string | undefined;
    let guestPlayerToken: string | undefined;
    try {
      const activeSession = localStorage.getItem("active_arena_session");
      if (activeSession) {
        const parsed = JSON.parse(activeSession) as {
          player_id?: number | string;
          guest_player_token?: string;
        };
        playerId = parsed.player_id;
        guestPlayerToken = parsed.guest_player_token;
      }
    } catch (error) {
      console.error("Could not read the guest player session", error);
    }

    if (!playerId || !guestPlayerToken) {
      setPayoutError(
        "This guest session cannot be securely verified. Please contact the host.",
      );
      return;
    }

    const details = {
      ...payoutForm,
      account_holder_name: payoutForm.account_holder_name.trim(),
      email: payoutForm.email.trim(),
      phone_number: payoutForm.phone_number.trim(),
      routing_number: payoutForm.routing_number.trim(),
      account_number: payoutForm.account_number.trim(),
      bank_code: payoutForm.bank_code.trim(),
    };
    if (
      !details.account_holder_name ||
      !details.email ||
      !details.phone_number ||
      !details.routing_number ||
      !details.account_number ||
      !details.bank_code
    ) {
      setPayoutError("Complete all banking fields before submitting.");
      return;
    }

    setPayoutSubmitting(true);
    try {
      await saveGuestPlayerBankingDetails(
        playerId,
        guestPlayerToken,
        details,
      );
      setPayoutDetailsSaved(true);
    } catch (error) {
      console.error("Failed to save guest payout details", error);
      setPayoutError(
        "We could not save your details. Check your connection and try again.",
      );
    } finally {
      setPayoutSubmitting(false);
    }
  };

  const shareJoinUrl = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Join my Greenlight Quiz arena",
          text: `Join with access code ${pin}`,
          url: joinUrl,
        });
      } else {
        await navigator.clipboard.writeText(joinUrl);
      }
    } catch {
      // Sharing may be cancelled by the user.
    }
  };

  const exitArena = async () => {
    try {
      const activeSession = localStorage.getItem("active_arena_session");
      if (activeSession) {
        const parsed = JSON.parse(activeSession) as {
          player_id?: number | string;
        };
        if (parsed.player_id) {
          await leaveLobby(pin, parsed.player_id);
        }
      }
    } catch (error) {
      console.error("Failed to leave arena", error);
      try {
        const activeSession = localStorage.getItem("active_arena_session");
        if (activeSession) {
          const parsed = JSON.parse(activeSession) as {
            player_id?: number | string;
          };
          if (parsed.player_id) leaveLobbyBeacon(pin, parsed.player_id);
        }
      } catch (beaconError) {
        console.error("Could not send arena leave beacon", beaconError);
      }
    } finally {
      waitingMusicRef.current?.pause();
      socketRef.current?.close();
      clearArenaSessionStorage();
      router.replace("/");
    }
  };

  return (
    <main id="game-quiz" className="game-quiz">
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

      <div className="game-quiz__shell">
        <GuestArenaHeader
          className="game-quiz__header"
          accessCode={pin}
          joinUrl={joinUrl}
          status={
            arenaConcluded
              ? "Arena ended"
              : socketReady
                ? "Connected"
                : "Reconnecting"
          }
          connected={socketReady || arenaConcluded}
          soundEnabled={!soundMuted}
          soundLabel="quiz sounds"
          onToggleSound={() => setSoundMuted((current) => !current)}
          onShare={shareJoinUrl}
          onLogout={exitArena}
          volume={volume}
          volumeLabel="Quiz sound volume"
          onVolumeChange={setVolume}
        />

        {!socketReady && !arenaConcluded && (
          <section className="game-quiz__reconnect" role="status">
            <div>
              <strong>Can’t connect to the host</strong>
              <p>Check your connection, or leave and rejoin with the arena code.</p>
            </div>
            <button
              type="button"
              onClick={() => setReconnectAttempt((attempt) => attempt + 1)}
            >
              Retry connection
            </button>
            <button
              type="button"
              onClick={leaveAndRejoin}
              disabled={leavingArena}
            >
              {leavingArena ? "Leaving..." : "Leave & rejoin"}
            </button>
            {leaveError && <p className="game-quiz__reconnect-error" role="alert">{leaveError}</p>}
          </section>
        )}

        {scoreboardVisible ? (
          <motion.section
            className="game-quiz__scoreboard"
            aria-label={arenaConcluded ? "Final arena results" : "Live leaderboard"}
            initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
          >
            {arenaConcluded ? (
              <ArenaFinalPodium rows={scoreboard} />
            ) : (
              <>
                <div className="game-quiz__scoreboard-heading">
                  <Trophy />
                  <div>
                    <span>Round complete</span>
                    <h1>Leaderboard</h1>
                  </div>
                </div>
                {scoreboard.length ? (
                  <div className="game-quiz__scoreboard-list">
                {scoreboard.map((row, index) => {
                  const isYou =
                    row.username?.toLowerCase() === playerName.toLowerCase();
                  const playerAvatarStyle =
                    DICEBEAR_GAMY_STYLES.find(
                      (style) => style === row.avatar,
                    ) ?? (isYou ? avatarStyle : null);
                  const scoreProgress =
                    highestScore > 0
                      ? Math.min((Math.max(0, row.total_score) / highestScore) * 100, 100)
                      : 0;
                  return (
                    <motion.article
                      key={`${row.player_id}-${row.username}`}
                      className={`game-quiz__scoreboard-row${isYou ? " game-quiz__scoreboard-row--you" : ""}`}
                      initial={reduceMotion ? false : { opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: reduceMotion ? 0 : index * 0.06 }}
                    >
                      <strong className="game-quiz__rank">
                        {row.rank ?? index + 1}
                      </strong>
                      {playerAvatarStyle ? (
                        <div className="game-quiz__avatar">
                          <Image
                            src={getAvatarUrl(
                              row.username || playerName || "Player",
                              playerAvatarStyle,
                            )}
                            alt={`${row.username || "Player"} avatar`}
                            width={44}
                            height={44}
                            unoptimized
                          />
                        </div>
                      ) : (
                        <span className="game-quiz__avatar">
                          {row.username?.trim().slice(0, 1).toUpperCase() || "P"}
                        </span>
                      )}
                      <div className="game-quiz__scoreboard-player">
                        <strong>{row.username || "Player"}</strong>
                        {isYou && (
                          <small>
                            <Crown /> You
                          </small>
                        )}
                        <div
                          className="game-quiz__score-progress"
                          role="progressbar"
                          aria-label={`${row.username || "Player"} score relative to the leader`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(scoreProgress)}
                        >
                          <motion.span
                            initial={reduceMotion ? false : { width: 0 }}
                            animate={{ width: `${scoreProgress}%` }}
                            transition={{
                              duration: reduceMotion ? 0 : 0.75,
                              delay: reduceMotion ? 0 : index * 0.06,
                              ease: "easeOut",
                            }}
                          />
                        </div>
                      </div>
                      <div className="game-quiz__scoreboard-points">
                        <b>{row.total_score.toLocaleString()}</b>
                        <span>pts</span>
                      </div>
                    </motion.article>
                  );
                })}
                  </div>
                ) : (
                  <div className="game-quiz__scoreboard-empty">
                    <Clock3 />
                    <strong>Calculating scores</strong>
                    <p>The next ranking will appear here shortly.</p>
                  </div>
                )}
              </>
            )}
            {arenaConcluded &&
              payoutDetailsRequested &&
              hasPayoutEligibility &&
              (payoutDetailsSaved ? (
                <section className="arena-payout-request" role="status">
                  <h2>Bank details saved</h2>
                  <p>
                    Your host will decide any payout amount. No amount is
                    calculated by the app.
                  </p>
                </section>
              ) : payoutFormDismissed ? null : guestPayoutTokenAvailable ? (
                <section className="arena-payout-request">
                  <h2>Submit payout details</h2>
                  <p>
                    Your placement qualifies for payout details. Your host
                    decides the payout amount; the platform does not calculate
                    one.
                  </p>
                  <form
                    className="arena-payout-form"
                    onSubmit={handleSavePayoutDetails}
                  >
                    <label>
                      Account holder name
                      <input
                        autoComplete="name"
                        required
                        value={payoutForm.account_holder_name}
                        onChange={(event) =>
                          setPayoutForm((current) => ({
                            ...current,
                            account_holder_name: event.target.value,
                          }))
                        }
                      />
                    </label>
                    <label>
                      Email
                      <input
                        type="email"
                        autoComplete="email"
                        required
                        value={payoutForm.email}
                        onChange={(event) =>
                          setPayoutForm((current) => ({
                            ...current,
                            email: event.target.value,
                          }))
                        }
                      />
                    </label>
                    <label>
                      Phone number
                      <input
                        type="tel"
                        autoComplete="tel"
                        required
                        value={payoutForm.phone_number}
                        onChange={(event) =>
                          setPayoutForm((current) => ({
                            ...current,
                            phone_number: event.target.value,
                          }))
                        }
                      />
                    </label>
                    <label>
                      Bank name or code
                      <input
                        required
                        value={payoutForm.bank_code}
                        onChange={(event) =>
                          setPayoutForm((current) => ({
                            ...current,
                            bank_code: event.target.value,
                          }))
                        }
                      />
                    </label>
                    <label>
                      Routing number
                      <input
                        autoComplete="off"
                        required
                        value={payoutForm.routing_number}
                        onChange={(event) =>
                          setPayoutForm((current) => ({
                            ...current,
                            routing_number: event.target.value,
                          }))
                        }
                      />
                    </label>
                    <label>
                      Account number
                      <input
                        autoComplete="off"
                        required
                        value={payoutForm.account_number}
                        onChange={(event) =>
                          setPayoutForm((current) => ({
                            ...current,
                            account_number: event.target.value,
                          }))
                        }
                      />
                    </label>
                    {payoutError && (
                      <p className="arena-payout-request__error" role="alert">
                        {payoutError}
                      </p>
                    )}
                    <div className="arena-payout-form__actions">
                      <button
                        type="button"
                        disabled={payoutSubmitting}
                        onClick={() => setPayoutFormDismissed(true)}
                      >
                        Skip
                      </button>
                      <button type="submit" disabled={payoutSubmitting}>
                        {payoutSubmitting ? "Saving..." : "Save details"}
                      </button>
                    </div>
                  </form>
                </section>
              ) : (
                <section className="arena-payout-request" role="status">
                  <h2>Contact the host</h2>
                  <p>
                    This browser no longer has the secure guest session needed
                    to submit banking details.
                  </p>
                </section>
              ))}
          </motion.section>
        ) : !question ? (
          <div className="game-quiz__waiting">
            <motion.div
              className="game-quiz__waiting-avatar"
              initial={false}
              animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
              transition={
                reduceMotion
                  ? undefined
                  : { duration: 1.8, repeat: Infinity, ease: "easeInOut" }
              }
            >
              <Image
                src={getAvatarUrl(playerName, avatarStyle)}
                alt={`${playerName || "Arena Player"} avatar`}
                width={112}
                height={112}
                unoptimized
                loading="eager"
              />
            </motion.div>
            {countdown !== null ? (
              <>
                <h1>
                  {countdown > 0 ? `Starting in ${countdown}` : "Starting now"}
                </h1>
                <p>{playerName ? `${playerName}, get ready.` : "Get ready."}</p>
              </>
            ) : (
              <>
                <h1>Waiting for the next question</h1>
                <p>
                  {playerName ? `${playerName}, stay ready.` : "Stay ready."}
                </p>
              </>
            )}
          </div>
        ) : (
          <section className="game-quiz__question" aria-label="Live question">
            <div className="game-quiz__topline">
              <span>Question {questionIndex + 1 || 1}</span>
              <strong>{question.point_value} pts</strong>
            </div>

            <div
              className={`game-quiz__timer${timeRemaining <= 5 ? " game-quiz__timer--urgent" : ""}`}
              aria-label={`${timeRemaining} seconds remaining`}
            >
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  className="game-quiz__timer-track"
                  cx="60"
                  cy="60"
                  r="52"
                />
                <circle
                  className="game-quiz__timer-progress"
                  cx="60"
                  cy="60"
                  r="52"
                  style={{
                    strokeDashoffset:
                      326.73 *
                      (1 - timeRemaining / question.time_limit_seconds),
                  }}
                />
              </svg>
              <strong>{timeRemaining}</strong>
              <span>sec</span>
            </div>
            <AccessibleTimerAnnouncement
              key={questionIndex}
              remainingSeconds={timeRemaining}
              timeLimitSeconds={question.time_limit_seconds}
              announceTimeUp={!answerRevealVisible && !scoreboardVisible}
            />

            <h1 className="game-quiz__typed-question">
              {visibleQuestionText}
              {!reduceMotion &&
                visibleQuestionText.length < question.prompt_text.length && (
                  <span className="game-quiz__typing-cursor" aria-hidden="true" />
                )}
            </h1>

            <div className="game-quiz__options">
              {question.options.map((option, index) => {
                const isSelected = selectedAnswer === index;
                const isCorrect =
                  answerRevealVisible &&
                  answerFeedback?.index === index &&
                  answerFeedback.isCorrect;
                return (
                  <motion.button
                    type="button"
                    key={`${option}-${index}`}
                    className={[
                      "game-quiz__option",
                      `game-quiz__option--${index % 4}`,
                      isSelected ? "game-quiz__option--selected" : "",
                      isCorrect ? "game-quiz__option--correct" : "",
                      answerRevealVisible &&
                      answerFeedback &&
                      isSelected &&
                      !isCorrect
                        ? "game-quiz__option--wrong"
                        : "",
                    ].join(" ")}
                    onClick={() => submitAnswer(index)}
                    whileTap={
                      reduceMotion ? undefined : { scale: 0.96, rotate: -1 }
                    }
                    disabled={timeRemaining <= 0 || selectedAnswer !== null}
                    aria-pressed={isSelected}
                  >
                    <motion.span
                      animate={
                        isSelected && reduceMotion
                          ? undefined
                          : isSelected
                            ? { scale: [1, 1.18, 1], rotate: [0, -5, 5, 0] }
                            : undefined
                      }
                      transition={{ duration: 0.42 }}
                    >
                      {isSelected ? <Check /> : String.fromCharCode(65 + index)}
                    </motion.span>
                    <strong>{option}</strong>
                    {isSelected && answerFeedback && (
                      <motion.div
                        className="game-quiz__option-result"
                        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        <strong>
                          {!answerRevealVisible
                            ? "Locked"
                            : answerFeedback.pointsEarned === null
                              ? "0 pts"
                              : `+${answerFeedback.pointsEarned}`}
                        </strong>
                        <small>
                          {answerFeedback.timeTaken.toFixed(1)}s
                        </small>
                        {answerRevealVisible && (
                          <small className="game-quiz__answer-message">
                            {answerFeedback.resultMessage}
                          </small>
                        )}
                      </motion.div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={<main className="game-quiz" />}>
      <QuizContent />
    </Suspense>
  );
}
