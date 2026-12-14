"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Brain, CloudUpload, RefreshCw } from "lucide-react";
import {
  localAttemptsReadyToSync,
  markLocalSoloPracticeAttemptSynced,
  readLocalSoloPracticeAttempts,
  toSoloPracticeAttemptPayload,
  type LocalSoloPracticeAttempt,
} from "@/app/lib/solo-practice-progress";
import { playerApi, type SoloPracticeProgress } from "@/app/lib/player-api";
import { useAuthStore } from "@/app/stores/use-auth-store";

function getErrorMessage(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "data" in error.response &&
    typeof error.response.data === "object" &&
    error.response.data !== null &&
    "detail" in error.response.data &&
    typeof error.response.data.detail === "string"
  ) {
    return error.response.data.detail;
  }
  return "Could not sync progress right now. Your device copy is still saved.";
}

export default function PracticeProgressPage() {
  const user = useAuthStore((state) => state.user);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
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
    queueMicrotask(() => setLocalAttempts(readLocalSoloPracticeAttempts()));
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
          setError("Could not load account progress. Your device progress is available below.");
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
    } catch (caught) {
      setError(getErrorMessage(caught));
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
          <span className="player-eyebrow">Learning loop</span>
          <h1>Your practice progress</h1>
          <p>Review missed questions, retry them, and see which skills are growing.</p>
        </div>
        <Link className="player-primary-button" href="/practice">
          Find a quiz <ArrowRight aria-hidden="true" />
        </Link>
      </header>

      {error && <p className="practice-progress__error" role="alert">{error}</p>}

      <section className="player-section" aria-labelledby="device-progress-title">
        <div className="player-section__heading">
          <div>
            <span>Saved on this device</span>
            <h2 id="device-progress-title">Your learning history</h2>
          </div>
        </div>
        <div className="practice-progress__stats">
          <article>
            <strong>{visibleAttempts.length}</strong>
            <span>Practice runs</span>
          </article>
          <article>
            <strong>{localProgress.questions}</strong>
            <span>Questions reviewed</span>
          </article>
          <article>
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
          <div className="practice-progress__skills" aria-label="Device skill progress">
            {localProgress.skills.map((skill) => (
              <article key={skill.skill}>
                <div>
                  <strong>{skill.skill}</strong>
                  <span>{skill.correct}/{skill.attempts} correct</span>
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
        ) : (
          <div className="player-empty">
            <Brain aria-hidden="true" />
            <h2>Your progress starts with a practice run</h2>
            <p>Complete a quiz to review your topic and reasoning-skill progress here.</p>
          </div>
        )}

        {visibleAttempts.length > 0 && (
          <div className="practice-progress__history">
            <h3>Recent device runs</h3>
            {visibleAttempts.slice(0, 12).map((attempt) => (
              <article key={attempt.client_attempt_id}>
                <div>
                  <strong>{attempt.arena_name}</strong>
                  <span>
                    {new Date(attempt.completed_at).toLocaleDateString()} ·{" "}
                    {attempt.correct_answers}/{attempt.total_questions} correct
                  </span>
                </div>
                <span>{attempt.score.toLocaleString()} pts</span>
              </article>
            ))}
          </div>
        )}
      </section>

      {user?.role === "user" ? (
        <section className="player-section practice-progress__account" aria-labelledby="account-progress-title">
          <div className="player-section__heading">
            <div>
              <span>Synced to your account</span>
              <h2 id="account-progress-title">Across your devices</h2>
            </div>
          </div>
          <div className="practice-progress__stats">
            <article>
              <strong>{currentAccountProgress?.total_runs ?? (loadingAccount ? "…" : 0)}</strong>
              <span>Practice runs</span>
            </article>
            <article>
              <strong>{currentAccountProgress?.total_questions ?? (loadingAccount ? "…" : 0)}</strong>
              <span>Questions reviewed</span>
            </article>
            <article>
              <strong>{currentAccountProgress ? `${accountAccuracy}%` : loadingAccount ? "…" : "0%"}</strong>
              <span>Accuracy</span>
            </article>
          </div>
          {currentAccountProgress?.skills.length ? (
            <div className="practice-progress__skills" aria-label="Account skill progress">
              {currentAccountProgress.skills.map((skill) => (
                <article key={skill.skill}>
                  <div>
                    <strong>{skill.skill}</strong>
                    <span>{skill.correct_answers}/{skill.attempts} correct</span>
                  </div>
                  <div
                    className="practice-progress__bar"
                    role="progressbar"
                    aria-label={`${skill.skill} account accuracy`}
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
              ? "Syncing device runs..."
              : syncableAttempts.length
                ? `Sync ${syncableAttempts.length} device run${syncableAttempts.length === 1 ? "" : "s"}`
                : "Device runs are synced"}
          </button>
          <p className="practice-progress__privacy">
            Device runs sync only when you choose this button. Unsent runs stay on this device.
          </p>
        </section>
      ) : hasHydrated ? (
        <section className="practice-progress__signin">
          <CloudUpload aria-hidden="true" />
          <div>
            <h2>Keep learning across devices</h2>
            <p>
              {user
                ? "A player account is required to sync. Your device-only runs remain available here."
                : "Sign in when you are ready. Your device-only guest runs will stay here until you choose to sync them."}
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
            {user ? "Create a player account" : "Sign in to sync"}{" "}
            <ArrowRight aria-hidden="true" />
          </Link>
        </section>
      ) : null}

      {currentAccountProgress &&
        currentAccountProgress.recent_attempts.length > 0 && (
        <section className="player-section practice-progress__history">
          <div className="player-section__heading">
            <div>
              <span>Account history</span>
              <h2>Recent synced runs</h2>
            </div>
          </div>
          {currentAccountProgress.recent_attempts.map((attempt) => (
            <article key={attempt.client_attempt_id}>
              <div>
                <strong>{attempt.arena_name}</strong>
                <span>
                  {new Date(attempt.completed_at).toLocaleDateString()} ·{" "}
                  {attempt.correct_answers}/{attempt.total_questions} correct · {attempt.timer_mode}
                </span>
              </div>
              <span>{attempt.score.toLocaleString()} pts</span>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
