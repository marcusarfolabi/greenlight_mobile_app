"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronRight, Clock3, Trophy, X } from "lucide-react";
import {
  getPublicSoloArena,
  type SoloArena,
} from "@/app/lib/play-api";

function SoloPlayContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const accessCode = searchParams.get("access_code") || "";
  const playerName = searchParams.get("name")?.trim() || "Solo player";
  const [arena, setArena] = useState<SoloArena | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [score, setScore] = useState(0);
  const [answerPoints, setAnswerPoints] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const questionStartedAtRef = useRef(0);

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
        setTimeRemaining(result.questions[0].time_limit_seconds);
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

  const question = arena?.questions[questionIndex];

  useEffect(() => {
    if (!question || selectedAnswer !== null || timedOut || finished) return;

    questionStartedAtRef.current = Date.now();
    const timer = window.setInterval(() => {
      const elapsedSeconds =
        (Date.now() - questionStartedAtRef.current) / 1000;
      const remaining = Math.max(
        0,
        Math.ceil(question.time_limit_seconds - elapsedSeconds),
      );
      setTimeRemaining(remaining);
      if (remaining === 0) setTimedOut(true);
    }, 250);
    return () => window.clearInterval(timer);
  }, [finished, question, questionIndex, selectedAnswer, timedOut]);

  const submitAnswer = (answerIndex: number) => {
    if (!question || selectedAnswer !== null || timedOut) return;
    const elapsedSeconds = Math.min(
      question.time_limit_seconds,
      question.time_limit_seconds - timeRemaining,
    );
    const isCorrect = answerIndex === question.correct_option_index;
    if (isCorrect) {
      const timePercentage = elapsedSeconds / question.time_limit_seconds;
      const scorePercentage =
        timePercentage <= 0.2
          ? 1
          : Math.max(0, 1 - (timePercentage - 0.2) / 0.8);
      const points = Math.floor(question.point_value * scorePercentage);
      setAnswerPoints(points);
      setScore((current) => current + points);
      setCorrectCount((current) => current + 1);
    } else {
      setAnswerPoints(0);
    }
    setSelectedAnswer(answerIndex);
  };

  const continueQuiz = () => {
    if (!arena || (!timedOut && selectedAnswer === null)) return;
    if (questionIndex === arena.questions.length - 1) {
      setFinished(true);
      return;
    }
    const nextIndex = questionIndex + 1;
    setQuestionIndex(nextIndex);
    setSelectedAnswer(null);
    setAnswerPoints(0);
    setTimedOut(false);
    setTimeRemaining(arena.questions[nextIndex].time_limit_seconds);
  };

  if (!accessCode) {
    return (
      <main className="solo-quiz">
        <section className="solo-quiz__card" role="alert">
          <h1>Solo play unavailable</h1>
          <p>Enter a public arena code to play solo.</p>
          <button type="button" onClick={() => router.replace("/play")}>
            Back to play
          </button>
        </section>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="solo-quiz">
        <p role="status">Loading public arena...</p>
      </main>
    );
  }

  if (error || !arena) {
    return (
      <main className="solo-quiz">
        <section className="solo-quiz__card" role="alert">
          <h1>Solo play unavailable</h1>
          <p>{error || "This arena could not be loaded."}</p>
          <button type="button" onClick={() => router.replace("/play")}>
            Back to play
          </button>
        </section>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="solo-quiz">
        <section className="solo-quiz__card solo-quiz__result">
          <Trophy aria-hidden="true" />
          <span>Solo run complete</span>
          <h1>Nice work, {playerName}!</h1>
          <strong>{score.toLocaleString()} pts</strong>
          <p>
            You answered {correctCount} of {arena.questions.length} questions
            correctly.
          </p>
          <button type="button" onClick={() => router.replace("/play")}>
            Finish
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="solo-quiz">
      <header className="solo-quiz__header">
        <div>
          <span>Solo play · {accessCode}</span>
          <h1>{arena.arena_name}</h1>
          <p>Playing as {playerName}</p>
        </div>
        <button
          type="button"
          onClick={() => router.replace("/play")}
          aria-label="Exit solo game"
        >
          <X />
        </button>
      </header>
      {question && (
        <section className="solo-quiz__card" aria-live="polite">
          <div className="solo-quiz__progress">
            <span>
              Question {questionIndex + 1} of {arena.questions.length}
            </span>
            <span className={timeRemaining <= 5 ? "solo-quiz__urgent" : ""}>
              <Clock3 aria-hidden="true" /> {timeRemaining}s
            </span>
          </div>
          <h2>{question.prompt_text}</h2>
          <div className="solo-quiz__options">
            {question.options.map((option, index) => {
              const isSelected = selectedAnswer === index;
              const isCorrect = index === question.correct_option_index;
              const revealed = selectedAnswer !== null;
              return (
                <button
                  type="button"
                  key={`${question.id}-${index}`}
                  disabled={revealed || timedOut}
                  className={[
                    isSelected && isCorrect ? "solo-quiz__option--correct" : "",
                    isSelected && !isCorrect ? "solo-quiz__option--wrong" : "",
                    revealed && isCorrect ? "solo-quiz__option--answer" : "",
                  ].join(" ")}
                  onClick={() => submitAnswer(index)}
                >
                  <span>{String.fromCharCode(65 + index)}</span>
                  {option}
                  {isSelected && isCorrect && <Check aria-label="Correct" />}
                  {isSelected && !isCorrect && <X aria-label="Incorrect" />}
                </button>
              );
            })}
          </div>
          {(selectedAnswer !== null || timedOut) && (
            <div className="solo-quiz__feedback" role="status">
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
                    ? `+${answerPoints} pts`
                    : `The answer was ${question.options[question.correct_option_index]}.`}
              </p>
              <button type="button" onClick={continueQuiz}>
                {questionIndex === arena.questions.length - 1
                  ? "See my result"
                  : "Continue"}
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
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
