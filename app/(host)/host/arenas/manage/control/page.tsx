"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Trophy,
  Users,
  Trash2,
} from "lucide-react";
import { hostApi, type ArenaDetail, type ArenaLobby } from "@/app/lib/host-api";
import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";
import {
  ArenaFinalPodium,
  type ArenaFinalResultRow,
} from "@/app/components/common/ArenaFinalPodium";
import { ArenaPlayerAvatar } from "@/app/components/common/ArenaPlayerAvatar";
import {
  buildLobbyWebSocketUrl,
  getLobbyReconnectDelay,
  leaveLobby,
  startLobbyHeartbeat,
} from "@/app/lib/play-api";
import { ConfirmModal } from "@/app/components/common/ConfirmModal";

type ControlScoreboardRow = {
  player_id: number;
  username: string | null;
  avatar?: string | null;
  total_score: number;
  answers_total: number;
  time_taken: number | null;
  answered: boolean;
  is_correct: boolean;
  rank: number | null;
  payout_eligible?: boolean;
};

type ControlQuestion = NonNullable<ArenaDetail["questions"]>[number];
type ArenaFinalResult = {
  scoreboard: ArenaFinalResultRow[];
  payout_details_requested: boolean;
};

function rankControlScoreboard(rows: ControlScoreboardRow[]) {
  return [...rows]
    .sort(
      (a, b) =>
        b.total_score - a.total_score ||
        (a.time_taken ?? Number.POSITIVE_INFINITY) -
          (b.time_taken ?? Number.POSITIVE_INFINITY),
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
}

function ControlContent() {
  const searchParams = useSearchParams();
  const arenaId = searchParams.get("arenaId") || "";
  const [arena, setArena] = useState<ArenaDetail | null>(null);
  const [lobby, setLobby] = useState<ArenaLobby | null>(null);
  const [countdownRemaining, setCountdownRemaining] = useState(
    Number(searchParams.get("countdown") || 0),
  );
  const [questionIndex, setQuestionIndex] = useState(0);
  const [showingQuestion, setShowingQuestion] = useState(false);
  const [questionTimeRemaining, setQuestionTimeRemaining] = useState(0);
  const [socketReady, setSocketReady] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [allAnswered, setAllAnswered] = useState(false);
  const [scoreboard, setScoreboard] = useState<ControlScoreboardRow[]>([]);
  const [finalResults, setFinalResults] = useState<ArenaFinalResult | null>(
    null,
  );
  const [endArenaConfirmOpen, setEndArenaConfirmOpen] = useState(false);
  const [endingArena, setEndingArena] = useState(false);
  const [endArenaError, setEndArenaError] = useState("");
  const [hostAuthorized, setHostAuthorized] = useState(false);
  const [removingPlayerId, setRemovingPlayerId] = useState<number | null>(null);
  const [removeTarget, setRemoveTarget] = useState<{
    playerId: number;
    playerName: string | null;
  } | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopHeartbeatRef = useRef<(() => void) | null>(null);
  const reconnectAttemptsRef = useRef(0);
  useEffect(() => {
    if (!arenaId) return;
    Promise.all([
      hostApi.getArena(arenaId),
      hostApi.getArenaScoreboard(arenaId).catch(() => []),
    ])
      .then(([data, rows]) => {
        setArena(data);
        setScoreboard(
          rankControlScoreboard(
            rows.map((row) => ({
              player_id: row.player_id,
              username: row.username,
              avatar: row.avatar,
              total_score: row.total_score,
              answers_total: row.answers_total,
              time_taken: null,
              answered: false,
              is_correct: false,
              rank: row.rank,
            })),
          ),
        );
        return hostApi.getArenaLobby(data.access_code);
      })
      .then(setLobby)
      .catch(() => undefined);
  }, [arenaId]);

  useEffect(() => {
    if (countdownRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setCountdownRemaining((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdownRemaining]);

  useEffect(() => {
    if (!showingQuestion || questionTimeRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setQuestionTimeRemaining((current) => {
        const next = Math.max(0, current - 1);
        if (next === 0) {
          window.clearInterval(timer);
          setShowingQuestion(false);
          if (socketRef.current?.readyState === WebSocket.OPEN) {
            socketRef.current.send(
              JSON.stringify({
                type: "question_timeout",
                payload: {},
              }),
            );
          }
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [showingQuestion, questionTimeRemaining]);

  useEffect(() => {
    if (!arena?.access_code) return;
    reconnectAttemptsRef.current = 0;
    let mounted = true;
    const refreshLobby = () => {
      hostApi
        .getArenaLobby(arena.access_code!)
        .then(setLobby)
        .catch(() => undefined);
    };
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
      setHostAuthorized(false);
      const socket = new WebSocket(
        buildLobbyWebSocketUrl(String(arena.access_code)),
      );
      socketRef.current = socket;
      let stopHeartbeat: (() => void) | null = null;
      socket.onopen = () => {
        reconnectAttemptsRef.current = 0;
        if (socketRef.current === socket) setSocketReady(true);
        stopHeartbeat = startLobbyHeartbeat(socket);
        if (socketRef.current === socket) stopHeartbeatRef.current = stopHeartbeat;
        let accessToken = "";
        try {
          const stored = JSON.parse(localStorage.getItem("auth-storage") || "{}");
          const candidate = stored?.state?.accessToken;
          if (typeof candidate === "string") accessToken = candidate;
        } catch {
          accessToken = "";
        }
        socket.send(
          JSON.stringify({
            type: "register_host",
            payload: { access_token: accessToken },
          }),
        );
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
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as {
            type?: string;
            payload?: ArenaLobby & {
              countdown?: number;
              question_index?: number;
              current_question?: ControlQuestion;
              time_remaining?: number;
              question?: ControlQuestion;
              scoreboard?: Array<{
                player_id: number;
                username: string | null;
                avatar?: string | null;
                total_score: number;
                answers_correct?: number;
                answers_total?: number;
                accuracy_percentage?: number;
                rank: number | null;
                payout_eligible?: boolean;
              }>;
              payout_details_requested?: boolean;
              detail?: string;
              player_name?: string;
              answers_total?: number;
              time_taken?: number;
              points_earned?: number;
              is_correct?: boolean;
            };
          };
          if (message.type === "host_registered") setHostAuthorized(true);
          if (message.type === "host_registration_failed") {
            setHostAuthorized(false);
            setEndArenaError(
              message.payload?.detail || "Host authorization failed.",
            );
          }
          if (message.type === "arena_end_failed") {
            setEndingArena(false);
            setEndArenaError(
              message.payload?.detail || "Could not end the arena.",
            );
          }
          if (
            message.type === "arena_concluded" &&
            message.payload?.scoreboard
          ) {
            mounted = false;
            stopHeartbeat?.();
            stopHeartbeat = null;
            stopHeartbeatRef.current = null;
            if (reconnectRef.current) {
              clearTimeout(reconnectRef.current);
              reconnectRef.current = null;
            }
            setFinalResults({
              scoreboard: message.payload.scoreboard,
              payout_details_requested: Boolean(
                message.payload.payout_details_requested,
              ),
            });
            setEndingArena(false);
            setEndArenaConfirmOpen(false);
            setShowingQuestion(false);
            setQuestionTimeRemaining(0);
            setSocketReady(false);
            socket.close(1000, "Arena concluded");
            return;
          }
          if (message.type === "lobby_update" && message.payload) {
            setLobby(message.payload);
            setScoreboard((current) => {
              const players = message.payload?.players || [];
              const merged = players.map((player) => {
                const existing = current.find(
                  (row) =>
                    row.player_id === player.id ||
                    row.username === player.username,
                );
                return {
                  player_id: player.id ?? existing?.player_id ?? 0,
                  username: player.username,
                  avatar: player.avatar ?? existing?.avatar ?? null,
                  total_score: existing?.total_score ?? 0,
                  answers_total: existing?.answers_total ?? 0,
                  time_taken: existing?.time_taken ?? null,
                  answered: existing?.answered ?? false,
                  is_correct: existing?.is_correct ?? false,
                  rank: existing?.rank ?? null,
                };
              });
              return merged;
            });
          }
          if (message.type === "countdown") {
            const remaining = Number(message.payload?.countdown);
            if (Number.isFinite(remaining)) setCountdownRemaining(remaining);
          }
          if (message.type === "game_start") setCountdownRemaining(0);
          if (message.type === "game_state_sync") {
            if (message.payload?.current_question) {
              const index = Number(message.payload.question_index || 0);
              setQuestionIndex(index);
              setShowingQuestion(true);
              setQuestionTimeRemaining(
                Number(message.payload.time_remaining || 0),
              );
            }
          }
          if (message.type === "question_display") {
            const question = message.payload?.question;
            if (question) {
              setQuestionIndex(Number(message.payload?.question_index || 0));
              setShowingQuestion(true);
              setQuestionTimeRemaining(
                Number(question.time_limit_seconds || 30),
              );
            }
          }
          if (message.type === "hide_question") {
            setShowingQuestion(false);
            setQuestionTimeRemaining(0);
          }
          if (message.type === "all_players_answered") {
            setAllAnswered(true);
            setScoreboard((current) =>
              rankControlScoreboard(
                (message.payload?.scoreboard || []).map((row) => {
                  const existing = current.find(
                    (entry) =>
                      entry.player_id === row.player_id ||
                      entry.username === row.username,
                  );
                  return {
                    ...existing,
                    player_id: row.player_id,
                    username: row.username,
                    avatar: row.avatar ?? existing?.avatar ?? null,
                    total_score: row.total_score,
                    answers_total:
                      row.answers_total ?? existing?.answers_total ?? 0,
                    time_taken: existing?.time_taken ?? null,
                    answered: true,
                    is_correct: existing?.is_correct ?? false,
                    rank: row.rank,
                  };
                }),
              ),
            );
          }
          if (message.type === "scoreboard_update") {
            setScoreboard((current) =>
              rankControlScoreboard(
                (message.payload?.scoreboard || []).map((row) => {
                  const existing = current.find(
                    (entry) =>
                      entry.player_id === row.player_id ||
                      entry.username === row.username,
                  );
                  return {
                    ...existing,
                    player_id: row.player_id,
                    username: row.username,
                    avatar: row.avatar ?? existing?.avatar ?? null,
                    total_score: row.total_score,
                    answers_total:
                      row.answers_total ?? existing?.answers_total ?? 0,
                    time_taken: existing?.time_taken ?? null,
                    answered: existing?.answered ?? false,
                    is_correct: existing?.is_correct ?? false,
                    rank: row.rank,
                  };
                }),
              ),
            );
          }
          if (message.type === "player_score_update") {
            const playerName = message.payload?.player_name;
            if (!playerName) return;
            setAllAnswered(false);
            setScoreboard((current) => {
              const next = [...current];
              const index = next.findIndex(
                (row) => row.username === playerName,
              );
              const points = Number(message.payload?.points_earned || 0);
              const timeTaken = Number(message.payload?.time_taken || 0);
              if (index >= 0) {
                next[index] = {
                  ...next[index],
                  total_score: next[index].total_score + points,
                  time_taken: timeTaken,
                  answered: true,
                  is_correct: Boolean(message.payload?.is_correct),
                  answers_total:
                    message.payload?.answers_total ??
                    next[index].answers_total + (next[index].answered ? 0 : 1),
                };
              } else {
                next.push({
                  player_id: 0,
                  username: playerName,
                  total_score: points,
                  answers_total: message.payload?.answers_total ?? 1,
                  time_taken: timeTaken,
                  answered: true,
                  is_correct: Boolean(message.payload?.is_correct),
                  rank: null,
                });
              }
              return rankControlScoreboard(next);
            });
          }
        } catch {
          // Ignore malformed websocket events.
        }
      };
    };

    refreshLobby();
    connect();

    const handleVisibility = () => {
      if (!document.hidden) {
        refreshLobby();
        connect();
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

  const broadcastQuestion = (index: number) => {
    const question = arena?.questions?.[index];
    if (
      !question ||
      countdownRemaining > 0 ||
      socketRef.current?.readyState !== WebSocket.OPEN
    )
      return false;
    socketRef.current.send(
      JSON.stringify({
        type: "question_display",
        payload: {
          question_index: index,
          question,
          total_questions: arena?.questions?.length || 0,
        },
      }),
    );
    return true;
  };

  const showQuestion = () => {
    if (!arena?.questions?.length) return;
    setAllAnswered(false);
    setQuestionTimeRemaining(
      arena.questions[questionIndex]?.time_limit_seconds || 30,
    );
    setScoreboard((current) =>
      current.map((row) => ({
        ...row,
        time_taken: null,
        answered: false,
        is_correct: false,
      })),
    );
    if (broadcastQuestion(questionIndex)) setShowingQuestion(true);
  };

  const nextQuestion = () => {
    if (!arena?.questions?.length) return;
    const nextIndex = Math.min(questionIndex + 1, arena.questions.length - 1);
    if (nextIndex === questionIndex) return;
    setAllAnswered(false);
    setScoreboard((current) =>
      current.map((row) => ({
        ...row,
        time_taken: null,
        answered: false,
        is_correct: false,
      })),
    );
    setQuestionIndex(nextIndex);
    setQuestionTimeRemaining(
      arena.questions[nextIndex]?.time_limit_seconds || 30,
    );
    if (broadcastQuestion(nextIndex)) setShowingQuestion(true);
  };

  const previousQuestion = () => {
    if (!arena?.questions?.length) return;
    const previousIndex = Math.max(questionIndex - 1, 0);
    if (previousIndex === questionIndex) return;
    setAllAnswered(false);
    setScoreboard((current) =>
      current.map((row) => ({
        ...row,
        time_taken: null,
        answered: false,
        is_correct: false,
      })),
    );
    setQuestionIndex(previousIndex);
    setQuestionTimeRemaining(
      arena.questions[previousIndex]?.time_limit_seconds || 30,
    );
    if (broadcastQuestion(previousIndex)) setShowingQuestion(true);
  };

  const hideQuestion = () => {
    setShowingQuestion(false);
    setQuestionTimeRemaining(0);
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({ type: "hide_question", payload: {} }),
      );
    }
  };

  const finishGame = () => {
    setEndArenaError("");
    setEndArenaConfirmOpen(true);
  };

  const confirmEndArena = () => {
    if (!hostAuthorized) {
      setEndArenaError("Host authorization is not ready. Retry the connection.");
      return;
    }
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      setEndingArena(true);
      socketRef.current.send(
        JSON.stringify({ type: "game_over", payload: {} }),
      );
    } else {
      setEndArenaError(
        "The host connection is unavailable. Retry before ending.",
      );
    }
  };

  const requestRemovePlayer = (playerId: number, playerName: string | null) => {
    if (!arena?.access_code || !playerId) return;
    setRemoveTarget({ playerId, playerName });
  };

  const confirmRemovePlayer = async () => {
    if (!arena?.access_code || !removeTarget) return;
    const { playerId } = removeTarget;
    setRemovingPlayerId(playerId);
    try {
      await leaveLobby(String(arena.access_code), playerId);
      setLobby((current) =>
        current
          ? {
              ...current,
              players: current.players.filter(
                (player) => player.id !== playerId,
              ),
              total_players: Math.max(
                0,
                current.total_players -
                  (current.players.some((player) => player.id === playerId)
                    ? 1
                    : 0),
              ),
            }
          : current,
      );
      setScoreboard((current) =>
        current.filter((row) => row.player_id !== playerId),
      );
    } catch (error) {
      console.error("Failed to remove player", error);
    } finally {
      setRemovingPlayerId(null);
      setRemoveTarget(null);
    }
  };

  const currentQuestion = arena?.questions?.[questionIndex];
  const answeredCount = scoreboard.filter((row) => row.answered).length;
  const totalPlayers = lobby?.total_players ?? scoreboard.length;
  const answerLimit = Math.max(1, currentQuestion?.time_limit_seconds || 30);
  const highestScore = Math.max(
    0,
    ...scoreboard.map((row) => row.total_score),
  );

  return (
    <main
      id={`arena-control-${arenaId}`}
      className="host-page arena-control-page"
    >
      <ArenaBackButton arenaId={arenaId} />
      <header
        id="arena-control-header"
        className="host-page__header arena-control-header"
      >
        <div>
          <h1>{arena?.arena_name || "Control room"}</h1>
          <p>
            {arena
              ? `Lobby #${arena.access_code}`
              : "Manage the active arena round."}
          </p>
        </div>
        <div className="arena-control-header__status">
          <span
            className={
              finalResults || socketReady ? "arena-control-status__live" : ""
            }
          >
            {finalResults
              ? "Ended"
              : socketReady
                ? hostAuthorized
                  ? "Live"
                  : "Verifying host"
                : "Reconnecting"}
          </span>
          {!socketReady && !finalResults && (
            <button
              type="button"
              className="host-primary-button"
              onClick={() => setReconnectAttempt((attempt) => attempt + 1)}
            >
              Retry connection
            </button>
          )}
          {!finalResults && (
            <button
              type="button"
              className="host-danger-button"
              onClick={finishGame}
              disabled={!socketReady || !hostAuthorized || endingArena}
            >
              <Trophy />
              {endingArena ? "Ending..." : "End arena"}
            </button>
          )}
          <span>
            <Users /> {totalPlayers} players
          </span>
        </div>
      </header>

      {endArenaError && (
        <p className="arena-control-error" role="alert">
          {endArenaError}
        </p>
      )}

      {finalResults ? (
        <ArenaFinalPodium rows={finalResults.scoreboard} />
      ) : countdownRemaining > 0 ? (
        <section
          id="arena-control-countdown"
          className="arena-control-countdown"
        >
          <div className="arena-control-countdown__backdrop" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="arena-control-countdown__ring">
            <strong>{countdownRemaining}</strong>
            <span>seconds</span>
          </div>
          <div>
            <span>Get ready</span>
            <h2>The arena starts soon</h2>
            <p>
              {totalPlayers} player{totalPlayers === 1 ? "" : "s"} joined
            </p>
          </div>
        </section>
      ) : (
        <div className="arena-control-layout arena-control-layout--kahoot">
          <section id="arena-control-state" className="arena-control-stage">
            <div className="arena-control-stage__topline">
              <span>
                Question {String(questionIndex + 1).padStart(2, "0")} /{" "}
                {String(arena?.questions?.length || 0).padStart(2, "0")}
              </span>
              <strong>{currentQuestion?.point_value || 0} pts</strong>
            </div>

            <div
              className={`arena-control-stage__timer${showingQuestion && questionTimeRemaining <= 5 ? " arena-control-stage__timer--urgent" : ""}`}
              aria-label={`${questionTimeRemaining} seconds remaining`}
            >
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  className="arena-control-stage__timer-track"
                  cx="60"
                  cy="60"
                  r="52"
                />
                <circle
                  className="arena-control-stage__timer-progress"
                  cx="60"
                  cy="60"
                  r="52"
                  style={{
                    strokeDashoffset:
                      326.73 *
                      (1 -
                        (showingQuestion ? questionTimeRemaining : 0) /
                          answerLimit),
                  }}
                />
              </svg>
              <strong>{showingQuestion ? questionTimeRemaining : "—"}</strong>
              <span>sec</span>
            </div>

            <h2>
              {showingQuestion
                ? currentQuestion?.prompt_text
                : "Choose a question to broadcast"}
            </h2>

            {showingQuestion && currentQuestion ? (
              <div className="arena-control-stage__answers">
                {currentQuestion.options.map((option, index) => {
                  const isCorrect =
                    currentQuestion.correct_option_index === index;
                  return (
                    <article
                      className={`arena-control-stage__answer arena-control-stage__answer--${index % 4}${isCorrect ? " arena-control-stage__answer--correct" : ""}`}
                      key={`${option}-${index}`}
                    >
                      <span>{String.fromCharCode(65 + index)}</span>
                      <strong>{option}</strong>
                      {isCorrect && (
                        <div className="arena-control-stage__correct">
                          <Check />
                          <small>Correct</small>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="arena-control-stage__idle">
                <Play />
                <p>Press Show to start this question</p>
              </div>
            )}

            <div className="arena-control-stage__footer">
              <div className="arena-control-stage__answered">
                <strong>{answeredCount}</strong>
                <span>of {totalPlayers} answered</span>
              </div>
              <div className="arena-control-stage__controls">
                <button
                  type="button"
                  disabled={!arena?.questions?.length}
                  onClick={previousQuestion}
                  aria-label="Previous question"
                >
                  <SkipBack /> <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={!arena?.questions?.length}
                  onClick={showQuestion}
                >
                  <Play /> <span>{showingQuestion ? "Resend" : "Show"}</span>
                </button>
                <button
                  type="button"
                  disabled={!showingQuestion}
                  onClick={hideQuestion}
                >
                  <Pause /> <span>Hide</span>
                </button>
                <button
                  type="button"
                  disabled={
                    (showingQuestion && !allAnswered) ||
                    questionIndex >= (arena?.questions?.length || 1) - 1
                  }
                  onClick={nextQuestion}
                >
                  <SkipForward /> <span>Next</span>
                </button>
              </div>
            </div>
          </section>

          <aside className="arena-control-side">
            <section
              className="arena-control-questions"
              aria-label="Arena questions"
            >
              <div className="arena-control-questions__heading">
                {questionIndex === (arena?.questions?.length || 1) - 1 && (
                  <button type="button" onClick={finishGame}>
                    <Trophy /> Finish
                  </button>
                )}
              </div>
              {arena?.questions?.length ? (
                <div className="arena-control-question-list">
                  {arena.questions.map((question, index) => (
                    <button
                      type="button"
                      key={question.id || index}
                      className={
                        index === questionIndex
                          ? "arena-control-question-list__item arena-control-question-list__item--active"
                          : "arena-control-question-list__item"
                      }
                      onClick={() => {
                        setQuestionIndex(index);
                        setShowingQuestion(false);
                        setQuestionTimeRemaining(0);
                        setAllAnswered(false);
                        setScoreboard((current) =>
                          current.map((row) => ({
                            ...row,
                            time_taken: null,
                            answered: false,
                            is_correct: false,
                          })),
                        );
                      }}
                    >
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <strong>{question.prompt_text}</strong>
                      <small>
                        {question.time_limit_seconds}s · {question.point_value}{" "}
                        pts
                      </small>
                    </button>
                  ))}
                </div>
              ) : (
                <article className="host-empty host-empty--compact">
                  <p>No questions are available.</p>
                </article>
              )}
            </section>

            <section
              className="arena-control-participants"
              aria-label="Arena participants"
            >
              <div className="arena-control-leaderboard__heading">
                <div>
                  <span>Joined players</span>
                  <h2>Participants</h2>
                </div>
                <Users />
              </div>
              {lobby?.players?.length ? (
                <div className="arena-control-participants__list">
                  {lobby.players.map((player) => (
                    <article
                      className="arena-control-participants__row"
                      key={player.id ?? player.username}
                    >
                      <ArenaPlayerAvatar
                        className="arena-control-leaderboard__avatar"
                        name={player.username}
                        avatar={player.avatar}
                      />
                      <strong>{player.username || "Player"}</strong>
                      {player.id && (
                        <button
                          type="button"
                          className="arena-control-leaderboard__remove"
                          disabled={removingPlayerId === player.id}
                          onClick={() =>
                            requestRemovePlayer(
                              player.id as number,
                              player.username,
                            )
                          }
                          aria-label={`Remove ${player.username || "player"}`}
                          title={`Remove ${player.username || "player"}`}
                        >
                          <Trash2 />
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="arena-control-leaderboard__empty">
                  <Users />
                  <strong>No players joined</strong>
                  <p>Players who join will appear here.</p>
                </div>
              )}
            </section>

            <section
              className="arena-control-leaderboard"
              aria-label="Live leaderboard"
            >
              <div className="arena-control-leaderboard__heading">
                <div>
                  <span>Live ranking</span>
                  <h2>Leaderboard</h2>
                </div>
                <Trophy />
              </div>
              {scoreboard.length > 0 ? (
                <div className="arena-control-leaderboard__list">
                  {scoreboard.slice(0, 8).map((row) => {
                    const scoreProgress =
                      highestScore > 0
                        ? Math.min(
                            (Math.max(0, row.total_score) / highestScore) * 100,
                            100,
                          )
                        : 0;
                    return (
                      <article
                        className={`arena-control-leaderboard__row${row.rank === 1 ? " arena-control-leaderboard__row--leader" : ""}`}
                        key={`${row.player_id}-${row.username}`}
                      >
                        <strong className="arena-control-leaderboard__rank">
                          {row.rank ?? "-"}
                        </strong>
                        <ArenaPlayerAvatar
                          className="arena-control-leaderboard__avatar"
                          name={row.username}
                          avatar={row.avatar}
                        />
                        <div className="arena-control-leaderboard__player">
                          <strong>{row.username || "Player"}</strong>
                          <small className="arena-control-leaderboard__answers">
                            {arena?.questions?.length
                              ? `${row.answers_total}/${arena.questions.length} answered · ${Math.max(arena.questions.length - row.answers_total, 0)} left`
                              : `${row.answers_total} answered`}
                          </small>
                          <small>
                            {row.answered
                              ? `${row.is_correct ? "Correct" : "Answered"} · ${row.time_taken?.toFixed(1) ?? "—"}s`
                              : "Waiting"}
                          </small>
                          <div
                            className="arena-control-leaderboard__score-progress"
                            role="progressbar"
                            aria-label={`${row.username || "Player"} score relative to the leader`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(scoreProgress)}
                          >
                            <span style={{ width: `${scoreProgress}%` }} />
                          </div>
                        </div>
                        <b>{row.total_score} pts</b>
                        {row.player_id > 0 && (
                          <button
                            type="button"
                            className="arena-control-leaderboard__remove"
                            disabled={removingPlayerId === row.player_id}
                            onClick={() =>
                              requestRemovePlayer(row.player_id, row.username)
                            }
                            aria-label={`Remove ${row.username || "player"}`}
                            title={`Remove ${row.username || "player"}`}
                          >
                            <Trash2 />
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="arena-control-leaderboard__empty">
                  <Trophy />
                  <strong>Waiting for scores</strong>
                  <p>Players will appear here after joining or answering.</p>
                </div>
              )}
            </section>
          </aside>
        </div>
      )}
      <ConfirmModal
        open={endArenaConfirmOpen}
        title="End this arena?"
        description="This will save the final rankings, show the podium to players, and close the room's active WebSocket connections."
        confirmLabel="End arena"
        loading={endingArena}
        onConfirm={confirmEndArena}
        onCancel={() => {
          if (!endingArena) setEndArenaConfirmOpen(false);
        }}
      />
      <ConfirmModal
        open={removeTarget !== null}
        title="Remove player?"
        description={
          removeTarget
            ? `${removeTarget.playerName || "This player"} will be removed from the arena and cannot continue playing.`
            : ""
        }
        confirmLabel="Remove player"
        loading={removingPlayerId !== null}
        onConfirm={confirmRemovePlayer}
        onCancel={() => {
          if (!removingPlayerId) setRemoveTarget(null);
        }}
      />
    </main>
  );
}

export default function ControlPage() {
  return (
    <Suspense fallback={<main className="host-page" />}>
      <ControlContent />
    </Suspense>
  );
}
