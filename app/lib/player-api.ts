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
};
