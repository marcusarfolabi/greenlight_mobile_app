import axios from "axios";

export type ArenaSummary = {
  id: string;
  arena_name: string;
  is_public: boolean;
  category?: string | null;
  category_id?: number | null;
  category_name?: string | null;
  access_code: number;
  created_at: string;
  updated_at: string;
  ai_tokens_used: number;
  total_questions: number;
  total_players: number;
  payout_details_requested?: boolean;
  token_info?: {
    completion_rate?: number;
  };
};

export type ArenaQuestionType =
  | "multiple_choice"
  | "multiple_select"
  | "true_false"
  | "numeric"
  | "short_answer";

export type ArenaCreateQuestion = {
  prompt_text: string;
  time_limit_seconds: number;
  point_value: number;
  type: ArenaQuestionType;
  options: string[];
  correct_option_index: number | null;
  correct_answers: number[];
  correct_answer_string: string;
  explanation?: string | null;
  skill_tags?: string[];
  is_ai_generated: boolean;
};

export type ArenaQuestion = {
  id?: number;
  prompt_text: string;
  time_limit_seconds: number;
  point_value: number;
  type: ArenaQuestionType;
  options: string[];
  correct_option_index: number | null;
  correct_answers: number[];
  correct_answer_string: string | null;
  explanation?: string | null;
  skill_tags?: string[];
  status?: string;
  is_ai_generated?: boolean;
  ai_tokens_cost?: number;
};

export type ArenaCategory = {
  id: number;
  name: string;
  slug: string;
};

export type ArenaQuestionUploadPreview = {
  parsed_count: number;
  errors: string[];
  sample?: Array<{
    prompt_text: string;
    options?: string[];
    correct_option_index?: number | null;
    correct_answer?: string | number | null;
  }>;
  token_info?: {
    token_estimate: number;
    can_use: boolean;
    message?: string | null;
  };
};

export type ArenaPayoutDetailsConfig = {
  positions: string[];
  uses_arena_positions: boolean;
  payout_details_requested: boolean;
};

export type ArenaDetail = ArenaSummary & {
  questions?: ArenaQuestion[];
};

export type HostPlayer = {
  id: number;
  username: string;
  avatar?: string | null;
  arena_name?: string;
  arena_id?: string;
  score?: number;
  status?: string;
  attempt_date?: string;
  completed_at?: string;
  rank?: number;
  total_players?: number;
};

export type SubscriptionPlan = {
  id: number;
  name: string;
  plan_type: "free" | "standard" | "pro";
  description: string;
  price: number;
  currency: string;
  converted_price?: number | null;
  converted_currency?: string | null;
  interval: string;
  max_players: number | null;
  max_arenas: number | null;
  max_custom_themes: number | null;
  api_access: boolean;
  analytics: boolean;
  white_label: boolean;
  priority_support: boolean;
  ai_tokens: number;
  is_active: boolean;
  display_order: number;
};

export type OrganizationSubscription = {
  id: number;
  organization_id: number;
  plan_id: number;
  plan: SubscriptionPlan;
  status: string;
  started_at: string;
  current_period_end: string | null;
};

export type OrganizationSettings = {
  name: string;
  brand_color: string;
  show_leaderboard: boolean;
  show_final_podium: boolean;
  engagement_overlays: boolean;
  is_public: boolean;
  timer_enabled: boolean;
  waiting_lobby: boolean;
};

export type HostUserProfile = {
  [key: string]: unknown;
  id: number;
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
};

export type OrganizationProfile = {
  id: number;
  owner_id: number;
  name: string;
  industry: string;
  capped_tokens: number | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
};

export type HostUserProfileUpdate = Partial<
  Pick<HostUserProfile, "username" | "email" | "first_name" | "last_name" | "phone_number">
>;

export type SubscriptionPaymentIntent = {
  client_secret: string;
  payment_intent_id: string;
  amount: number;
  currency: string;
};

export type WalletTransaction = {
  id: number;
  amount: number;
  type: string;
  description: string | null;
  status: string;
  stripe_reference: string | null;
  created_at: string;
};

export type WalletSummary = {
  balance: number;
  total_spent: number;
  pending_withheld: number;
  currency: string;
  minor_unit_exponent: number;
  offset: number;
  limit: number;
  has_more: boolean;
  transactions: WalletTransaction[];
};

