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
  guest_player_token?: string | null;
  player_username: string;
  organization_id: number;
  total_players: number;
}

export interface PlayerBankingDetails {
  account_holder_name: string;
  email: string;
  phone_number: string;
  routing_number: string;
  account_number: string;
  bank_code: string;
  payout_method: "bank_transfer";
}

export interface SoloArena {
  arena_id: string;
  arena_name: string;
  questions: Array<{
    id: number;
    prompt_text: string;
    time_limit_seconds: number;
    point_value: number;
    options: string[];
    correct_option_index: number;
    explanation?: string | null;
    skill_tags?: string[];
  }>;
}

const LOBBY_HEARTBEAT_INTERVAL_MS = 20_000;
const LOBBY_HEARTBEAT_TIMEOUT_MS = 65_000;

export function getLobbyReconnectDelay(attempt: number) {
  return Math.min(2_000 * 2 ** Math.min(attempt, 4), 30_000);
}

export function startLobbyHeartbeat(socket: WebSocket) {
  let lastAcknowledgedAt = Date.now();
  const handleMessage = (event: MessageEvent<string>) => {
    try {
      const message = JSON.parse(event.data) as { type?: string };
      if (message.type === "heartbeat_ack") {
        lastAcknowledgedAt = Date.now();
      }
    } catch {
      // Other WebSocket messages are handled by the page.
    }
  };

  const heartbeatTimer = window.setInterval(() => {
    if (socket.readyState !== WebSocket.OPEN) return;
    if (Date.now() - lastAcknowledgedAt >= LOBBY_HEARTBEAT_TIMEOUT_MS) {
      socket.close(4000, "Heartbeat timed out");
      return;
    }
    try {
      socket.send(JSON.stringify({ type: "heartbeat" }));
    } catch {
      socket.close(4000, "Heartbeat send failed");
    }
  }, LOBBY_HEARTBEAT_INTERVAL_MS);

  socket.addEventListener("message", handleMessage);
  return () => {
    window.clearInterval(heartbeatTimer);
    socket.removeEventListener("message", handleMessage);
  };
}

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "https://api.greenlightquiz.com/v1",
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
  guestPlayerToken?: string,
) {
  const response = await api.post<AccessCodeResult>(
    "/arenas/validate-access-code",
    {
      access_code: accessCode,
      player_nickname: nickname,
      avatar_style: avatarStyle,
      guest_player_token: guestPlayerToken,
    },
    { signal },
  );
  return response.data;
}

export async function getArenaAccessCodeVisibility(
  accessCode: string,
  signal?: AbortSignal,
) {
  const response = await api.get<{ is_public: boolean }>(
    `/arenas/access-code/${encodeURIComponent(accessCode)}/visibility`,
    { signal },
  );
  return response.data;
}

export async function saveGuestPlayerBankingDetails(
  playerId: number | string,
  guestPlayerToken: string,
  details: PlayerBankingDetails,
) {
  const response = await api.post(
    `/arenas/players/${encodeURIComponent(playerId)}/banking/guest`,
    details,
    { headers: { "X-Guest-Player-Token": guestPlayerToken } },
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

export async function getPublicSoloArena(
  accessCode: string,
  signal?: AbortSignal,
) {
  const response = await api.get<SoloArena>(
    `/arenas/public/access-code/${encodeURIComponent(accessCode)}/solo`,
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
    process.env.NEXT_PUBLIC_API_URL || "https://api.greenlightquiz.com/v1";
  const url = `${apiUrl.replace(/\/$/, "")}/arenas/lobby/${encodeURIComponent(accessCode)}/leave`;
  const beaconUrl = `${url}?player_id=${encodeURIComponent(Number(playerId))}`;
  return navigator.sendBeacon(beaconUrl);
}

export function buildLobbyWebSocketUrl(accessCode: string) {
  const configuredApiUrl =
    process.env.NEXT_PUBLIC_API_URL ||
    (typeof window !== "undefined" && window.location.hostname !== "localhost"
      ? `https://${window.location.host}/v1`
      : "https://api.greenlightquiz.com/v1");
  const apiUrl = new URL(configuredApiUrl);
  const protocol =
    apiUrl.protocol === "https:" || apiUrl.protocol === "wss:"
      ? "wss:"
      : "ws:";
  const apiPath = apiUrl.pathname.replace(/\/$/, "");
  return `${protocol}//${apiUrl.host}${apiPath}/arenas_websocket/ws/lobby/${encodeURIComponent(accessCode)}`;
}
