"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Play, Share2, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { hostApi, type ArenaDetail, type ArenaLobby } from "@/app/lib/host-api";
import {
  buildLobbyWebSocketUrl,
  getLobbyReconnectDelay,
  startLobbyHeartbeat,
} from "@/app/lib/play-api";
import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";
import { ArenaPlayerAvatar } from "@/app/components/common/ArenaPlayerAvatar";
import { ArenaSelect } from "@/app/components/common/ArenaSelect";

function StartContent() {
  const router = useRouter();
  const arenaId = useSearchParams().get("arenaId") || "";
  const [arena, setArena] = useState<ArenaDetail | null>(null);
  const [lobby, setLobby] = useState<ArenaLobby | null>(null);
  const [joinUrl, setJoinUrl] = useState("");
  const [countdownSeconds, setCountdownSeconds] = useState(30);
  const [socketReady, setSocketReady] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopHeartbeatRef = useRef<(() => void) | null>(null);
  const reconnectAttemptsRef = useRef(0);
  useEffect(() => {
    if (!arenaId) return;
    hostApi.getArena(arenaId).then((data) => {
      setArena(data);
      return hostApi.getArenaLobby(data.access_code);
    }).then(setLobby).catch(() => undefined);
  }, [arenaId]);
  useEffect(() => {
    if (!arena?.access_code) return;
    reconnectAttemptsRef.current = 0;
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/play?access_code=${encodeURIComponent(arena.access_code)}`
        : `https://greenlightquiz.com/play?access_code=${encodeURIComponent(arena.access_code)}`;
    queueMicrotask(() => setJoinUrl(url));

    let mounted = true;
    const connect = () => {
      if (!mounted || document.hidden) return;
      if (
        socketRef.current?.readyState === WebSocket.OPEN ||
        socketRef.current?.readyState === WebSocket.CONNECTING
      ) {
        return;
      }
      if (reconnectRef.current) {
        clearTimeout(reconnectRef.current);
        reconnectRef.current = null;
      }
      const socket = new WebSocket(buildLobbyWebSocketUrl(String(arena.access_code)));
      socketRef.current = socket;
      let stopHeartbeat: (() => void) | null = null;
      socket.onopen = () => {
        reconnectAttemptsRef.current = 0;
        if (socketRef.current === socket) setSocketReady(true);
        stopHeartbeat = startLobbyHeartbeat(socket);
        if (socketRef.current === socket) stopHeartbeatRef.current = stopHeartbeat;
      };
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as {
            type?: string;
            payload?: ArenaLobby;
          };
          if (message.type === "lobby_update" && message.payload) {
            setLobby((current) => ({
              ...(current || {
                total_players: 0,
                lobby_waiting_time: 30,
                players: [],
              }),
              ...message.payload,
            }));
          }
        } catch {
          // Ignore malformed websocket events.
        }
      };
      socket.onclose = () => {
        stopHeartbeat?.();
        stopHeartbeat = null;
        if (socketRef.current === socket) {
          setSocketReady(false);
          stopHeartbeatRef.current = null;
        }
        if (mounted && !reconnectRef.current) {
          const delay = getLobbyReconnectDelay(reconnectAttemptsRef.current);
          reconnectAttemptsRef.current += 1;
          reconnectRef.current = setTimeout(() => {
            reconnectRef.current = null;
            connect();
          }, delay);
        }
      };
    };

    connect();
    const handleVisibility = () => {
      if (!document.hidden) {
        connect();
        hostApi.getArenaLobby(arena.access_code!).then(setLobby).catch(() => undefined);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      mounted = false;
      stopHeartbeatRef.current?.();
      stopHeartbeatRef.current = null;
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      socketRef.current?.close();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [arena, reconnectAttempt]);
  const startCountdown = async () => {
    try {
      await hostApi.startArenaCountdown(arenaId, countdownSeconds);
      router.replace(
        `/host/arenas/manage/control?arenaId=${encodeURIComponent(arenaId)}&countdown=${countdownSeconds}`,
      );
    } catch {
      // Keep the host on the lobby if the countdown could not start.
    }
  };
  const shareJoinUrl = async () => {
    if (!joinUrl) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Join ${arena?.arena_name || "the arena"}`,
          text: `Join with access code ${arena?.access_code}`,
          url: joinUrl,
        });
      } else {
        await navigator.clipboard.writeText(joinUrl);
      }
    } catch {
      // Sharing was cancelled or unavailable.
    }
  };

  const formatJoinTime = (joinedAt?: string | null) => {
    if (!joinedAt) return "Just joined";
    const date = new Date(joinedAt);
    if (Number.isNaN(date.getTime())) return "Just joined";

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dayDifference = Math.round(
      (startOfToday.getTime() - startOfDate.getTime()) / 86400000,
    );
    const time = date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

    if (dayDifference === 0) return `Today · ${time}`;
    if (dayDifference === 1) return `Yesterday · ${time}`;
    if (dayDifference > 1 && dayDifference < 7) {
      const weekday = date.toLocaleDateString([], { weekday: "short" });
      return `${weekday} · ${time}`;
    }

    const day = date.getDate();
    const month = date.toLocaleDateString([], { month: "short" });
    const year = date.getFullYear();
    return `${day}${day === 11 || day === 12 || day === 13 ? "th" : day % 10 === 1 ? "st" : day % 10 === 2 ? "nd" : day % 10 === 3 ? "rd" : "th"} ${month} ${year} · ${time}`;
  };

  return (
    <main id={`arena-start-${arenaId}`} className="host-page">
      <ArenaBackButton arenaId={arenaId} />
      <header id="arena-start-header" className="host-page__header">
        <div><h1>{arena?.arena_name || "Start arena"}</h1><p>Open the lobby and wait for participants.</p></div>
      </header>
      {!socketReady && arena && (
        <div className="arena-lobby-connection-retry" role="status">
          <span>Lobby connection lost. We’ll keep trying.</span>
          <button
            type="button"
            className="host-primary-button"
            onClick={() => setReconnectAttempt((attempt) => attempt + 1)}
          >
            Retry connection
          </button>
        </div>
      )}

      <section id="arena-start-lobby" className="arena-lobby-grid">
        <article className="arena-lobby-qr">
          <div className="arena-lobby-qr__code">
            {joinUrl ? <QRCodeSVG value={joinUrl} size={184} level="M" marginSize={1} /> : <div className="arena-lobby-qr__loading" />}
          </div>
          <div className="arena-lobby-qr__body">
            <span>Lobby access</span>
            <strong>{arena ? `#${arena.access_code}` : "• • • •"}</strong>
            <button type="button" className="arena-lobby-qr__share" onClick={shareJoinUrl} disabled={!joinUrl}>
              <Share2 /> Share invite
            </button>
          </div>
        </article>

        <article className="arena-lobby-participants">
          <div className="arena-lobby-participants__header">
            <div><span>Waiting room</span><h2>Participants</h2></div>
            <span className="arena-lobby-participants__count"><Users /> {lobby?.total_players ?? 0}</span>
          </div>
          {lobby?.players?.length ? (
            <div className="arena-lobby-participants__list">
              {lobby.players.map((player, index) => (
                <article className="arena-lobby-player" key={player.id ?? `${player.username}-${index}`}>
                  <ArenaPlayerAvatar
                    className="arena-lobby-player__avatar"
                    name={player.username}
                    avatar={player.avatar}
                  />
                  <div>
                    <strong>{player.username || `Player ${index + 1}`}</strong>
                    <small>Joined {formatJoinTime(player.joined_at)}</small>
                  </div>
                  <span className="arena-lobby-player__live" aria-label="Live" />
                </article>
              ))}
            </div>
          ) : (
            <div className="arena-lobby-participants__empty">
              <Users />
              <strong>Waiting for players</strong>
              <p>Share the QR code or lobby PIN to let players join.</p>
            </div>
          )}
        </article>
      </section>

      <div className="arena-lobby-actions">
        <div className="arena-lobby-countdown">
          <ArenaSelect
            label="Countdown"
            name="countdown_seconds"
            value={String(countdownSeconds)}
            onChange={(value) => setCountdownSeconds(Number(value))}
            options={Array.from({ length: 12 }, (_, index) => {
              const seconds = (index + 1) * 5;
              return { value: String(seconds), label: `${seconds}s` };
            })}
          />
          <button type="button" className="host-primary-button" onClick={startCountdown}><Play /> Start countdown </button>
        </div>
      </div>
    </main>
  );
}
export default function StartPage() { return <Suspense fallback={<main className="host-page" />}><StartContent /></Suspense>; }