export type WalletTopUpIntent = SubscriptionPaymentIntent;

export type WalletTopUpConfirmation = {
  success: boolean;
  message: string;
  balance: number;
};

export type TokenUsageSummary = {
  total_tokens: number;
  used_tokens: number;
  remaining_tokens: number;
  plan_name: string;
  plan_type: string;
  has_tokens: boolean;
};

export type TokenPurchaseQuote = {
  token_amount: number;
  cost: number;
  currency: string;
};

export type TokenPurchaseResult = {
  success: boolean;
  message: string;
  tokens_purchased: number;
  total_tokens: number;
  wallet_balance_remaining: number;
  cost_charged: number;
  currency: string;
};

export type SubscriptionActivation = {
  access_token: string;
};

export type ArenaUsageRecord = {
  arena_id: string;
  arena_name: string;
  created_at: string;
  players_used: number;
  ai_tokens_used: number;
};

export type OrganizationUsageSummary = {
  plan_name: string | null;
  max_players: number | null;
  max_arenas: number | null;
  max_custom_themes: number | null;
  arenas_used: number;
  players_used: number;
  ai_tokens_limit: number | null;
  ai_tokens_used: number;
  ai_tokens_remaining: number | null;
  ai_period_start: string | null;
  custom_themes_used: number | null;
  custom_themes_tracked: boolean;
  arenas: ArenaUsageRecord[];
};

export type ArenaTokenUsageLog = {
  id: number;
  arena_id: string | null;
  arena_name: string | null;
  tokens_used: number;
  operation: string;
  details: string | null;
  created_at: string;
};

export type ArenaScoreboardEntry = {
  player_id: number;
  username: string | null;
  avatar?: string | null;
  total_score: number;
  answers_correct: number;
  answers_total: number;
  accuracy_percentage: number;
  rank: number | null;
  last_answered_at?: string | null;
};

export type ArenaSessionSummary = {
  session_id: string;
  status: "waiting" | "in_progress" | "completed";
  created_at: string;
  started_at: string | null;
  ended_at: string | null;
  participant_count: number;
  is_current: boolean;
};

export type ArenaSessionPlayer = {
  player_id: number;
  username: string;
  avatar: string | null;
  total_score: number;
  answers_correct: number;
  answers_total: number;
  rank: number | null;
  payout_eligible: boolean;
};

export type ArenaSessionDetail = ArenaSessionSummary & {
  participants: ArenaSessionPlayer[];
};

export type ArenaPayoutParticipant = {
  session_id: string;
  session_created_at: string;
  player_id: number;
  username: string;
  avatar: string | null;
  rank: number;
  total_score: number;
  payout_details: {
    account_holder_name: string;
    email: string;
    phone_number: string | null;
    bank_code: string | null;
    account_number: string | null;
    routing_number: string | null;
    payout_method: string;
  } | null;
};

