"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Share2,
  Trophy,
} from "lucide-react";
import {
  playerApi,
  type DailyChallengeAttempt,
  type DailyChallengeLeaderboard,
  type DailyChallengeSummary,
} from "@/app/lib/player-api";
import { ArenaInputCheck } from "@/app/components/common/ArenaInputCheck";
import { useAuthStore } from "@/app/stores/use-auth-store";

function formatChallengeDate(value: string) {
  const parsed = new Date(`${value}T00:00:00Z`);
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(parsed);
}

function DailyChallengeContent() {
  const searchParams = useSearchParams();
  const requestedDate = searchParams.get("date") || "";
  const user = useAuthStore((state) => state.user);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const [challenge, setChallenge] = useState<DailyChallengeSummary | null>(null);
  const [attempt, setAttempt] = useState<DailyChallengeAttempt | null>(null);
  const [leaderboard, setLeaderboard] =
    useState<DailyChallengeLeaderboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(false);
  const [error, setError] = useState("");
  const [leaderboardError, setLeaderboardError] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [now, setNow] = useState(0);
  const [reload, setReload] = useState(0);
  const answerInFlightRef = useRef(false);
  const timeoutSentRef = useRef(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const loadChallenge = async () => {
      setLoading(true);
      setError("");
      setLeaderboardError("");
      setChallenge(null);
      setAttempt(null);
      setLeaderboard(null);
      if (requestedDate && !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
        setError("This challenge date is not valid.");
        setLoading(false);
        return;
      }

      try {
        const currentChallenge = requestedDate
          ? await playerApi.getDailyChallenge(requestedDate, controller.signal)
          : await playerApi.getTodayDailyChallenge(controller.signal);
        if (!active) return;
        setChallenge(currentChallenge);
        if (!currentChallenge) return;

        const requests: Promise<unknown>[] = [
          playerApi
            .getDailyChallengeLeaderboard(
              currentChallenge.challenge_date,
              controller.signal,
            )
            .then((result) => {
              if (active) setLeaderboard(result);
            })
            .catch(() => {
              if (active) {
                setLeaderboardError(
                  "The leaderboard is temporarily unavailable.",
                );
              }
            }),
        ];

        if (
          currentChallenge.attempt_id &&
          user?.role === "user" &&
          hasHydrated
        ) {
          requests.push(
            playerApi
              .getDailyChallengeAttempt(
                currentChallenge.attempt_id,
                controller.signal,
              )
              .then((result) => {
                if (active) setAttempt(result);
              }),
          );
        }
        await Promise.all(requests);
      } catch {
        if (active && !controller.signal.aborted) {
          setError("We couldn't load the daily challenge. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadChallenge();
    return () => {
      active = false;
      controller.abort();
    };
  }, [hasHydrated, reload, requestedDate, user?.id, user?.role]);

  const question = attempt?.current_question ?? null;
  const remainingSeconds =
    attempt?.status === "in_progress" &&
    question &&
    attempt.question_started_at &&
    now > 0
      ? Math.max(
          0,
          Math.ceil(
            question.time_limit_seconds -
              (now - Date.parse(attempt.question_started_at)) / 1000,
          ),
        )
      : null;

  useEffect(() => {
    if (
      attempt?.status !== "in_progress" ||
      !attempt.question_started_at ||
      !question
    ) {
      return;
    }
    const initialUpdate = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(timer);
    };
  }, [
    attempt?.attempt_id,
    attempt?.current_question_index,
    attempt?.question_started_at,
    attempt?.status,
    question,
  ]);

  useEffect(() => {
    timeoutSentRef.current = false;
  }, [
    attempt?.attempt_id,
    attempt?.current_question_index,
    attempt?.question_started_at,
  ]);

  const handleAnswer = useCallback(
    async (selectedOptionIndex: number | null) => {
      if (!attempt || !question || answerInFlightRef.current) return;
      answerInFlightRef.current = true;
      setAnswering(true);
      setError("");
      try {
        const result = await playerApi.answerDailyChallengeQuestion(
          attempt.attempt_id,
          question.question_index,
          selectedOptionIndex,
        );
        setAttempt(result);
        if (result.status === "completed" && result.leaderboard_opt_in) {
          try {
            setLeaderboard(
              await playerApi.getDailyChallengeLeaderboard(
                result.challenge_date,
              ),
            );
          } catch {
            setLeaderboardError(
              "Your result is saved, but the leaderboard is temporarily unavailable.",
            );
          }
        }
      } catch {
        setError("Your answer could not be saved. Please try again.");
      } finally {
        answerInFlightRef.current = false;
        setAnswering(false);
      }
    },
    [attempt, question],
  );

  useEffect(() => {
    if (
      remainingSeconds !== 0 ||
      answering ||
      !attempt ||
      attempt.status !== "in_progress" ||
      !question ||
      timeoutSentRef.current
    ) {
      return;
    }
    timeoutSentRef.current = true;
    void handleAnswer(null);
  }, [answering, attempt, handleAnswer, question, remainingSeconds]);

  const startChallenge = async () => {
    if (!challenge || starting || user?.role !== "user") return;
    setStarting(true);
    setError("");
    try {
      const newAttempt = await playerApi.startDailyChallenge(
        challenge.challenge_date,
        ageConfirmed,
        leaderboardOptIn,
      );
      setAttempt(newAttempt);
      setNow(Date.now());
      setChallenge((current) =>
        current
          ? {
              ...current,
              attempt_id: newAttempt.attempt_id,
              attempt_status: newAttempt.status,
              score: newAttempt.score,
              correct_answers: newAttempt.correct_answers,
            }
          : current,
      );
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message.includes("at least 13")
          ? "You must confirm that you are at least 13 to play."
          : "We couldn't start this challenge. It may have closed for the day; reload and try again.",
      );
    } finally {
      setStarting(false);
    }
  };

  const startNextQuestion = async () => {
    if (!attempt || advancing) return;
    setAdvancing(true);
    setError("");
    try {
      const next = await playerApi.startNextDailyChallengeQuestion(
        attempt.attempt_id,
      );
      setAttempt(next);
      setNow(Date.now());
    } catch {
      setError("The next question could not be started. Please try again.");
    } finally {
      setAdvancing(false);
    }
  };

  const shareChallenge = async () => {
    if (!challenge || typeof window === "undefined") return;
    const url = new URL("/daily-challenge", window.location.origin);
    url.searchParams.set("date", challenge.challenge_date);
    try {
      if (navigator.share) {
        await navigator.share({
          title: "GreenLight Daily Challenge",
          text: `Try the daily quiz challenge for ${challenge.challenge_date}.`,
          url: url.toString(),
        });
        setShareMessage("Challenge link shared.");
      } else {
        await navigator.clipboard.writeText(url.toString());
        setShareMessage("Challenge link copied.");
      }
    } catch {
      setShareMessage("The challenge link could not be shared.");
    }
  };

  const loginNext = encodeURIComponent(
    `/daily-challenge${challenge ? `?date=${challenge.challenge_date}` : ""}`,
  );
  const isCurrentChallenge = challenge?.can_play ?? false;
  const canStart =
    user?.role === "user" &&
    isCurrentChallenge &&
    !attempt &&
    ageConfirmed;
  const waitingForNextQuestion =
    attempt?.status === "in_progress" &&
    attempt.question_started_at === null &&
    attempt.last_answer !== null;

  return (
    <main className="player-page player-page--narrow daily-challenge">
      <header className="player-page__header daily-challenge__header">
        <div>
          <span className="player-eyebrow">Daily challenge</span>
          <h1>One quiz. One day. Your score.</h1>
          <p>
            Play a timed quiz, review each answer, and choose whether to appear
            on the public daily leaderboard.
          </p>
        </div>
        {challenge && (
          <button
            type="button"
            className="player-primary-button player-primary-button--secondary"
            onClick={() => void shareChallenge()}
          >
            <Share2 aria-hidden="true" />
            Share challenge
          </button>
        )}
      </header>

      {loading ? (
        <div className="player-loading" role="status">
          Loading today&apos;s challenge...
        </div>
      ) : error && !challenge && !attempt ? (
        <section className="player-empty" role="alert">
          <CalendarDays aria-hidden="true" />
          <h2>Challenge unavailable</h2>
          <p>{error}</p>
          <button
            className="player-primary-button"
            type="button"
            onClick={() => setReload((value) => value + 1)}
          >
            Try again
          </button>
        </section>
      ) : !challenge ? (
        <section className="player-empty">
          <CalendarDays aria-hidden="true" />
          <h2>No challenge published for this date</h2>
          <p>Browse public quizzes while you wait for the next challenge.</p>
          <Link className="player-primary-button" href="/practice">
            Browse practice quizzes <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <>
          <section className="daily-challenge__card" aria-labelledby="daily-title">
            <div className="daily-challenge__eyebrow">
              <CalendarDays aria-hidden="true" />
              {formatChallengeDate(challenge.challenge_date)} · UTC
            </div>
            <h2 id="daily-title">{challenge.title}</h2>
            <p>
              {challenge.question_count}{" "}
              {challenge.question_count === 1 ? "question" : "questions"} ·
              one ranked attempt per player
            </p>

            {attempt?.status === "completed" ? (
              <div className="daily-challenge__result" role="status">
                <Trophy aria-hidden="true" />
                <div>
                  <strong>{attempt.score.toLocaleString()} points</strong>
                  <span>
                    {attempt.correct_answers} of {attempt.total_questions}{" "}
                    correct
                    {attempt.leaderboard_rank
                      ? ` · Rank ${attempt.leaderboard_rank}`
                      : ""}
                  </span>
                </div>
                {!attempt.leaderboard_opt_in && (
                  <p>Your result was not added to the public leaderboard.</p>
                )}
              </div>
            ) : attempt?.status === "in_progress" && question ? (
              <div className="daily-challenge__play">
                <div className="daily-challenge__play-top">
                  <span>
                    Question {attempt.current_question_index + 1} of{" "}
                    {attempt.total_questions}
                  </span>
                  {attempt.question_started_at && remainingSeconds !== null && (
                    <span
                      className={
                        remainingSeconds <= 5
                          ? "daily-challenge__timer daily-challenge__timer--urgent"
                          : "daily-challenge__timer"
                      }
                      aria-live="polite"
                    >
                      <Clock3 aria-hidden="true" />
                      {remainingSeconds}s
                    </span>
                  )}
                </div>
                <div
                  className="daily-challenge__progress"
                  role="progressbar"
                  aria-label="Challenge progress"
                  aria-valuemin={0}
                  aria-valuemax={attempt.total_questions}
                  aria-valuenow={attempt.current_question_index}
                >
                  <span
                    style={{
                      width: `${(attempt.current_question_index / attempt.total_questions) * 100}%`,
                    }}
                  />
                </div>

                {attempt.last_answer && (
                  <div
                    className={
                      attempt.last_answer.correct
                        ? "daily-challenge__feedback daily-challenge__feedback--correct"
                        : "daily-challenge__feedback"
                    }
                    role="status"
                  >
                    <strong>
                      {attempt.last_answer.timed_out
                        ? "Time is up"
                        : attempt.last_answer.correct
                          ? "Correct"
                          : "Not quite"}
                    </strong>
                    <span>
                      {attempt.last_answer.points_earned.toLocaleString()}{" "}
                      points
                    </span>
                    {attempt.last_answer.explanation && (
                      <p>{attempt.last_answer.explanation}</p>
                    )}
                  </div>
                )}

                {waitingForNextQuestion ? (
                  <button
                    className="player-primary-button daily-challenge__action"
                    type="button"
                    onClick={() => void startNextQuestion()}
                    disabled={advancing}
                  >
                    {advancing ? "Loading..." : "Next question"}
                    <ArrowRight aria-hidden="true" />
                  </button>
                ) : (
                  <>
                    <h3 className="daily-challenge__question">
                      {question.prompt_text}
                    </h3>
                    <div className="daily-challenge__options">
                      {question.options.map((option, index) => (
                        <button
                          className="daily-challenge__option"
                          type="button"
                          key={`${question.question_index}-${index}`}
                          onClick={() => void handleAnswer(index)}
                          disabled={answering || remainingSeconds === 0}
                        >
                          <span>{String.fromCharCode(65 + index)}</span>
                          {option}
                        </button>
                      ))}
                    </div>
                    {remainingSeconds === 0 && error && (
                      <button
                        className="player-primary-button daily-challenge__action"
                        type="button"
                        onClick={() => void handleAnswer(null)}
                        disabled={answering}
                      >
                        Retry timeout submission
                      </button>
                    )}
                  </>
                )}
              </div>
            ) : user?.role === "user" ? (
              <>
                {!isCurrentChallenge && (
                  <p className="daily-challenge__closed">
                    This challenge is closed for new attempts. Results remain
                    available to review.
                  </p>
                )}
                {isCurrentChallenge && (
                  <>
                    <ArenaInputCheck
                      id="daily-challenge-age-confirmation"
                      checked={ageConfirmed}
                      onChange={setAgeConfirmed}
                      label="I confirm I am at least 13 years old."
                      description="Greenlight Quiz is not for children under 13."
                      className="daily-challenge__opt-in"
                    />
                    <ArenaInputCheck
                      id="daily-challenge-leaderboard-opt-in"
                      checked={leaderboardOptIn}
                      onChange={setLeaderboardOptIn}
                      label="Show my username on this challenge's public leaderboard."
                      description="This is optional. Your username, score, correct answers, and completion time are shown."
                      className="daily-challenge__opt-in"
                    />
                    <button
                      className="player-primary-button daily-challenge__action"
                      type="button"
                      onClick={() => void startChallenge()}
                      disabled={!canStart || starting}
                    >
                      {starting ? "Starting..." : "Start challenge"}
                      <ArrowRight aria-hidden="true" />
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <p className="daily-challenge__closed">
                  Ranked attempts require a signed-in player account. You can
                  still browse public quizzes without signing in.
                </p>
                {isCurrentChallenge && (
                  <div className="daily-challenge__account-actions">
                    <Link
                      className="player-primary-button"
                      href={`/login?next=${loginNext}`}
                    >
                      Sign in to play <ArrowRight aria-hidden="true" />
                    </Link>
                    <Link
                      className="player-primary-button player-primary-button--secondary"
                      href={`/signup?role=user&next=${loginNext}`}
                    >
                      Create player account
                    </Link>
                  </div>
                )}
              </>
            )}

            {error && (
              <p className="daily-challenge__error" role="alert">
                {error}
              </p>
            )}
            {shareMessage && (
              <p className="daily-challenge__share-message" role="status">
                {shareMessage}
              </p>
            )}
          </section>

          <section className="daily-challenge__leaderboard" aria-labelledby="daily-leaderboard-title">
            <div className="daily-challenge__section-heading">
              <div>
                <span className="player-eyebrow">Optional public rankings</span>
                <h2 id="daily-leaderboard-title">Today&apos;s leaderboard</h2>
              </div>
              <Trophy aria-hidden="true" />
            </div>
            {leaderboardError ? (
              <p className="daily-challenge__error" role="alert">
                {leaderboardError}
              </p>
            ) : !leaderboard?.entries.length ? (
              <p className="daily-challenge__empty">
                No completed opt-in results yet. Be the first to post a score.
              </p>
            ) : (
              <ol className="daily-challenge__ranking">
                {leaderboard.entries.map((entry) => (
                  <li key={`${entry.rank}-${entry.display_name}`}>
                    <span className="daily-challenge__rank">{entry.rank}</span>
                    <span className="daily-challenge__player">
                      {entry.display_name}
                      <small>
                        {entry.correct_answers}/{entry.total_questions} correct
                      </small>
                    </span>
                    <strong>{entry.score.toLocaleString()}</strong>
                    {entry.rank === 1 && <Check aria-label="Top score" />}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}

      <p className="daily-challenge__eligibility">
        Players must be at least 13 years old. See the{" "}
        <Link href="/terms-and-conditions">Terms and Conditions</Link>.
      </p>
    </main>
  );
}

export default function DailyChallengePage() {
  return (
    <Suspense
      fallback={
        <main className="player-page player-page--narrow daily-challenge">
          <div className="player-loading" role="status">
            Loading daily challenge...
          </div>
        </main>
      }
    >
      <DailyChallengeContent />
    </Suspense>
  );
}
