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
};