export type ArenaLobby = {
  players: Array<{
    id: number | null;
    username: string | null;
    avatar?: string | null;
    joined_at?: string | null;
  }>;
  total_players: number;
  lobby_waiting_time: number;
  arena_name?: string | null;
  arena_access_code?: number | null;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.greenlightquiz.com/v1";

const api = axios.create({
  baseURL: API_BASE_URL,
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

let refreshPromise: Promise<string> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const originalRequest = error.config as
      | (typeof error.config & { _retry?: boolean })
      | undefined;

    if (status !== 401 || originalRequest?._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    try {
      if (!refreshPromise) {
        refreshPromise = (async () => {
          const stored = localStorage.getItem("auth-storage");
          if (!stored) throw new Error("Missing auth session");
          const parsed = JSON.parse(stored) as {
            state?: { accessToken?: string; refreshToken?: string };
          };
          const refreshToken = parsed.state?.refreshToken;
          if (!refreshToken) throw new Error("Missing refresh token");

          const refreshResponse = await axios.post(
            `${api.defaults.baseURL}/auth/refresh-token`,
            undefined,
            { headers: { Authorization: `Bearer ${refreshToken}` } },
          );
          const nextAccessToken = String(refreshResponse.data.access_token);
          parsed.state = { ...parsed.state, accessToken: nextAccessToken };
          localStorage.setItem("auth-storage", JSON.stringify(parsed));
          return nextAccessToken;
        })();
      }

      const accessToken = await refreshPromise;
      originalRequest.headers = {
        ...originalRequest.headers,
        Authorization: `Bearer ${accessToken}`,
      };
      return api(originalRequest);
    } catch {
      return Promise.reject(error);
    } finally {
      refreshPromise = null;
    }
  },
);

export const hostApi = {
  async listArenas(skip = 0, limit = 10) {
    const { data } = await api.get<ArenaSummary[]>("/arenas", { params: { skip, limit } });
    return data;
  },
  async getArena(arenaId: string) {
    const { data } = await api.get<ArenaDetail>(`/arenas/${arenaId}`);
    return data;
  },
  async deleteArena(arenaId: string) {
    await api.delete(`/arenas/${arenaId}`);
  },
  async createArena(payload: {
    arena_name: string;
    is_public: boolean;
    category: string;
    questions: ArenaCreateQuestion[];
  }) {
    const { data } = await api.post<ArenaDetail>("/arenas", payload);
    return data;
  },
  async listArenaCategories() {
    const { data } = await api.get<ArenaCategory[]>("/categories");
    return data;
  },
  async listPublicArenaCategories() {
    const { data } = await axios.get<ArenaCategory[]>("/categories", {
      baseURL: API_BASE_URL,
      timeout: 15000,
    });
    return data;
  },
  async generateArenaQuestions(payload: {
    subject: string;
    num_questions: number;
    difficulty: string;
    language: string;
  }) {
    const { data } = await api.post<ArenaQuestion[]>(
      "/arenas/generate/questions",
      payload,
      { timeout: 60_000 },
    );
    return data;
  },
  async previewArenaQuestions(formData: FormData) {
    const { data } = await api.post<ArenaQuestionUploadPreview>(
      "/arenas/questions/upload",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },
  async updateArena(arenaId: string, payload: Record<string, unknown>) {
    const { data } = await api.put<ArenaDetail>(`/arenas/${arenaId}`, payload);
    return data;
  },
  async listArenaPlayers(arenaId: string, offset = 0, limit = 100, search = "") {
    const { data } = await api.get<HostPlayer[]>(`/arenas/${arenaId}/players`, {
      params: { offset, limit, search: search || undefined },
    });
    return data;
  },
  async getArenaScoreboard(arenaId: string) {
    const { data } = await api.get<ArenaScoreboardEntry[]>(
      `/arenas/${arenaId}/scoreboard`,
    );
    return data;
  },
  async getArenaSessions(arenaId: string) {
    const { data } = await api.get<ArenaSessionSummary[]>(
      `/arenas/${arenaId}/sessions`,
    );
    return data;
  },
  async deleteArenaSessions(arenaId: string) {
    const { data } = await api.delete<{ deleted_sessions: number }>(
      `/arenas/${arenaId}/sessions`,
    );
    return data;
  },
  async getArenaSession(arenaId: string, sessionId: string) {
    const { data } = await api.get<ArenaSessionDetail>(
      `/arenas/${arenaId}/sessions/${sessionId}`,
    );
    return data;
  },
  async getArenaPayoutParticipants(arenaId: string) {
    const { data } = await api.get<ArenaPayoutParticipant[]>(
      `/arenas/${arenaId}/payout-participants`,
    );
    return data;
  },
  async getArenaPayoutDetailPositions(arenaId: string) {
    const { data } = await api.get<ArenaPayoutDetailsConfig>(
      `/arenas/${arenaId}/payout-detail-positions`,
    );
    return data;
  },
  async updateArenaPayoutDetailPositions(
    arenaId: string,
    positions: string[] | null,
  ) {
    const { data } = await api.put<ArenaPayoutDetailsConfig>(
      `/arenas/${arenaId}/payout-detail-positions`,
      { positions },
    );
    return data;
  },
  async getArenaLobby(accessCode: number) {
    const { data } = await api.get<ArenaLobby>(
      `/arenas/lobby/${encodeURIComponent(accessCode)}`,
    );
    return data;
  },
  async startArenaCountdown(arenaId: string, countdownSeconds = 30) {
    const { data } = await api.post<{
      message: string;
      arena_id: string;
      access_code: string;
      countdown_seconds: number;
      active_connections: number;
      started: boolean;
    }>(`/arenas/${arenaId}/start-countdown`, {
      countdown_seconds: countdownSeconds,
    });
    return data;
  },
  async listPlayers(offset = 0, limit = 10, search = "") {
    const { data } = await api.get<HostPlayer[]>("/arenas/organization/players", {
      params: { offset, limit, search: search || undefined },
    });
    return data;
  },
  async deletePlayer(playerId: number) {
    await api.delete(`/arenas/organization/players/${playerId}`);
  },
  async getProfile() {
    const { data } = await api.get<HostUserProfile>("/users/me");
    return data;
  },
  async updateProfile(payload: HostUserProfileUpdate) {
    const { data } = await api.put<HostUserProfile>("/users/me", payload);
    return data;
  },
  async getOrganizationProfile() {
    const { data } = await api.get<OrganizationProfile>("/organizations/profile");
    return data;
  },
  async updateOrganizationProfile(
    payload: Partial<Pick<OrganizationProfile, "name" | "industry">>,
  ) {
    const { data } = await api.put<OrganizationProfile>(
      "/organizations/profile",
      payload,
    );
    return data;
  },
  async getOrganizationSettings() {
    const { data } = await api.get<OrganizationSettings>("/organizations/settings");
    return data;
  },
  async updateOrganizationSettings(payload: Record<string, unknown>) {
    const { data } = await api.put<Record<string, unknown>>("/organizations/settings", payload);
    return data;
  },
  async getWallet(offset = 0, limit = 10) {
    const { data } = await api.get<WalletSummary>("/organizations/wallet", {
      params: { offset, limit },
    });
    return data;
  },
  async createWalletTopUp(amount: number) {
    const { data } = await api.post<WalletTopUpIntent>(
      "/organizations/wallet/top-up",
      { amount },
      { timeout: 60_000 },
    );
    return data;
  },
  async confirmWalletTopUp(paymentIntentId: string) {
    const { data } = await api.post<WalletTopUpConfirmation>(
      "/organizations/wallet/confirm-topup",
      { payment_intent_id: paymentIntentId },
    );
    return data;
  },
  async getTokenUsage() {
    const { data } = await api.get<TokenUsageSummary>("/arenas/tokens/usage");
    return data;
  },
  async getTokenPurchaseQuote(tokenAmount: number) {
    const { data } = await api.get<TokenPurchaseQuote>(
      "/subscriptions/buy-tokens/quote",
      { params: { token_amount: tokenAmount } },
    );
    return data;
  },
  async buyTokens(tokenAmount: number) {
    const { data } = await api.post<TokenPurchaseResult>(
      "/subscriptions/buy-tokens",
      { token_amount: tokenAmount },
    );
    return data;
  },
  async getSubscriptionPlans() {
    const { data } = await api.get<SubscriptionPlan[]>("/subscriptions/plans");
    return data;
  },
  async getOrganizationUsage(offset = 0, limit = 10) {
    const { data } = await api.get<OrganizationUsageSummary>(
      "/arenas/organization/usage",
      { params: { offset, limit } },
    );
    return data;
  },
  async getTokenUsageLogs(offset = 0, limit = 10) {
    const { data } = await api.get<ArenaTokenUsageLog[]>(
      "/arenas/tokens/usage/logs",
      { params: { offset, limit } },
    );
    return data;
  },
  async getCurrentSubscription() {
    try {
      const { data } = await api.get<OrganizationSubscription>(
        "/subscriptions/organization",
      );
      return data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },
  async subscribeToPlan(organizationId: number, planId: number) {
    const { data } = await api.post<SubscriptionActivation>("/subscriptions", {
      organization_id: organizationId,
      plan_id: planId,
      status: "active",
    });
    return data;
  },
  async createSubscriptionPaymentIntent(
    organizationId: number,
    planId: number,
  ) {
    const { data } = await api.post<SubscriptionPaymentIntent>(
      "/subscriptions/payment-intent",
      { organization_id: organizationId, plan_id: planId },
      { timeout: 60_000 },
    );
    return data;
  },
  async confirmSubscriptionPayment(
    organizationId: number,
    planId: number,
    paymentIntentId: string,
  ) {
    const { data } = await api.post<SubscriptionActivation>(
      "/subscriptions/confirm-payment",
      {
        organization_id: organizationId,
        plan_id: planId,
        payment_intent_id: paymentIntentId,
      },
    );
    return data;
  },
};
