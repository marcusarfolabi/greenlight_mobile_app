import axios from "axios";

export interface LobbyPlayer {
  id: number | string;
  username?: string;
  name?: string;
  avatar?: string;
}

export interface LobbyInfo {
  arena_name: string;
  arena_access_code: number;
  lobby_waiting_time: number;
  players: LobbyPlayer[];
  total_players: number;
}

export interface AccessCodeResult {
  arena_id: string;
  arena_name: string;
  access_code: number;
  player_id: number;
  player_username: string;
  organization_id: number;
  total_players: number;
}

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8002/v1",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function validateAccessCode(
  accessCode: string,
  nickname: string,
  avatarStyle: string,
  signal?: AbortSignal,
) {
  const response = await api.post<AccessCodeResult>(
    "/arenas/validate-access-code",
    {
      access_code: accessCode,
      player_nickname: nickname,
      avatar_style: avatarStyle,
    },
    { signal },
  );
  return response.data;
}

export async function getLobbyInfo(accessCode: string, signal?: AbortSignal) {
  const response = await api.get<LobbyInfo>(
    `/arenas/lobby/${encodeURIComponent(accessCode)}`,
    { signal },
  );
  return response.data;
}

export async function leaveLobby(accessCode: string, playerId: number | string) {
  const response = await api.post<{
    removed: boolean;
    total_players: number;
  }>(
    `/arenas/lobby/${encodeURIComponent(accessCode)}/leave`,
    undefined,
    { params: { player_id: Number(playerId) } },
  );
  return response.data;
}

export function leaveLobbyBeacon(accessCode: string, playerId: number | string) {
  if (typeof navigator === "undefined" || !navigator.sendBeacon) return false;
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8002/v1";
  const url = `${apiUrl.replace(/\/$/, "")}/arenas/lobby/${encodeURIComponent(accessCode)}/leave`;
  const beaconUrl = `${url}?player_id=${encodeURIComponent(Number(playerId))}`;
  return navigator.sendBeacon(beaconUrl);
}

export function buildLobbyWebSocketUrl(accessCode: string) {
  const configuredApiUrl =
    process.env.NEXT_PUBLIC_API_URL ||
    (typeof window !== "undefined" && window.location.hostname !== "localhost"
      ? `https://${window.location.host}/v1`
      : "http://localhost:8002/v1");
  const apiUrl = new URL(configuredApiUrl);
  const protocol =
    apiUrl.protocol === "https:" || apiUrl.protocol === "wss:"
      ? "wss:"
      : "ws:";
  const apiPath = apiUrl.pathname.replace(/\/$/, "");
  return `${protocol}//${apiUrl.host}${apiPath}/arenas_websocket/ws/lobby/${encodeURIComponent(accessCode)}`;
}
