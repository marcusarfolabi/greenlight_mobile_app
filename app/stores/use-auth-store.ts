import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { AuthUser } from "../lib/auth-api";
import { logout as logoutRequest } from "../lib/auth-api";

interface AuthStore {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  hasHydrated: boolean;
  setAuth: (
    user: AuthUser,
    accessToken: string,
    refreshToken: string,
  ) => void;
  clearAuth: () => Promise<void>;
  setHasHydrated: (state: boolean) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      hasHydrated: false,
      setAuth: (user, accessToken, refreshToken) => {
        if (typeof document !== "undefined") {
          document.cookie = `auth_token=${accessToken}; path=/; max-age=21600; SameSite=Lax`;
          document.cookie = `auth_role=${encodeURIComponent(user.role)}; path=/; max-age=21600; SameSite=Lax`;
        }
        set({ user, accessToken, refreshToken });
      },
      clearAuth: async () => {
        try {
          await logoutRequest();
        } catch {
          // Local session cleanup must still complete if the API is offline.
        }
        if (typeof document !== "undefined") {
          document.cookie =
            "auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
          document.cookie =
            "auth_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
        }
        if (typeof window !== "undefined") {
          window.localStorage.clear();
          window.sessionStorage.clear();
        }
        set({ user: null, accessToken: null, refreshToken: null });
      },
      setHasHydrated: (state) => set({ hasHydrated: state }),
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    },
  ),
);
