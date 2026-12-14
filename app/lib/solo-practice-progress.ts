import type {
  SoloPracticeAttemptPayload,
  SoloPracticeAnswerInput,
} from "./player-api";

export const SOLO_PRACTICE_STORAGE_KEY = "solo-practice-progress-v1";

type LocalSoloPracticeAnswer = SoloPracticeAnswerInput & {
  is_correct: boolean;
  skill_tags: string[];
};

export type LocalSoloPracticeAttempt = Omit<
  SoloPracticeAttemptPayload,
  "answers"
> & {
  answers: LocalSoloPracticeAnswer[];
  arena_name: string;
  score: number;
  correct_answers: number;
  total_questions: number;
  completed_at: string;
  owner_user_id?: number;
  synced_user_id?: number;
};

function isLocalSoloPracticeAttempt(
  value: unknown,
): value is LocalSoloPracticeAttempt {
  if (typeof value !== "object" || value === null) return false;
  const attempt = value as Partial<LocalSoloPracticeAttempt>;
  return (
    typeof attempt.client_attempt_id === "string" &&
    typeof attempt.arena_id === "string" &&
    typeof attempt.arena_name === "string" &&
    typeof attempt.timer_mode === "string" &&
    ["timed", "relaxed", "untimed"].includes(attempt.timer_mode) &&
    typeof attempt.round_type === "string" &&
    ["full", "retry_missed"].includes(attempt.round_type) &&
    Array.isArray(attempt.answers) &&
    attempt.answers.every(
      (answer) =>
        typeof answer === "object" &&
        answer !== null &&
        typeof answer.question_id === "number" &&
        typeof answer.is_correct === "boolean" &&
        Array.isArray(answer.skill_tags),
    ) &&
    typeof attempt.score === "number" &&
    typeof attempt.correct_answers === "number" &&
    typeof attempt.total_questions === "number" &&
    typeof attempt.completed_at === "string" &&
    (attempt.owner_user_id === undefined ||
      typeof attempt.owner_user_id === "number") &&
    (attempt.synced_user_id === undefined ||
      typeof attempt.synced_user_id === "number")
  );
}

export function readLocalSoloPracticeAttempts(): LocalSoloPracticeAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(SOLO_PRACTICE_STORAGE_KEY);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed) || !parsed.every(isLocalSoloPracticeAttempt)) {
      throw new Error("Stored practice progress has an invalid format.");
    }
    return parsed;
  } catch (error) {
    console.error("Could not read local solo practice progress.", error);
    return [];
  }
}

function writeLocalSoloPracticeAttempts(
  attempts: LocalSoloPracticeAttempt[],
) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    SOLO_PRACTICE_STORAGE_KEY,
    JSON.stringify(attempts),
  );
}

export function saveLocalSoloPracticeAttempt(
  attempt: LocalSoloPracticeAttempt,
) {
  const attempts = readLocalSoloPracticeAttempts();
  writeLocalSoloPracticeAttempts([
    attempt,
    ...attempts.filter(
      (saved) => saved.client_attempt_id !== attempt.client_attempt_id,
    ),
  ]);
}

export function markLocalSoloPracticeAttemptSynced(
  clientAttemptId: string,
  userId: number,
) {
  const attempts = readLocalSoloPracticeAttempts();
  writeLocalSoloPracticeAttempts(
    attempts.map((attempt) =>
      attempt.client_attempt_id === clientAttemptId
        ? {
            ...attempt,
            owner_user_id: userId,
            synced_user_id: userId,
          }
        : attempt,
    ),
  );
}

export function localAttemptsReadyToSync(
  attempts: LocalSoloPracticeAttempt[],
  userId: number,
) {
  return attempts.filter(
    (attempt) =>
      attempt.synced_user_id !== userId &&
      (attempt.owner_user_id === undefined || attempt.owner_user_id === userId),
  );
}

export function toSoloPracticeAttemptPayload(
  attempt: LocalSoloPracticeAttempt,
): SoloPracticeAttemptPayload {
  return {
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
  };
}
