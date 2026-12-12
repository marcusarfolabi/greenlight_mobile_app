export const ARENA_STORAGE_PREFIXES = [
  "joined_arena_",
  "player_avatar_style_",
  "player_lobby_track_",
];

export const ARENA_STORAGE_KEYS = [
  "active_arena_session",
  "current_access_code",
  "current_player_name",
  "arena_access_code",
  "player_name",
] as const;

export function clearArenaSessionStorage() {
  if (typeof window === "undefined") return;

  for (const storage of [window.localStorage, window.sessionStorage]) {
    const keys: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key) keys.push(key);
    }

    keys.forEach((key) => {
      if (
        ARENA_STORAGE_KEYS.includes(key as (typeof ARENA_STORAGE_KEYS)[number]) ||
        ARENA_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix)) ||
        key.includes("arena_session") ||
        key.includes("arena_access")
      ) {
        storage.removeItem(key);
      }
    });
  }
}
