import axios from "axios";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: "user" | "host" | "superadmin";
  organization_id?: number;
  org_id?: number | null;
  hasOrg: boolean;
  hasSub?: boolean;
  is_active: boolean;
  owned_organization?: string;
  phone_number?: string | null;
  avatar?: string | null;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  reset_token: string;
  user: AuthUser;
  hasOrg: boolean;
}

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "https://api.greenlightquiz.com/v1",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("auth-storage");
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as {
          state?: { accessToken?: string };
        };
        if (parsed.state?.accessToken) {
          config.headers.Authorization = `Bearer ${parsed.state.accessToken}`;
        }
      } catch {
        // Ignore invalid local auth state.
      }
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
    const requestUrl = originalRequest?.url || "";

    if (
      status !== 401 ||
      originalRequest?._retry ||
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register")
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = (async () => {
          const stored = localStorage.getItem("auth-storage");
          if (!stored) throw new Error("Missing auth session");
          const parsed = JSON.parse(stored) as {
            state?: {
              accessToken?: string;
              refreshToken?: string;
              [key: string]: unknown;
            };
          };
          const refreshToken = parsed.state?.refreshToken;
          if (!refreshToken) throw new Error("Missing refresh token");

          const response = await api.post<{ access_token: string }>(
            "/auth/refresh-token",
            undefined,
            {
              headers: { Authorization: `Bearer ${refreshToken}` },
              _retry: true,
            } as never,
          );

          const nextAccessToken = response.data.access_token;
          parsed.state = {
            ...parsed.state,
            accessToken: nextAccessToken,
          };
          localStorage.setItem("auth-storage", JSON.stringify(parsed));
          if (typeof document !== "undefined") {
            document.cookie =
              `auth_token=${nextAccessToken}; path=/; max-age=21600; SameSite=Lax`;
          }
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
      localStorage.removeItem("auth-storage");
      if (typeof document !== "undefined") {
        document.cookie =
          "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
      }
      return Promise.reject(error);
    } finally {
      refreshPromise = null;
    }
  },
);

export async function login(username: string, password: string) {
  const body = new URLSearchParams();
  body.set("username", username);
  body.set("password", password);
  const response = await api.post<AuthResponse>("/auth/login", body, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return response.data;
}

export async function logout() {
  const response = await api.post<{ detail: string; removed_player_entries: number }>(
    "/auth/logout",
  );
  return response.data;
}

export async function register(payload: {
  email: string;
  password: string;
  username: string;
  role: "user" | "host";
  accepted_terms: boolean;
  phone_number?: string;
  organization_name?: string;
  industry?: string;
}) {
  const response = await api.post<{ detail: string; user_id: number }>(
    "/auth/register",
    payload,
  );
  return response.data;
}

export async function resendOtp(email: string) {
  const response = await api.post<{ detail: string }>("/auth/resend-otp", {
    email,
  });
  return response.data;
}

export async function verifyOtp(email: string, otp: string) {
  const response = await api.post<{
    message: string;
    reset_token: string;
  }>("/auth/verify-otp", { email, otp });
  return response.data;
}

export async function forgotPassword(email: string) {
  const response = await api.post<{ detail: string }>(
    "/auth/forgot-password",
    { email },
  );
  return response.data;
}

export async function resetPassword(token: string, newPassword: string) {
  const response = await api.post<{ detail: string }>(
    "/auth/reset-password",
    {
      token,
      new_password: newPassword,
    },
  );
  return response.data;
}

export async function googleLogin(
  credential: string,
  role: "user" | "host" = "user",
  phoneNumber?: string,
  countryIso?: string,
) {
  const response = await api.post<AuthResponse>("/auth/google", {
    token: credential,
    role,
    phone_number: phoneNumber,
    country_iso: countryIso,
  });
  return response.data;
}

export async function appleLogin(
  idToken: string,
  role: "user" | "host" = "user",
) {
  const response = await api.post<AuthResponse>("/auth/apple", {
    token: idToken,
    role,
  });
  return response.data;
}

export async function linkedInLogin(
  code: string,
  role: "user" | "host" = "user",
  phoneNumber?: string,
  countryIso?: string,
) {
  const response = await api.post<AuthResponse>("/auth/linkedin", {
    code,
    role,
    phone_number: phoneNumber,
    country_iso: countryIso,
  });
  return response.data;
}
