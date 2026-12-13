"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Pause, Play, SkipBack, SkipForward, Trophy, Users } from "lucide-react";
import { hostApi, type ArenaDetail, type ArenaLobby } from "@/app/lib/host-api";
import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";
import { buildLobbyWebSocketUrl } from "@/app/lib/play-api";
import { ArenaQuestionTable } from "@/app/components/common/ArenaQuestionTable";

type ControlScoreboardRow = {
  player_id: number;
  username: string | null;
  total_score: number;
  time_taken: number | null;
  answered: boolean;
  is_correct: boolean;
  rank: number | null;
};

type ControlQuestion = NonNullable<ArenaDetail["questions"]>[number];

function rankControlScoreboard(rows: ControlScoreboardRow[]) {
  return [...rows]
    .sort((a, b) =>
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
  const [allAnswered, setAllAnswered] = useState(false);
  const [scoreboard, setScoreboard] = useState<ControlScoreboardRow[]>([]);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!arenaId) return;
    Promise.all([
      hostApi.getArena(arenaId),
      hostApi.getArenaScoreboard(arenaId).catch(() => []),
    ]).then(([data, rows]) => {
      setArena(data);
      setScoreboard(rankControlScoreboard(rows.map((row) => ({
        player_id: row.player_id,
        username: row.username,
        total_score: row.total_score,
        time_taken: null,
        answered: false,
        is_correct: false,
        rank: row.rank,
      }))));
      return hostApi.getArenaLobby(data.access_code);
    }).then(setLobby).catch(() => undefined);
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
            socketRef.current.send(JSON.stringify({
              type: "question_timeout",
              payload: {},
            }));
          }
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [showingQuestion, questionTimeRemaining]);

  useEffect(() => {
    if (!arena?.access_code) return;
    let mounted = true;
    let lobbyInterval: ReturnType<typeof setInterval> | null = null;

    const refreshLobby = () => {
      hostApi.getArenaLobby(arena.access_code!).then(setLobby).catch(() => undefined);
    };
    const connect = () => {
      if (!mounted || document.hidden) return;
      const socket = new WebSocket(buildLobbyWebSocketUrl(String(arena.access_code)));
      socketRef.current = socket;
      socket.onopen = () => setSocketReady(true);
      socket.onclose = () => {
        setSocketReady(false);
        if (mounted) reconnectRef.current = setTimeout(connect, 1500);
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
                total_score: number;
                rank: number | null;
              }>;
              player_name?: string;
              time_taken?: number;
              points_earned?: number;
              is_correct?: boolean;
            };
          };
          if (message.type === "lobby_update" && message.payload) {
            setLobby(message.payload);
            setScoreboard((current) => {
              const players = message.payload?.players || [];
              const merged = players.map((player) => {
                const existing = current.find((row) =>
                  row.player_id === player.id ||
                  row.username === player.username,
                );
                return {
                  player_id: player.id ?? existing?.player_id ?? 0,
                  username: player.username,
                  total_score: existing?.total_score ?? 0,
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
              rankControlScoreboard((message.payload?.scoreboard || []).map((row) => {
                const existing = current.find((entry) =>
                  entry.player_id === row.player_id ||
                  entry.username === row.username,
                );
                return {
                  ...existing,
                  player_id: row.player_id,
                  username: row.username,
                  total_score: row.total_score,
                  time_taken: existing?.time_taken ?? null,
                  answered: true,
                  is_correct: existing?.is_correct ?? false,
                  rank: row.rank,
                };
              })),
            );
          }
          if (message.type === "scoreboard_update") {
            setScoreboard((current) =>
              rankControlScoreboard((message.payload?.scoreboard || []).map((row) => {
                const existing = current.find((entry) =>
                  entry.player_id === row.player_id ||
                  entry.username === row.username,
                );
                return {
                  ...existing,
                  player_id: row.player_id,
                  username: row.username,
                  total_score: row.total_score,
                  time_taken: existing?.time_taken ?? null,
                  answered: existing?.answered ?? false,
                  is_correct: existing?.is_correct ?? false,
                  rank: row.rank,
                };
              })),
            );
          }
          if (message.type === "player_score_update") {
            const playerName = message.payload?.player_name;
            if (!playerName) return;
            setAllAnswered(false);
            setScoreboard((current) => {
              const next = [...current];
              const index = next.findIndex((row) => row.username === playerName);
              const points = Number(message.payload?.points_earned || 0);
              const timeTaken = Number(message.payload?.time_taken || 0);
              if (index >= 0) {
                next[index] = {
                  ...next[index],
                  total_score: next[index].total_score + points,
                  time_taken: timeTaken,
                  answered: true,
                  is_correct: Boolean(message.payload?.is_correct),
                };
              } else {
                next.push({
                  player_id: 0,
                  username: playerName,
                  total_score: points,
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
    lobbyInterval = setInterval(refreshLobby, 5000);
    connect();

    const handleVisibility = () => {
      if (!document.hidden) {
        refreshLobby();
        if (socketRef.current?.readyState !== WebSocket.OPEN) connect();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      mounted = false;
      if (lobbyInterval) clearInterval(lobbyInterval);
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      socketRef.current?.close();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [arena]);

  const broadcastQuestion = (index: number) => {
    const question = arena?.questions?.[index];
    if (
      !question ||
      countdownRemaining > 0 ||
      socketRef.current?.readyState !== WebSocket.OPEN
    ) return false;
    socketRef.current.send(JSON.stringify({
      type: "question_display",
      payload: {
        question_index: index,
        question,
        total_questions: arena?.questions?.length || 0,
      },
    }));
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
      socketRef.current.send(JSON.stringify({ type: "hide_question", payload: {} }));
    }
  };

  const finishGame = () => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: "game_over", payload: {} }));
    }
  };

  const currentQuestion = arena?.questions?.[questionIndex];

  return (
    <main id={`arena-control-${arenaId}`} className="host-page">
      <ArenaBackButton arenaId={arenaId} />
      <header id="arena-control-header" className="host-page__header">
        <div>
          <h1>{arena?.arena_name || "Control room"}</h1>
          <p>{arena ? `Lobby #${arena.access_code}` : "Manage the active arena round."}</p>
        </div>
      </header>

      {countdownRemaining > 0 ? (
        <section id="arena-control-countdown" className="arena-control-countdown">
          <span>Countdown</span>
          <strong>{countdownRemaining}</strong>
          <p>Players are moving into the quiz.</p>
        </section>
      ) : (
        <div className="arena-control-layout">
          <section id="arena-control-state" className="host-control">
            <div className="host-control__round">
              <span>Question {String(questionIndex + 1).padStart(2, "0")}</span>
              <strong>{String(questionIndex + 1).padStart(2, "0")}</strong>
            </div>
            <h2>{showingQuestion ? currentQuestion?.prompt_text : "Choose a question to broadcast"}</h2>
            <div className="arena-control-status">
              <span className={socketReady ? "arena-control-status__live" : ""}>
                {socketReady ? "Live" : "Reconnecting"}
              </span>
              {showingQuestion && (
                <span>{questionTimeRemaining}s remaining</span>
              )}
              {allAnswered && <span>All players answered</span>}
            </div>
            <div className="host-control__buttons arena-control__buttons">
              <button type="button" disabled={!arena?.questions?.length} onClick={previousQuestion}>
                <SkipBack /> Previous
              </button>
              <button type="button" disabled={!arena?.questions?.length} onClick={showQuestion}>
                <Play /> {showingQuestion ? "Resend" : "Show"}
              </button>
              <button type="button" disabled={!showingQuestion} onClick={hideQuestion}>
                <Pause /> Hide
              </button>
              <button
                type="button"
                disabled={
                  showingQuestion && !allAnswered ||
                  questionIndex >= (arena?.questions?.length || 1) - 1
                }
                onClick={nextQuestion}
              >
                <SkipForward /> Next
              </button>
            </div>
            <div className="host-control__players">
              <Users />
              <span><strong>{lobby?.total_players ?? 0}</strong><small>Participants</small></span>
            </div>
          </section>

          <section className="arena-control-questions p-2" aria-label="Arena questions">
            <div className="arena-control-questions__heading ">
              <div><span>Question set</span><h2>{arena?.questions?.length || 0} questions</h2></div>
              {questionIndex === (arena?.questions?.length || 1) - 1 && (
                <button type="button" onClick={finishGame}><Trophy /> Finish</button>
              )}
            </div>
            {arena?.questions?.length ? (
              <ArenaQuestionTable
                questions={arena.questions}
                editable={false}
                onChange={() => undefined}
                selectedIndex={questionIndex}
                onSelect={(index) => {
                  setQuestionIndex(index);
                  setShowingQuestion(false);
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
              />
            ) : (
              <article className="host-empty host-empty--compact"><p>No questions are available.</p></article>
            )}
          </section>

          <section className="arena-control-leaderboard" aria-label="Live leaderboard">
            <div className="arena-control-leaderboard__heading">
              <div><span>Live ranking</span><h2>Leaderboard</h2></div>
              <Trophy />
            </div>
            {scoreboard.length > 0 ? (
              <div className="arena-control-leaderboard__list">
                {scoreboard.map((row) => (
                  <article
                    className="arena-control-leaderboard__row"
                    key={`${row.player_id}-${row.username}`}
                  >
                    <strong className="arena-control-leaderboard__rank">{row.rank ?? "-"}</strong>
                    <span className="arena-control-leaderboard__avatar">
                      {row.username?.trim().slice(0, 1).toUpperCase() || "P"}
                    </span>
                    <div className="arena-control-leaderboard__player">
                      <strong>{row.username || "Player"}</strong>
                      <small>
                        {row.answered
                          ? `${row.is_correct ? "Correct" : "Answered"} · ${row.time_taken?.toFixed(1) ?? "—"}s`
                          : "Waiting"}
                      </small>
                    </div>
                    <b>{row.total_score} pts</b>
                  </article>
                ))}
              </div>
            ) : (
              <div className="arena-control-leaderboard__empty">
                <Trophy />
                <strong>Waiting for scores</strong>
                <p>Players will appear here after joining or answering.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
export default function ControlPage() { return <Suspense fallback={<main className="host-page" />}><ControlContent /></Suspense>; }
