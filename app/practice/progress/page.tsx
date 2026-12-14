"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CloudUpload,
  Gamepad2,
  RefreshCw,
  Target,
} from "lucide-react";
import {
  localAttemptsReadyToSync,
  markLocalSoloPracticeAttemptSynced,
  readLocalSoloPracticeAttempts,
  toSoloPracticeAttemptPayload,
  type LocalSoloPracticeAttempt,
} from "@/app/lib/solo-practice-progress";
import { playerApi, type SoloPracticeProgress } from "@/app/lib/player-api";
import { useAuthStore } from "@/app/stores/use-auth-store";

export default function PracticeProgressPage() {
  const user = useAuthStore((state) => state.user);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const [localHistoryReady, setLocalHistoryReady] = useState(false);
  const [localAttempts, setLocalAttempts] = useState<LocalSoloPracticeAttempt[]>(
    [],
  );
  const [accountProgress, setAccountProgress] =
    useState<SoloPracticeProgress | null>(null);
  const [accountProgressUserId, setAccountProgressUserId] = useState<number | null>(
    null,
  );
  const [loadingAccount, setLoadingAccount] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    queueMicrotask(() => {
      setLocalAttempts(readLocalSoloPracticeAttempts());
      setLocalHistoryReady(true);
    });
  }, []);

  useEffect(() => {
    if (!hasHydrated || user?.role !== "user") return;
    const controller = new AbortController();
    playerApi
      .getPracticeProgress(controller.signal)
      .then((progress) => {
        setAccountProgress(progress);
        setAccountProgressUserId(user.id);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("We couldn't load your saved progress. Your device history is still here.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingAccount(false);
      });
    return () => controller.abort();
  }, [hasHydrated, user]);

  const visibleAttempts = useMemo(
    () =>
      localAttempts.filter(
        (attempt) =>
          attempt.owner_user_id === undefined ||
          (user?.role === "user" && attempt.owner_user_id === user.id),
      ),
    [localAttempts, user],
  );
  const syncableAttempts = useMemo(
    () =>
      user?.role === "user"
        ? localAttemptsReadyToSync(visibleAttempts, user.id).sort((a, b) =>
            a.completed_at.localeCompare(b.completed_at),
          )
        : [],
    [user, visibleAttempts],
  );
  const localProgress = useMemo(() => {
    const skills = new Map<string, { attempts: number; correct: number }>();
    let questions = 0;
    let correct = 0;
    for (const attempt of visibleAttempts) {
      for (const answer of attempt.answers) {
        questions += 1;
        const answerCorrect = answer.is_correct;
        if (answerCorrect) correct += 1;
        for (const skill of answer.skill_tags) {
          const total = skills.get(skill) ?? { attempts: 0, correct: 0 };
          total.attempts += 1;
          if (answerCorrect) total.correct += 1;
          skills.set(skill, total);
        }
      }
    }
    return {
      questions,
      correct,
      skills: [...skills.entries()]
        .map(([skill, total]) => ({
          skill,
          attempts: total.attempts,
          correct: total.correct,
          accuracy: total.attempts
            ? Math.round((total.correct / total.attempts) * 100)
            : 0,
        }))
        .sort((a, b) => a.skill.localeCompare(b.skill)),
    };
  }, [visibleAttempts]);

  const syncProgress = async () => {
    if (user?.role !== "user" || syncing || syncableAttempts.length === 0) return;
    setSyncing(true);
    setError("");
    try {
      for (const attempt of syncableAttempts) {
        await playerApi.recordPracticeAttempt(
          toSoloPracticeAttemptPayload(attempt),
        );
        markLocalSoloPracticeAttemptSynced(
          attempt.client_attempt_id,
          user.id,
        );
        setLocalAttempts(readLocalSoloPracticeAttempts());
      }
      setAccountProgress(await playerApi.getPracticeProgress());
      setAccountProgressUserId(user.id);
    } catch {
      setError(
        "We couldn't save your progress. Your quiz results are still on this device. Try again later.",
      );
    } finally {
      setSyncing(false);
    }
  };

  const currentAccountProgress =
    accountProgressUserId === user?.id ? accountProgress : null;
  const accountAccuracy = currentAccountProgress?.total_questions
    ? Math.round(
        (currentAccountProgress.correct_answers /
          currentAccountProgress.total_questions) *
          100,
      )
    : 0;

  return (
    <main className="player-page player-page--narrow practice-progress">
      <header className="player-page__header">
        <div>
          <span className="player-eyebrow">Your progress</span>
          <h1>Your learning progress</h1>
          <p>See the quizzes you have played and the questions you are getting right.</p>
        </div>
        <Link className="player-primary-button" href="/practice">
          Play a quiz <ArrowRight aria-hidden="true" />
        </Link>
      </header>

      {error && <p className="practice-progress__error" role="alert">{error}</p>}

      <section className="player-section" aria-labelledby="device-progress-title">
        <div className="player-section__heading">
          <div>
            <span>On this device</span>
            <h2 id="device-progress-title">Your learning history</h2>
          </div>
        </div>
        <div
          className="practice-progress__stats"
          role="region"
          aria-label="Your learning history. Swipe sideways to see each card."
          tabIndex={0}
        >
          <article>
            <span className="practice-progress__stat-icon" aria-hidden="true">
              <Gamepad2 />
            </span>
            <strong>{visibleAttempts.length}</strong>
            <span>Practice runs</span>
          </article>
          <article>
            <span className="practice-progress__stat-icon" aria-hidden="true">
              <BookOpen />
            </span>
            <strong>{localProgress.questions}</strong>
            <span>Questions reviewed</span>
          </article>
          <article>
            <span className="practice-progress__stat-icon" aria-hidden="true">
              <Target />
            </span>
            <strong>
              {localProgress.questions
                ? Math.round(
                    (localProgress.correct / localProgress.questions) * 100,
                  )
                : 0}%
            </strong>
            <span>Accuracy</span>
          </article>
        </div>

        {localProgress.skills.length > 0 ? (
          <div
            className="practice-progress__skills"
            aria-label="What you are getting better at"
          >
            <h3>What you are getting better at</h3>
            {localProgress.skills.map((skill) => (
              <article key={skill.skill}>
                <div>
                  <strong>{skill.skill}</strong>
                  <span>{skill.correct} of {skill.attempts} right</span>
                </div>
                <div
                  className="practice-progress__bar"
                  role="progressbar"
                  aria-label={`${skill.skill} accuracy`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={skill.accuracy}
                >
                  <span style={{ width: `${skill.accuracy}%` }} />
                </div>
              </article>
            ))}
          </div>
        ) : localHistoryReady ? (
          visibleAttempts.length === 0 ? (
            <div className="player-empty">
              <Brain aria-hidden="true" />
              <h2>Play your first quiz to start your history</h2>
              <p>After a quiz, you will see your results and the topics you are learning.</p>
            </div>
          ) : (
            <div className="practice-progress__skills-empty">
              <h3>Your strengths</h3>
              <p>
                Your quiz is saved. Play more quizzes to see which topics you are
                getting better at.
              </p>
            </div>
          )
        ) : null}

        {visibleAttempts.length > 0 && (
          <div className="practice-progress__history">
            <h3>Recent quizzes</h3>
            {visibleAttempts.slice(0, 12).map((attempt) => (
              <article key={attempt.client_attempt_id}>
                <div>
                  <strong>{attempt.arena_name}</strong>
                  <span>
                    {new Date(attempt.completed_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    ·{" "}
                    {attempt.correct_answers} of {attempt.total_questions} right
                  </span>
                </div>
                <span>{attempt.score.toLocaleString()} points</span>
              </article>
            ))}
          </div>
        )}
      </section>

      {user?.role === "user" ? (
        <section className="player-section practice-progress__account" aria-labelledby="account-progress-title">
          <div className="player-section__heading">
            <div>
              <span>Saved to your account</span>
              <h2 id="account-progress-title">Your progress everywhere</h2>
            </div>
          </div>
          <div
            className="practice-progress__stats"
            role="region"
            aria-label="Your saved progress. Swipe sideways to see each card."
            tabIndex={0}
          >
            <article>
              <span className="practice-progress__stat-icon" aria-hidden="true">
                <Gamepad2 />
              </span>
              <strong>{currentAccountProgress?.total_runs ?? (loadingAccount ? "…" : 0)}</strong>
              <span>Practice runs</span>
            </article>
            <article>
              <span className="practice-progress__stat-icon" aria-hidden="true">
                <BookOpen />
              </span>
              <strong>{currentAccountProgress?.total_questions ?? (loadingAccount ? "…" : 0)}</strong>
              <span>Questions reviewed</span>
            </article>
            <article>
              <span className="practice-progress__stat-icon" aria-hidden="true">
                <Target />
              </span>
              <strong>{currentAccountProgress ? `${accountAccuracy}%` : loadingAccount ? "…" : "0%"}</strong>
              <span>Accuracy</span>
            </article>
          </div>
          {currentAccountProgress?.skills.length ? (
            <div
              className="practice-progress__skills"
              aria-label="What you are getting better at"
            >
              {currentAccountProgress.skills.map((skill) => (
                <article key={skill.skill}>
                  <div>
                    <strong>{skill.skill}</strong>
                    <span>{skill.correct_answers} of {skill.attempts} right</span>
                  </div>
                  <div
                    className="practice-progress__bar"
                    role="progressbar"
                    aria-label={`${skill.skill} progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={skill.accuracy_percentage}
                  >
                    <span style={{ width: `${skill.accuracy_percentage}%` }} />
                  </div>
                </article>
              ))}
            </div>
          ) : null}
          <button
            className="player-primary-button practice-progress__sync"
            type="button"
            disabled={syncing || syncableAttempts.length === 0}
            onClick={() => void syncProgress()}
          >
            {syncing ? <RefreshCw className="practice-progress__spinning" /> : <CloudUpload />}
            {syncing
              ? "Saving your progress..."
              : syncableAttempts.length
                ? `Save ${syncableAttempts.length} quiz result${syncableAttempts.length === 1 ? "" : "s"} to my account`
                : "Your progress is up to date"}
          </button>
          <p className="practice-progress__privacy">
            Only save progress when you choose. Unsent quiz results stay on this device.
          </p>
        </section>
      ) : hasHydrated ? (
        <section className="practice-progress__signin">
          <CloudUpload aria-hidden="true" />
          <div>
            <h2>Take your progress with you</h2>
            <p>
              {user
                ? "A player account lets you save your quiz results and see them on other devices."
                : "Sign in whenever you are ready. Your quiz results will stay here until you choose to save them."}
            </p>
          </div>
          <Link
            className="player-primary-button"
            href={
              user
                ? "/signup?role=user&next=%2Fpractice%2Fprogress"
                : "/login?next=%2Fpractice%2Fprogress"
            }
          >
            {user ? "Create a player account" : "Sign in to save progress"}{" "}
            <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      ) : null}

      {currentAccountProgress &&
        currentAccountProgress.recent_attempts.length > 0 && (
        <section className="player-section practice-progress__history">
          <div className="player-section__heading">
            <div>
              <span>Saved to your account</span>
              <h2>Recent quizzes</h2>
            </div>
          </div>
          {currentAccountProgress.recent_attempts.map((attempt) => (
            <article key={attempt.client_attempt_id}>
              <div>
                <strong>{attempt.arena_name}</strong>
                <span>
                {new Date(attempt.completed_at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}{" "}
                ·{" "}
                  {attempt.correct_answers}/{attempt.total_questions} right ·{" "}
                  {attempt.timer_mode === "timed"
                    ? "Standard"
                    : attempt.timer_mode === "relaxed"
                      ? "Relaxed"
                      : "Untimed"}
                </span>
              </div>
              <span>{attempt.score.toLocaleString()} points</span>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
