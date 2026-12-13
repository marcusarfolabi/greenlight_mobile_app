"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Crown, RefreshCw, Users } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import GuestArenaHeader from "@/app/components/common/GuestArenaHeader";
import {
  DICEBEAR_GAMY_STYLES,
  getAvatarUrl,
} from "../../lib/game-avatar";
import { clearArenaSessionStorage } from "../../lib/play";
import {
  buildLobbyWebSocketUrl,
  getLobbyReconnectDelay,
  getLobbyInfo,
  leaveLobby,
  leaveLobbyBeacon,
  startLobbyHeartbeat,
  type LobbyPlayer,
  validateAccessCode,
} from "../../lib/play-api";

interface LobbyStatePlayer {
  id: string;
  name: string;
  avatar: string;
}

const PLAYER_CARD_COLORS = [
  "#22c55e",
  "#38bdf8",
  "#a78bfa",
  "#f97316",
  "#f43f5e",
  "#eab308",
  "#14b8a6",
  "#ec4899",
] as const;

function getStablePlayerColor(seed: string) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = seed.charCodeAt(index) + ((hash << 5) - hash);
  }
  return PLAYER_CARD_COLORS[Math.abs(hash) % PLAYER_CARD_COLORS.length];
}

function GameLobbyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const pin = searchParams.get("access_code") || "";
  const queryName = searchParams.get("name") || "Arena Player";

  const [players, setPlayers] = useState<LobbyStatePlayer[]>([]);
  const [avatarIndex, setAvatarIndex] = useState(() => {
    if (typeof window === "undefined") return 0;
    const savedStyle = localStorage.getItem(`player_avatar_style_${queryName}`);
    const savedIndex = DICEBEAR_GAMY_STYLES.indexOf(
      savedStyle as (typeof DICEBEAR_GAMY_STYLES)[number],
    );
    return savedIndex >= 0 ? savedIndex : 0;
  });
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [volume, setVolume] = useState(8);
  const [waitingDots, setWaitingDots] = useState(".");
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [lobbyLoadError, setLobbyLoadError] = useState("");
  const [lobbyRetryCount, setLobbyRetryCount] = useState(0);
  const [socketReady, setSocketReady] = useState(false);
  const [joinUrl, setJoinUrl] = useState(
    `https://greenlightquiz.com/play?access_code=${encodeURIComponent(pin)}`,
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const playerIdRef = useRef<string | null>(null);
  const previousPlayerCountRef = useRef(0);
  const joinSoundRef = useRef<HTMLAudioElement | null>(null);
  const stopHeartbeatRef = useRef<(() => void) | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const volumeRef = useRef(volume);

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  const getStoredPlayerId = useCallback(() => {
    if (playerIdRef.current) return playerIdRef.current;
    try {
      const stored = localStorage.getItem("active_arena_session");
      if (!stored) return null;
      const parsed = JSON.parse(stored) as { player_id?: number | string };
      return parsed.player_id ?? null;
    } catch {
      return null;
    }
  }, []);
  const playJoinSound = useCallback(() => {
    if (!joinSoundRef.current) {
      joinSoundRef.current = new Audio("/audios/join.mp3");
    }
    joinSoundRef.current.volume = volumeRef.current / 100;
    joinSoundRef.current.currentTime = 0;
    void joinSoundRef.current.play().catch(() => undefined);
  }, []);

  useEffect(() => {
    const trackKey = `player_lobby_track_${queryName}`;
    localStorage.setItem(trackKey, "7");

    const audio = new Audio("/audios/lobby7.mp3");
    audio.loop = true;
    audio.volume = 0.08;
    audioRef.current = audio;
    joinSoundRef.current = new Audio("/audios/join.mp3");
    joinSoundRef.current.volume = 0.08;

    audio.play()
      .then(() => setAudioEnabled(true))
      .catch(() => setAudioEnabled(false));

    return () => {
      audio.pause();
      joinSoundRef.current?.pause();
      audioRef.current = null;
      joinSoundRef.current = null;
    };
  }, [queryName]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
    if (joinSoundRef.current) {
      joinSoundRef.current.volume = volume / 100;
    }
  }, [volume]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setWaitingDots((current) => (current === "..." ? "." : `${current}.`));
    }, 650);

    return () => {
      window.clearInterval(interval);
      audioRef.current?.pause();
    };
  }, [queryName]);

  useEffect(() => {
    if (
      window.location.protocol.startsWith("http") &&
      window.location.hostname === "localhost"
    ) {
      queueMicrotask(() =>
        setJoinUrl(
          `${window.location.origin}/play?access_code=${encodeURIComponent(pin)}`,
        ),
      );
    }
  }, [pin]);

  useEffect(() => {
    if (!pin) {
      router.replace("/play");
      return;
    }

    let mounted = true;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    const requestController = new AbortController();

    const mapPlayers = (items: LobbyPlayer[]) =>
      items.map((player, index) => ({
        id: String(player.id ?? index),
        name: player.username || player.name || `Player ${index + 1}`,
        avatar:
          player.avatar ||
          DICEBEAR_GAMY_STYLES[index % DICEBEAR_GAMY_STYLES.length],
      }));

    const loadLobby = async () => {
      try {
        const savedStyle =
          localStorage.getItem(`player_avatar_style_${queryName}`) ||
          DICEBEAR_GAMY_STYLES[0];
        let guestPlayerToken: string | undefined;
        try {
          const activeSession = localStorage.getItem("active_arena_session");
          if (activeSession) {
            const parsed = JSON.parse(activeSession) as {
              guest_player_token?: string;
            };
            guestPlayerToken = parsed.guest_player_token;
          }
        } catch {
          guestPlayerToken = undefined;
        }
        const joined = await validateAccessCode(
          pin,
          queryName,
          savedStyle,
          requestController.signal,
          guestPlayerToken,
        );
        if (!mounted) return;
        playerIdRef.current = String(joined.player_id);
        localStorage.setItem(
          "active_arena_session",
          JSON.stringify({
            player_id: joined.player_id,
            guest_player_token: joined.guest_player_token,
            player_username: joined.player_username,
            arena_id: joined.arena_id,
            joined_at: Date.now(),
          }),
        );
        localStorage.setItem("current_access_code", pin);
        localStorage.setItem("current_player_name", joined.player_username);

        const info = await getLobbyInfo(pin, requestController.signal);
        if (!mounted) return;
        const lobbyPlayers = mapPlayers(info.players || []);
        setPlayers(lobbyPlayers);
        setLobbyLoadError("");
        previousPlayerCountRef.current = lobbyPlayers.length;
        const current = lobbyPlayers.find(
          (player) => player.name.toLowerCase() === queryName.toLowerCase(),
        );
        if (current) {
          playerIdRef.current = current.id;
          const savedStyle = localStorage.getItem(
            `player_avatar_style_${queryName}`,
          );
          const savedIndex = DICEBEAR_GAMY_STYLES.indexOf(
            (savedStyle || current.avatar) as (typeof DICEBEAR_GAMY_STYLES)[number],
          );
          setAvatarIndex(savedIndex >= 0 ? savedIndex : 0);
        }
      } catch (error) {
        if (!mounted || requestController.signal.aborted) return;
        console.error("Failed to load lobby", error);
        setLobbyLoadError(
          "Couldn't connect to the arena. Check your connection and try again.",
        );
      }
    };

    const connect = () => {
      if (!mounted || document.hidden) return;
      if (
        wsRef.current?.readyState === WebSocket.OPEN ||
        wsRef.current?.readyState === WebSocket.CONNECTING
      ) {
        return;
      }
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      const socket = new WebSocket(buildLobbyWebSocketUrl(pin));
      wsRef.current = socket;
      let stopHeartbeat: (() => void) | null = null;

      socket.onopen = () => {
        reconnectAttemptsRef.current = 0;
        if (wsRef.current === socket) setSocketReady(true);
        stopHeartbeat = startLobbyHeartbeat(socket);
        if (wsRef.current === socket) stopHeartbeatRef.current = stopHeartbeat;
        const savedStyle = localStorage.getItem(
          `player_avatar_style_${queryName}`,
        );
        socket.send(
          JSON.stringify({
            type: "register_player",
            payload: {
              player_name: queryName,
              player_id: getStoredPlayerId(),
            },
          }),
        );
        if (savedStyle && playerIdRef.current) {
          socket.send(
            JSON.stringify({
              type: "update_avatar",
              payload: {
                avatarStyle: savedStyle,
                player_id: playerIdRef.current,
              },
            }),
          );
        }
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as {
            type?: string;
            payload?: {
              players?: LobbyPlayer[];
              countdown?: number;
              is_active?: boolean;
              game_started?: boolean;
              scoreboard?: unknown[];
              player_id?: number;
              player_name?: string;
            };
          };
          const storedPlayerId = getStoredPlayerId();
          const matchesRemovedPlayer =
            storedPlayerId !== null
              ? Number(message.payload?.player_id) === Number(storedPlayerId)
              : message.payload?.player_name?.toLowerCase() ===
                queryName.toLowerCase();
          if (message.type === "player_removed" && matchesRemovedPlayer) {
            clearArenaSessionStorage();
            wsRef.current?.close();
            router.replace("/play");
            return;
          }
          if (message.type === "game_state_sync" && message.payload?.game_started) {
            router.replace(
              `/play/quiz?access_code=${encodeURIComponent(pin)}&name=${encodeURIComponent(queryName)}`,
            );
          }
          if (message.type === "lobby_update" && message.payload?.players) {
            const lobbyPlayers = mapPlayers(message.payload.players);
            if (lobbyPlayers.length > previousPlayerCountRef.current) {
              playJoinSound();
            }
            previousPlayerCountRef.current = lobbyPlayers.length;
            setPlayers(lobbyPlayers);
          }
          if (message.type === "countdown") {
            const countdown = Number(
              (message.payload as { countdown?: number } | undefined)?.countdown,
            );
            if (Number.isFinite(countdown)) {
              setCountdownValue(countdown);
              if (countdown === 0) {
                router.replace(
                  `/play/quiz?access_code=${encodeURIComponent(pin)}&name=${encodeURIComponent(queryName)}`,
                );
              }
            }
          }
          if (message.type === "game_start") {
            router.replace(
              `/play/quiz?access_code=${encodeURIComponent(pin)}&name=${encodeURIComponent(queryName)}`,
            );
          }
        } catch (error) {
          console.error("Invalid lobby websocket message", error);
        }
      };

      socket.onclose = () => {
        stopHeartbeat?.();
        stopHeartbeat = null;
        if (wsRef.current === socket) {
          setSocketReady(false);
          stopHeartbeatRef.current = null;
        }
        if (mounted && !reconnectTimer) {
          const delay = getLobbyReconnectDelay(reconnectAttemptsRef.current);
          reconnectAttemptsRef.current += 1;
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connect();
          }, delay);
        }
      };
    };

    void loadLobby();
    connect();
    const handleVisibility = () => {
      if (!document.hidden) connect();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      mounted = false;
      requestController.abort();
      stopHeartbeatRef.current?.();
      stopHeartbeatRef.current = null;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [pin, queryName, router, playJoinSound, getStoredPlayerId, lobbyRetryCount]);

  const changeAvatar = () => {
    const nextIndex = (avatarIndex + 1) % DICEBEAR_GAMY_STYLES.length;
    const nextStyle = DICEBEAR_GAMY_STYLES[nextIndex];
    setAvatarIndex(nextIndex);
    localStorage.setItem(`player_avatar_style_${queryName}`, nextStyle);

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: "update_avatar",
          payload: {
            avatarStyle: nextStyle,
            player_id: playerIdRef.current,
          },
        }),
      );
    }
  };

  const otherPlayers = players.filter(
    (player) => player.name.toLowerCase() !== queryName.toLowerCase(),
  );
  const avatarStyle = DICEBEAR_GAMY_STYLES[avatarIndex];

  const toggleLobbySound = async () => {
    if (!audioRef.current) {
      audioRef.current = new Audio("/audios/lobby7.mp3");
      audioRef.current.loop = true;
      audioRef.current.volume = volume / 100;
    }

    if (audioEnabled) {
      audioRef.current.pause();
      setAudioEnabled(false);
      return;
    }

    try {
      await audioRef.current.play();
      setAudioEnabled(true);
    } catch (error) {
      console.error("Lobby audio could not start", error);
    }
  };

  const shareJoinUrl = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Join my Greenlight Quiz arena",
          text: `Join with access code ${pin}`,
          url: joinUrl,
        });
      } else {
        await navigator.clipboard.writeText(joinUrl);
      }
    } catch {
      // User cancelled sharing or clipboard access was unavailable.
    }
  };

  const exitLobby = async () => {
    try {
      const storedPlayerId = getStoredPlayerId();
      if (storedPlayerId) {
        await leaveLobby(pin, storedPlayerId);
      }
    } catch (error) {
      console.error("Failed to leave lobby", error);
      const storedPlayerId = getStoredPlayerId();
      if (storedPlayerId) {
        leaveLobbyBeacon(pin, storedPlayerId);
      }
    } finally {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      wsRef.current?.close();
      clearArenaSessionStorage();
      router.replace("/");
    }
  };

  return (
    <main id="game-lobby" className="game-lobby">
      <div className="game-lobby__backdrop" aria-hidden="true">
        <span className="game-lobby__orb game-lobby__orb--one" />
        <span className="game-lobby__orb game-lobby__orb--two" />
        <span className="game-lobby__grid-light" />
        <span className="game-lobby__particles">
          {Array.from({ length: 12 }, (_, index) => (
            <i key={index} />
          ))}
        </span>
      </div>

      <GuestArenaHeader
        accessCode={pin}
        joinUrl={joinUrl}
        status={socketReady ? "Connected" : "Reconnecting"}
        connected={socketReady}
        soundEnabled={audioEnabled}
        soundLabel="lobby sound"
        logoutLabel="Log out of lobby"
        onToggleSound={toggleLobbySound}
        onShare={shareJoinUrl}
        onLogout={exitLobby}
        volume={volume}
        volumeLabel="Lobby sound volume"
        onVolumeChange={setVolume}
      />
      {!socketReady && (
        <div className="game-lobby__connection-retry" role="status">
          <span>Connection lost. We’ll keep trying to reconnect.</span>
          <button
            type="button"
            onClick={() => setLobbyRetryCount((current) => current + 1)}
          >
            Retry now
          </button>
        </div>
      )}

      <section className="game-lobby__players" aria-labelledby="lobby-title">
        <div className="game-lobby__title">
          <Users size={20} aria-hidden="true" />
          <h1 id="lobby-title">{players.length} Players Joined</h1>
        </div>

        <div className="game-lobby__grid">
          <motion.article
            className="game-lobby__player game-lobby__player--you"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.82, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }}
            transition={{
              opacity: { duration: 0.28 },
              scale: { type: "spring", stiffness: 260, damping: 18 },
              y: reduceMotion
                ? { duration: 0 }
                : { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
            }}
          >
            <span className="game-lobby__you">
              <Crown size={12} aria-hidden="true" />
              You
            </span>
            <div className="game-lobby__avatar">
              <Image
                src={getAvatarUrl(queryName, avatarStyle)}
                alt={`${queryName} avatar`}
                width={84}
                height={84}
                unoptimized
                loading="eager"
              />
              <button type="button" onClick={changeAvatar} aria-label="Change avatar">
                <RefreshCw size={14} aria-hidden="true" />
              </button>
            </div>
            <strong>{queryName}</strong>
          </motion.article>

          {otherPlayers.map((player, index) => (
            <motion.article
              className="game-lobby__player"
              key={player.id}
              style={
                {
                  "--player-card-color": getStablePlayerColor(
                    `${player.id}-${player.name}`,
                  ),
                } as React.CSSProperties
              }
              initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: reduceMotion ? 0 : index * 0.06 }}
            >
              <div className="game-lobby__avatar">
                <Image
                  src={getAvatarUrl(player.name, player.avatar)}
                  alt={`${player.name} avatar`}
                  width={84}
                  height={84}
                  unoptimized
                  loading="lazy"
                />
              </div>
              <strong>{player.name}</strong>
            </motion.article>
          ))}
        </div>

        <div
          className={`game-lobby__waiting${countdownValue !== null ? " game-lobby__waiting--countdown" : ""}`}
        >
          {countdownValue === null ? (
            <>
              <motion.div
                className="game-lobby__waiting-radar"
                animate={
                  reduceMotion
                    ? { opacity: 1 }
                    : { rotate: [0, 360], scale: [1, 1.04, 1] }
                }
                transition={{
                  rotate: {
                    duration: 3.2,
                    repeat: reduceMotion ? 0 : Infinity,
                    ease: "linear",
                  },
                  scale: {
                    duration: 1.6,
                    repeat: reduceMotion ? 0 : Infinity,
                    ease: "easeInOut",
                  },
                }}
                aria-hidden="true"
              >
                <span />
              </motion.div>
              <div>
                <strong>Waiting for players{waitingDots}</strong>
                <p>The host is getting the arena ready. You’re already in.</p>
              </div>
            </>
          ) : (
            <div className="game-lobby__countdown-stage">
              <motion.div
                className="game-lobby__countdown-avatar"
                animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
                transition={
                  reduceMotion
                    ? undefined
                    : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
                }
              >
                <Image
                  src={getAvatarUrl(queryName, avatarStyle)}
                  alt={`${queryName} avatar`}
                  width={112}
                  height={112}
                  unoptimized
                  loading="eager"
                />
              </motion.div>
              <div className="game-lobby__countdown-copy">
                <span>Get ready</span>
                <strong
                  key={countdownValue}
                  className={`game-lobby__countdown-number${reduceMotion ? " game-lobby__countdown-number--static" : ""}`}
                >
                  {countdownValue}
                </strong>
                <p>The arena is starting.</p>
              </div>
            </div>
          )}
        </div>
        {lobbyLoadError && (
          <div className="game-lobby__load-error" role="alert">
            <p>{lobbyLoadError}</p>
            <button
              type="button"
              onClick={() => setLobbyRetryCount((current) => current + 1)}
            >
              Retry
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default function GameLobbyPage() {
  return (
    <Suspense fallback={<main className="game-lobby" />}>
      <GameLobbyContent />
    </Suspense>
  );
}
