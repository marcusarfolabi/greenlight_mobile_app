"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "../../stores/use-auth-store";
import { getRoleHome } from "../../lib/auth-routing";

export function AuthRouteGuard() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const hydrated = useAuthStore((state) => state.hasHydrated);

  useEffect(() => {
    if (hydrated && user) {
      router.replace(getRoleHome(user.role));
    }
  }, [hydrated, router, user]);

  return null;
}
