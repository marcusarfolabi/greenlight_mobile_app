"use client";

import { ArenaBackButton } from "@/app/components/common/ArenaBackButton";
import { ArenaPlayerAvatar } from "@/app/components/common/ArenaPlayerAvatar";
import {
  hostApi,
  type ArenaPayoutParticipant,
} from "@/app/lib/host-api";
import { CreditCard, Users } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function formatSessionDate(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });
}

function ArenaPayoutParticipantsContent() {
  const arenaId = useSearchParams().get("arenaId") || "";
  const [loadState, setLoadState] = useState<
    | { arenaId: string; status: "success"; participants: ArenaPayoutParticipant[] }
    | { arenaId: string; status: "error" }
    | null
  >(null);

  useEffect(() => {
    if (!arenaId) return;

    let mounted = true;
    hostApi
      .getArenaPayoutParticipants(arenaId)
      .then((data) => {
        if (mounted) {
          setLoadState({ arenaId, status: "success", participants: data });
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to load arena payout participants", error);
        if (mounted) setLoadState({ arenaId, status: "error" });
      });

    return () => {
      mounted = false;
    };
  }, [arenaId]);

  const currentLoadState =
    loadState?.arenaId === arenaId ? loadState : null;
  const participants =
    currentLoadState?.status === "success"
      ? currentLoadState.participants
      : [];
  const loading = Boolean(arenaId) && !currentLoadState;
  const loadError = currentLoadState?.status === "error";

  return (
    <main id={`arena-payout-participants-${arenaId}`} className="host-page">
      <ArenaBackButton arenaId={arenaId} />
      <header className="host-page__header">
        <div>
          <h1>Reward participants</h1>
          <p>Eligible players and the payout details they submitted.</p>
        </div>
      </header>

      {!arenaId ? (
        <article className="host-empty host-empty--compact">
          <h2>Arena unavailable</h2>
          <p>Arena ID is missing.</p>
        </article>
      ) : loading ? (
        <div className="host-loading">Loading payout participants...</div>
      ) : loadError ? (
        <article className="host-empty host-empty--compact" role="alert">
          <h2>Payout details unavailable</h2>
          <p>Participant payout details could not be loaded. Please try again.</p>
        </article>
      ) : participants.length === 0 ? (
        <article className="host-empty">
          <Users />
          <h2>No eligible participants yet</h2>
          <p>Eligible participants and their submitted payout details will appear here after a game ends.</p>
        </article>
      ) : (
        <div className="host-player-list">
          {participants.map((participant) => (
            <section
              className="host-section"
              key={`${participant.session_id}-${participant.player_id}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="host-player-row__rank">{participant.rank}</span>
                  <ArenaPlayerAvatar
                    className="host-player-row__avatar"
                    name={participant.username}
                    avatar={participant.avatar}
                  />
                  <div>
                    <strong>{participant.username}</strong>
                    <p className="text-sm text-slate-500">
                      {participant.total_score} pts · Game from{" "}
                      {formatSessionDate(participant.session_created_at)}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-2 text-sm font-bold">
                  <CreditCard size={16} />
                  Payout eligible
                </span>
              </div>

              {participant.payout_details ? (
                <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-bold uppercase text-slate-500">Account holder</dt>
                    <dd>{participant.payout_details.account_holder_name}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-slate-500">Email</dt>
                    <dd>{participant.payout_details.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-slate-500">Phone</dt>
                    <dd>{participant.payout_details.phone_number || "Not provided"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-slate-500">Payout method</dt>
                    <dd>{participant.payout_details.payout_method.replaceAll("_", " ")}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-slate-500">Bank</dt>
                    <dd>{participant.payout_details.bank_code || "Not provided"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-slate-500">Account number</dt>
                    <dd>{participant.payout_details.account_number || "Not provided"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase text-slate-500">Routing number</dt>
                    <dd>{participant.payout_details.routing_number || "Not provided"}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-4 border-t border-slate-200 pt-4 text-sm text-slate-500">
                  Payout details have not been submitted.
                </p>
              )}
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

export default function ArenaPayoutParticipantsPage() {
  return (
    <Suspense fallback={<main className="host-page" />}>
      <ArenaPayoutParticipantsContent />
    </Suspense>
  );
}
