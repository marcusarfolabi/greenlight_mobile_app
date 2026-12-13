"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Edit3, History, PersonSitting, Play, Trash2, Trophy, Users } from "lucide-react";
import {
  hostApi,
  type ArenaDetail,
} from "@/app/lib/host-api";
import { ArenaQuestionTable } from "@/app/components/common/ArenaQuestionTable";
import { ConfirmModal } from "@/app/components/common/ConfirmModal";

type ArenaHistoryCheck =
  | { arenaId: string; status: "loaded"; hasHistory: boolean }
  | { arenaId: string; status: "error" }
  | null;

function ManageArenaContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const arenaId = searchParams.get("arenaId") || "";
  const [arena, setArena] = useState<ArenaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [clearHistoryConfirmOpen, setClearHistoryConfirmOpen] = useState(false);
  const [historyDeleteError, setHistoryDeleteError] = useState("");
  const [arenaHistoryCheck, setArenaHistoryCheck] =
    useState<ArenaHistoryCheck>(null);

  useEffect(() => {
    if (!arenaId) return;
    hostApi.getArena(arenaId)
      .then(setArena)
      .catch(() => setError("Could not load this arena."))
      .finally(() => setLoading(false));
  }, [arenaId]);

  useEffect(() => {
    if (!arenaId) return;
    let active = true;
    hostApi
      .getArenaSessions(arenaId)
      .then((sessions) => {
        if (active) {
          setArenaHistoryCheck({
            arenaId,
            status: "loaded",
            hasHistory: sessions.some((session) => !session.is_current),
          });
        }
      })
      .catch((historyError: unknown) => {
        console.error("Could not check arena game history", historyError);
        if (active) {
          setArenaHistoryCheck({ arenaId, status: "error" });
        }
      });

    return () => {
      active = false;
    };
  }, [arenaId]);

  const currentArenaHistoryCheck =
    arenaHistoryCheck?.arenaId === arenaId ? arenaHistoryCheck : null;
  const hasGameHistory =
    currentArenaHistoryCheck?.status === "loaded" &&
    currentArenaHistoryCheck.hasHistory;
  const historyCheckError =
    currentArenaHistoryCheck?.status === "error"
      ? "Could not check game history. The clear action is unavailable."
      : "";

  if (!arenaId) return <main className="host-page"><article className="host-empty"><h2>Arena unavailable</h2><p>Arena ID is missing.</p></article></main>;
  if (loading) return <main className="host-page"><div className="host-loading">Loading arena...</div></main>;
  if (error || !arena) return <main className="host-page"><article className="host-empty"><h2>Arena unavailable</h2><p>{error || "This arena could not be found."}</p></article></main>;

  const deleteArena = async () => {
    setDeleting(true);
    try {
      await hostApi.deleteArena(arenaId);
      router.replace("/host/arenas");
      setDeleteConfirmOpen(false);
    } catch {
      setError("Could not delete this arena.");
    } finally {
      setDeleting(false);
    }
  };

  const clearGameHistory = async () => {
    setClearingHistory(true);
    setHistoryDeleteError("");
    try {
      await hostApi.deleteArenaSessions(arenaId);
      setClearHistoryConfirmOpen(false);
      router.push(`/host/arenas/manage/sessions?arenaId=${encodeURIComponent(arenaId)}`);
    } catch {
      setHistoryDeleteError("Could not delete game history. Please try again.");
    } finally {
      setClearingHistory(false);
    }
  };

  return (
    <main id={`arena-detail-${arenaId}`} className="host-page">
      <header id="arena-detail-header" className="host-page__header">
        <div><h1>{arena.arena_name}</h1><p>{arena.is_public ? "Public" : "Private"} live quiz session · #{arena.access_code}</p></div>
        <button className="host-danger-button" type="button" onClick={() => setDeleteConfirmOpen(true)} disabled={deleting}><Trash2 /> {deleting ? "Deleting..." : "Delete"}</button>
      </header>
      <section id="arena-detail-actions" className="host-action-grid">
        <Link id="arena-detail-control" href={`/host/arenas/manage/start?arenaId=${encodeURIComponent(arenaId)}`}><PersonSitting /><span><strong>Lobby room</strong><small>Lobby to go live rounds</small></span></Link>
        <Link id="arena-detail-edit" href={`/host/arenas/manage/edit?arenaId=${encodeURIComponent(arenaId)}`}><Edit3 /><span><strong>Edit arena</strong><small>Update questions</small></span></Link>
        <Link id="arena-detail-sessions" href={`/host/arenas/manage/sessions?arenaId=${encodeURIComponent(arenaId)}`}><History /><span><strong>Game history</strong><small>Browse past runs</small></span></Link>
        {arena.payout_details_requested && (
          <Link
            id="arena-detail-payout-participants"
            href={`/host/arenas/manage/payouts?arenaId=${encodeURIComponent(arenaId)}`}
          >
            <CreditCard />
            <span>
              <strong>Reward participants</strong>
              <small>View payout details</small>
            </span>
          </Link>
        )}
        {hasGameHistory && (
          <button
            id="arena-detail-clear-history"
            className="host-danger-button"
            type="button"
            onClick={() => setClearHistoryConfirmOpen(true)}
            disabled={clearingHistory}
          >
            <Trash2 /> Clear game history
          </button>
        )}
      </section>
      {historyCheckError && (
        <p className="host-form__error" role="alert">{historyCheckError}</p>
      )}
      {historyDeleteError && (
        <p className="host-form__error" role="alert">{historyDeleteError}</p>
      )}
      <section id="arena-detail-questions" className="host-section">
        <div className="arena-question-section__heading">
          <div>
            <span>Question set</span>
            <h2>{arena.questions?.length || 0} questions</h2>
          </div>
          <div className="arena-question-summary">
            <span><strong>{arena.questions?.filter((question) => question.is_ai_generated).length || 0}</strong> AI</span>
            <span><strong>{arena.token_info?.completion_rate?.toFixed(0) || 0}%</strong> Complete</span>
          </div>
        </div>
        {arena.questions?.length ? (
          <ArenaQuestionTable questions={arena.questions} />
        ) : (
          <article className="host-empty host-empty--compact"><p>No questions are currently in this arena.</p></article>
        )}
      </section>
      <ConfirmModal
        open={deleteConfirmOpen}
        title="Delete arena?"
        description={`"${arena.arena_name}" and its live session data will be permanently deleted.`}
        confirmLabel="Delete arena"
        loading={deleting}
        onConfirm={deleteArena}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
      <ConfirmModal
        open={clearHistoryConfirmOpen}
        title="Clear game history?"
        description="All previous runs, participant records, answers, and linked payout or banking data will be permanently deleted. The current session will be kept."
        confirmLabel="Clear history"
        loading={clearingHistory}
        onConfirm={clearGameHistory}
        onCancel={() => setClearHistoryConfirmOpen(false)}
      />
    </main>
  );
}

export default function ManageArenaPage() {
  return <Suspense fallback={<main className="host-page"><div className="host-loading">Loading arena...</div></main>}><ManageArenaContent /></Suspense>;
}
