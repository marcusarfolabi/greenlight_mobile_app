import axios from "axios";

export type PlayerArena = {
  id: string;
  arena_name: string;
  category?: string;
  category_id?: number | null;
  category_name?: string | null;
  creator_name?: string | null;
  is_public: boolean;
  access_code?: number;
  total_players: number;
  total_questions: number;
  created_at: string;
};

export type ScoreEntry = {
  player_id: string;
  username: string;
  total_score: number;
  answers_correct: number;
  answers_total: number;
  accuracy_percentage: number;
  rank: number;
};

export type SoloPracticeTimerMode = "timed" | "relaxed" | "untimed";
export type SoloPracticeRoundType = "full" | "retry_missed";

export type SoloPracticeAnswerInput = {
  question_id: number;
  selected_option_index: number | null;
  timed_out: boolean;
  elapsed_seconds: number;
};

export type SoloPracticeAttemptPayload = {
  client_attempt_id: string;
  arena_id: string;
  timer_mode: SoloPracticeTimerMode;
  round_type: SoloPracticeRoundType;
  source_attempt_id?: string;
  answers: SoloPracticeAnswerInput[];
};

export type SoloPracticeAttemptResponse = {
  client_attempt_id: string;
  arena_id: string;
  arena_name: string;
  timer_mode: string;
  round_type: string;
  total_questions: number;
  correct_answers: number;
  score: number;
  completed_at: string;
};

export type SoloPracticeProgress = {
  total_runs: number;
  total_questions: number;
  correct_answers: number;
  skills: Array<{
    skill: string;
    attempts: number;
    correct_answers: number;
    accuracy_percentage: number;
  }>;
  recent_attempts: SoloPracticeAttemptResponse[];
};

export type DailyChallengeSummary = {
  id: string;
  challenge_date: string;
  title: string;
  question_count: number;
  can_play: boolean;
  attempt_id: string | null;
  attempt_status: string | null;
  score: number | null;
  correct_answers: number | null;
};

export type DailyChallengeQuestion = {
  question_index: number;
  prompt_text: string;
  options: string[];
  time_limit_seconds: number;
  point_value: number;
};

export type DailyChallengeAnswerFeedback = {
  question_index: number;
  correct: boolean;
  timed_out: boolean;
  correct_option_index: number;
  explanation: string | null;
  points_earned: number;
};

export type DailyChallengeAttempt = {
  attempt_id: string;
  challenge_date: string;
  status: "in_progress" | "completed";
  current_question_index: number;
  total_questions: number;
  score: number;
  correct_answers: number;
  leaderboard_opt_in: boolean;
  question_started_at: string | null;
  current_question: DailyChallengeQuestion | null;
  last_answer: DailyChallengeAnswerFeedback | null;
  leaderboard_rank: number | null;
};

export type DailyChallengeLeaderboardEntry = {
  rank: number;
  display_name: string;
  score: number;
  correct_answers: number;
  total_questions: number;
  completed_at: string;
};

export type DailyChallengeLeaderboard = {
  challenge_date: string;
  entries: DailyChallengeLeaderboardEntry[];
};

type DailyChallengeTodayResponse = {
  challenge: DailyChallengeSummary | null;
};

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "https://api.greenlightquiz.com/v1",
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    try {
      const stored = JSON.parse(localStorage.getItem("auth-storage") || "{}");
      const accessToken = stored?.state?.accessToken;
      if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
    } catch {
      // Continue without authentication if the stored session is malformed.
    }
  }
  return config;
});

export const playerApi = {
  async listArenas(
    skip = 0,
    limit = 10,
    categoryId?: number,
    signal?: AbortSignal,
  ) {
    const { data } = await api.get<PlayerArena[]>("/players", {
      params: {
        skip,
        limit,
        ...(categoryId === undefined ? {} : { category_id: categoryId }),
      },
      signal,
    });
    return data;
  },
  async listRewards() {
    const { data } = await api.get<ScoreEntry[]>("/player/scoreboard");
    return data;
  },
  async recordPracticeAttempt(payload: SoloPracticeAttemptPayload) {
    const { data } = await api.post<SoloPracticeAttemptResponse>(
      "/practice/attempts",
      payload,
    );
    return data;
  },
  async getPracticeProgress(signal?: AbortSignal) {
    const { data } = await api.get<SoloPracticeProgress>("/practice/progress", {
      signal,
    });
    return data;
  },
  async getTodayDailyChallenge(signal?: AbortSignal) {
    const { data } = await api.get<DailyChallengeTodayResponse>(
      "/daily-challenges/today",
      { signal },
    );
    return data.challenge;
  },
  async getDailyChallenge(challengeDate: string, signal?: AbortSignal) {
    const { data } = await api.get<DailyChallengeTodayResponse>(
      `/daily-challenges/${encodeURIComponent(challengeDate)}`,
      { signal },
    );
    return data.challenge;
  },
  async getDailyChallengeLeaderboard(
    challengeDate: string,
    signal?: AbortSignal,
  ) {
    const { data } = await api.get<DailyChallengeLeaderboard>(
      `/daily-challenges/${encodeURIComponent(challengeDate)}/leaderboard`,
      { signal },
    );
    return data;
  },
  async startDailyChallenge(
    challengeDate: string,
    ageConfirmed: boolean,
    leaderboardOptIn: boolean,
  ) {
    const { data } = await api.post<DailyChallengeAttempt>(
      `/daily-challenges/${encodeURIComponent(challengeDate)}/attempts`,
      {
        age_confirmed: ageConfirmed,
        leaderboard_opt_in: leaderboardOptIn,
      },
    );
    return data;
  },
  async getDailyChallengeAttempt(attemptId: string, signal?: AbortSignal) {
    const { data } = await api.get<DailyChallengeAttempt>(
      `/daily-challenges/attempts/${encodeURIComponent(attemptId)}`,
      { signal },
    );
    return data;
  },
  async answerDailyChallengeQuestion(
    attemptId: string,
    questionIndex: number,
    selectedOptionIndex: number | null,
  ) {
    const { data } = await api.post<DailyChallengeAttempt>(
      `/daily-challenges/attempts/${encodeURIComponent(attemptId)}/answers`,
      {
        question_index: questionIndex,
        selected_option_index: selectedOptionIndex,
      },
    );
    return data;
  },
  async startNextDailyChallengeQuestion(attemptId: string) {
    const { data } = await api.post<DailyChallengeAttempt>(
      `/daily-challenges/attempts/${encodeURIComponent(attemptId)}/next`,
    );
    return data;
  },
};
