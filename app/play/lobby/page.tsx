"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Crown, LogOut, RefreshCw, Share2, Volume2, VolumeX, Users } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  DICEBEAR_GAMY_STYLES,
  getAvatarUrl,
} from "../../lib/game-avatar";
import { clearArenaSessionStorage } from "../../lib/play";
import {
  buildLobbyWebSocketUrl,
  getLobbyInfo,
  leaveLobby,
  leaveLobbyBeacon,
  type LobbyPlayer,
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
  const [joinUrl, setJoinUrl] = useState(
    `https://greenlightquiz.com/play?access_code=${encodeURIComponent(pin)}`,
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const playerIdRef = useRef<string | null>(null);
  const previousPlayerCountRef = useRef(0);
  const joinSoundRef = useRef<HTMLAudioElement | null>(null);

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
  const cleanupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLeavingRef = useRef(false);

  const playJoinSound = useCallback(() => {
    if (!joinSoundRef.current) {
      joinSoundRef.current = new Audio("/audios/join.mp3");
    }
    joinSoundRef.current.volume = volume / 100;
    joinSoundRef.current.currentTime = 0;
    void joinSoundRef.current.play().catch(() => undefined);
  }, [volume]);

  useEffect(() => {
    const trackKey = `player_lobby_track_${queryName}`;
    let trackNumber = Number(localStorage.getItem(trackKey));
    if (!Number.isInteger(trackNumber) || trackNumber < 1 || trackNumber > 8) {
      const randomValue = new Uint32Array(1);
      crypto.getRandomValues(randomValue);
      trackNumber = (randomValue[0] % 8) + 1;
      localStorage.setItem(trackKey, String(trackNumber));
    }

    const audio = new Audio(`/audios/lobby${trackNumber}.mp3`);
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
      audioRef.current = null;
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
  }, [pin, getStoredPlayerId]);

  useEffect(() => {
    if (cleanupTimerRef.current) {
      clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }

    const handlePageHide = () => {
      if (isLeavingRef.current) return;
      const storedPlayerId = getStoredPlayerId();
      if (storedPlayerId) {
        leaveLobbyBeacon(pin, storedPlayerId);
      }
      clearArenaSessionStorage();
    };

    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handlePageHide);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handlePageHide);
      cleanupTimerRef.current = setTimeout(() => {
        if (
          !isLeavingRef.current &&
          getStoredPlayerId()
        ) {
          leaveLobbyBeacon(pin, getStoredPlayerId() as number | string);
        }
        clearArenaSessionStorage();
      }, 800);
    };
  }, [pin, getStoredPlayerId]);

  useEffect(() => {
    if (!pin) {
      router.replace("/play");
      return;
    }

    let mounted = true;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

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
        const info = await getLobbyInfo(pin);
        if (!mounted) return;
        const lobbyPlayers = mapPlayers(info.players || []);
        setPlayers(lobbyPlayers);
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
        console.error("Failed to load lobby", error);
        clearArenaSessionStorage();
        router.replace(`/play?access_code=${encodeURIComponent(pin)}`);
      }
    };

    const connect = () => {
      const socket = new WebSocket(buildLobbyWebSocketUrl(pin));
      wsRef.current = socket;

      socket.onopen = () => {
        const savedStyle = localStorage.getItem(
          `player_avatar_style_${queryName}`,
        );
        socket.send(
          JSON.stringify({
            type: "register_player",
            payload: { player_name: queryName },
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
            payload?: { players?: LobbyPlayer[] };
          };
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
                  `/play/start?access_code=${encodeURIComponent(pin)}&name=${encodeURIComponent(queryName)}`,
                );
              }
            }
          }
          if (message.type === "game_start") {
            router.replace(
              `/play/start?access_code=${encodeURIComponent(pin)}&name=${encodeURIComponent(queryName)}`,
            );
          }
        } catch (error) {
          console.error("Invalid lobby websocket message", error);
        }
      };

      socket.onclose = () => {
        if (mounted) {
          reconnectTimer = setTimeout(connect, 2000);
        }
      };
    };

    void loadLobby();
    connect();

    return () => {
      mounted = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [pin, queryName, router, playJoinSound]);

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
      audioRef.current = new Audio("/audios/lobby1.mp3");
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
    isLeavingRef.current = true;
    if (cleanupTimerRef.current) {
      clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }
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

      <div className="game-lobby__header">
        <div className="game-lobby__qr-code">
          <QRCodeSVG
            value={joinUrl}
            size={88}
            level="H"
            includeMargin
            title={`Scan to join arena ${pin}`}
          />
        </div>
        <div className="game-lobby__access">
          <strong>{pin || "----"}</strong>
          <p>Scan the QR or enter this code to join.</p>
        </div>
        <div className="game-lobby__header-actions"> 
          <button
            type="button"
            onClick={toggleLobbySound}
            aria-label={audioEnabled ? "Mute lobby sound" : "Play lobby sound"}
            title={audioEnabled ? "Mute lobby sound" : "Play lobby sound"}
          >
            {audioEnabled ? (
              <Volume2 size={16} aria-hidden="true" />
            ) : (
              <VolumeX size={16} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={shareJoinUrl}
            aria-label="Share game join link"
            title="Share join link"
          >
            <Share2 size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={exitLobby}
            aria-label="Log out of lobby"
            title="Log out"
          >
            <LogOut size={16} aria-hidden="true" />
          </button>
          <label className="game-lobby__volume" title={`Lobby volume ${volume}%`}>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              aria-label="Lobby sound volume"
            />
          </label>
        </div>
      </div>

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

        <div className="game-lobby__waiting">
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
            <strong>
              {countdownValue === null
                ? `Waiting for players${waitingDots}`
                : countdownValue > 0
                  ? `Starting in ${countdownValue}`
                  : "Starting now"}
            </strong>
            <p>
              {countdownValue === null
                ? "The host is getting the arena ready. You’re already in."
                : "Get ready. The arena is starting."}
            </p>
          </div>
        </div>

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
