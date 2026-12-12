import type { AuthUser } from "./auth-api";

export function getRoleHome(role: AuthUser["role"] | null | undefined) {
  if (role === "host") return "/dashboard";
  if (role === "superadmin") return "/admin";
  return "/player";
}

export function isRoleAllowed(
  role: AuthUser["role"] | null | undefined,
  group: "player" | "host" | "admin",
) {
  if (group === "host") return role === "host";
  if (group === "admin") return role === "superadmin";
  return role === "user";
}
