import type { AuthUser } from "./auth-api";

export function getRoleHome(role: AuthUser["role"] | null | undefined) {
  if (role === "host") return "/host";
  if (role === "superadmin") return "/admin";
  return "/player";
}

export function getPostLoginPath(
  role: AuthUser["role"] | null | undefined,
  requestedPath: string | null,
) {
  if (
    role === "user" &&
    (requestedPath?.startsWith("/player/") ||
      requestedPath?.startsWith("/practice/")) &&
    !requestedPath.startsWith("//")
  ) {
    return requestedPath;
  }
  return getRoleHome(role);
}

export function isRoleAllowed(
  role: AuthUser["role"] | null | undefined,
  group: "player" | "host" | "admin",
) {
  if (group === "host") return role === "host";
  if (group === "admin") return role === "superadmin";
  return role === "user";
}
