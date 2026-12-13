"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Clock3 } from "lucide-react";
import type { ArenaDetail } from "@/app/lib/host-api";
import { buildLobbyWebSocketUrl } from "@/app/lib/play-api";

type QuizQuestion = NonNullable<ArenaDetail["questions"]>[number];

function QuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pin = searchParams.get("access_code") || "";
  const playerName = searchParams.get("name") || "";
  const [arena, setArena] = useState<{
    questions: QuizQuestion[];
  } | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!pin) {
      router.replace("/play");
      return;
    }

    let mounted = true;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    const connect = () => {
      if (!mounted || document.hidden) return;
      const socket = new WebSocket(buildLobbyWebSocketUrl(pin));
      socketRef.current = socket;
      socket.onopen = () => {
        socket.send(JSON.stringify({
          type: "register_player",
          payload: { player_name: playerName },
        }));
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
            };
          };
          if (message.type === "game_state_sync" && message.payload?.current_question) {
            const index = message.payload.question_index || 0;
            const question = message.payload.current_question;
            setQuestionIndex(index);
            setArena({ questions: [question] });
            setSelectedAnswer(null);
            setTimeRemaining(
              Number(message.payload.time_remaining || question.time_limit_seconds),
            );
          }
          if (message.type === "question_display") {
            const question = message.payload?.question;
            if (question) {
              setQuestionIndex(message.payload?.question_index || 0);
              setArena((current) => current
                ? { ...current, questions: [question] }
                : current);
              setSelectedAnswer(null);
              setTimeRemaining(question.time_limit_seconds);
            }
          }
          if (message.type === "hide_question") {
            setArena((current) =>
              current ? { ...current, questions: [] } : current,
            );
            setSelectedAnswer(null);
            setTimeRemaining(0);
          }
          if (message.type === "arena_concluded") {
            router.replace(`/player/rewards`);
          }
        } catch {
          // Ignore malformed websocket events.
        }
      };
      socket.onclose = () => {
        if (mounted) reconnectTimer = setTimeout(connect, 2000);
      };
    };
    connect();
    const handleVisibility = () => {
      if (!document.hidden && socketRef.current?.readyState !== WebSocket.OPEN) connect();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      mounted = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socketRef.current?.close();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [pin, playerName, router]);

  useEffect(() => {
    if (timeRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setTimeRemaining((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timeRemaining]);

  const question = arena?.questions?.[questionIndex] || arena?.questions?.[0];

  const submitAnswer = (optionIndex: number) => {
    if (selectedAnswer !== null || !question) return;
    setSelectedAnswer(optionIndex);
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: "player_answer",
        payload: {
          question_id: question.id,
          answer_selected: optionIndex,
          is_correct: optionIndex === question.correct_option_index,
          time_taken: Math.max(
            0,
            question.time_limit_seconds - timeRemaining,
          ),
          question_time_limit: question.time_limit_seconds,
          max_points: question.point_value,
        },
      }));
    }
  };

  return (
    <main id="game-quiz" className="game-quiz">
      {!question ? (
        <div className="game-quiz__waiting">
          <Clock3 />
          <h1>Waiting for the first question</h1>
          <p>{playerName ? `${playerName}, stay ready.` : "Stay ready."}</p>
        </div>
      ) : (
        <article className="game-quiz__card">
          <header>
            <span>Question {(questionIndex + 1) || 1}</span>
            <strong>{timeRemaining}s · {question.point_value} pts</strong>
          </header>
          <h1>{question.prompt_text}</h1>
          <div className="game-quiz__options">
            {question.options.map((option, index) => (
              <button
                type="button"
                key={`${option}-${index}`}
                className={selectedAnswer === index ? "game-quiz__option game-quiz__option--selected" : "game-quiz__option"}
                onClick={() => submitAnswer(index)}
              >
                <span>{String.fromCharCode(65 + index)}</span>
                <strong>{option}</strong>
                {selectedAnswer === index && <Check />}
              </button>
            ))}
          </div>
        </article>
      )}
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
