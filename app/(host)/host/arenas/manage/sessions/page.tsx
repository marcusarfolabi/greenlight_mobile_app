"use client";

import { ArenaPlayerAvatar } from "@/app/components/common/ArenaPlayerAvatar";
import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";
import {
  hostApi,
  type ArenaSessionDetail,
  type ArenaSessionSummary,
} from "@/app/lib/host-api";
import { CalendarDays, Clock3, Trophy, Users } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function formatSessionDate(value: string | null) {
  if (!value) return "Not started";
  return new Date(value).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
}

function ArenaSessionsContent() {
  const arenaId = useSearchParams().get("arenaId") || "";
  const [sessions, setSessions] = useState<ArenaSessionSummary[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sessionDetail, setSessionDetail] = useState<ArenaSessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [detailError, setDetailError] = useState(false);

  useEffect(() => {
    if (!arenaId) return;
    let mounted = true;
    hostApi
      .getArenaSessions(arenaId)
      .then((data) => {
        if (mounted) setSessions(data);
      })
      .catch((error: unknown) => {
        console.error("Failed to load arena sessions", error);
        if (mounted) setLoadError(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [arenaId]);

  useEffect(() => {
    if (!arenaId || !selectedSessionId) return;
    let mounted = true;
    hostApi
      .getArenaSession(arenaId, selectedSessionId)
      .then((data) => {
        if (mounted) setSessionDetail(data);
      })
      .catch((error: unknown) => {
        console.error("Failed to load session results", error);
        if (mounted) setDetailError(true);
      })
      .finally(() => {
        if (mounted) setDetailLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [arenaId, selectedSessionId]);

  return (
    <main id={`arena-sessions-${arenaId}`} className="host-page">
      <ArenaBackButton arenaId={arenaId} />
      <header className="host-page__header">
        <div>
          <h1>Game history</h1>
          <p>Each run, its participants, and final standings.</p>
        </div>
      </header>

      {!arenaId ? (
        <article className="host-empty host-empty--compact">
          <h2>Arena unavailable</h2>
          <p>Arena ID is missing.</p>
        </article>
      ) : loading ? (
        <div className="host-loading">Loading game history...</div>
      ) : loadError ? (
        <article className="host-empty host-empty--compact" role="alert">
          <h2>History unavailable</h2>
          <p>Game history could not be loaded. Please try again.</p>
        </article>
      ) : sessions.length === 0 ? (
        <article className="host-empty">
          <h2>No recorded games yet</h2>
          <p>Runs will appear here when players join or the host starts a game.</p>
        </article>
      ) : (
        <div className="host-player-list">
          {sessions.map((session, index) => {
            const selected = session.session_id === selectedSessionId;
            return (
              <section className="host-section" key={session.session_id}>
                <button
                  type="button"
                  aria-expanded={selected}
                  onClick={() => {
                    if (selected) {
                      setSelectedSessionId(null);
                      setSessionDetail(null);
                      setDetailError(false);
                      setDetailLoading(false);
                    } else {
                      setSelectedSessionId(session.session_id);
                      setSessionDetail(null);
                      setDetailError(false);
                      setDetailLoading(true);
                    }
                  }}
                  className="w-full text-left"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <strong>Game {sessions.length - index}</strong>
                      <span className="ml-2 rounded-full bg-brand-primary/10 px-2 py-1 text-xs font-bold uppercase text-brand-primary">
                        {session.status.replace("_", " ")}
                      </span>
                      <p className="mt-2 inline-flex items-center gap-1 text-sm text-slate-500">
                        <CalendarDays size={15} />
                        {formatSessionDate(session.started_at ?? session.created_at)}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-2 text-sm font-bold">
                      <Users size={16} />
                      {session.participant_count} participants
                    </span>
                  </div>
                  {session.ended_at && (
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
                      <Clock3 size={14} />
                      Ended {formatSessionDate(session.ended_at)}
                    </p>
                  )}
                </button>

                {selected && (
                  <div className="mt-4 border-t border-slate-200 pt-4">
                    {detailLoading ? (
                      <div className="host-loading">Loading participants...</div>
                    ) : detailError ? (
                      <article className="host-empty host-empty--compact" role="alert">
                        <p>Session results could not be loaded. Please try again.</p>
                      </article>
                    ) : sessionDetail?.participants.length ? (
                      <div className="host-player-list">
                        {sessionDetail.participants.map((player) => (
                          <article
                            className="host-player-row host-player-row--leaderboard"
                            key={player.player_id}
                          >
                            <span className="host-player-row__rank">
                              {player.rank || "-"}
                            </span>
                            <ArenaPlayerAvatar
                              className="host-player-row__avatar"
                              name={player.username}
                              avatar={player.avatar}
                            />
                            <div>
                              <strong>{player.username}</strong>
                              <span>
                                {player.answers_correct}/{player.answers_total}{" "}
                                correct
                                {player.payout_eligible && " · Payout eligible"}
                              </span>
                            </div>
                            <b>
                              <Trophy className="mr-1 inline" size={14} />
                              {player.total_score} pts
                            </b>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <article className="host-empty host-empty--compact">
                        <p>No participants were recorded in this run.</p>
                      </article>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default function ArenaSessionsPage() {
  return (
    <Suspense fallback={<main className="host-page" />}>
      <ArenaSessionsContent />
    </Suspense>
  );
}
