"use client";

import { useEffect, useRef, useState } from "react";
import { Search, Trash2, Users } from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmModal } from "@/app/components/common/ConfirmModal";
import { ArenaPlayerAvatar } from "@/app/components/common/ArenaPlayerAvatar";
import { hostApi, type HostPlayer } from "@/app/lib/host-api";

const PAGE_SIZE = 10;

export default function PlayersPage() {
  const [players, setPlayers] = useState<HostPlayer[]>([]);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HostPlayer | null>(null);
  const [deleting, setDeleting] = useState(false);
  const requestVersion = useRef(0);

  useEffect(() => {
    let mounted = true;
    const version = ++requestVersion.current;
    hostApi
      .listPlayers(0, PAGE_SIZE, search)
      .then((data) => {
        if (mounted && version === requestVersion.current) {
          setPlayers(data);
          setTotalPlayers(data[0]?.total_players ?? data.length);
        }
      })
      .catch(() => {
        if (mounted && version === requestVersion.current) {
          toast.error("Could not load participants.");
        }
      })
      .finally(() => {
        if (mounted && version === requestVersion.current) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [search]);

  const loadMoreParticipants = async () => {
    const version = requestVersion.current;
    setLoadingMore(true);
    try {
      const nextPage = await hostApi.listPlayers(players.length, PAGE_SIZE, search);
      if (version !== requestVersion.current) return;
      setPlayers((current) => [...current, ...nextPage]);
      if (nextPage[0]?.total_players !== undefined) {
        setTotalPlayers(nextPage[0].total_players);
      }
    } catch {
      if (version === requestVersion.current) {
        toast.error("Could not load more participants. Please try again.");
      }
    } finally {
      if (version === requestVersion.current) setLoadingMore(false);
    }
  };

  const deleteParticipant = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await hostApi.deletePlayer(deleteTarget.id);
      setPlayers((current) =>
        current.filter((player) => player.id !== deleteTarget.id),
      );
      setTotalPlayers((current) => Math.max(0, current - 1));
      toast.success(`${deleteTarget.username || "Participant"} deleted from the leaderboard.`);
      setDeleteTarget(null);
    } catch {
      toast.error("Could not delete this participant. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main id="host-participants" className="host-page">
      <header id="host-participants-header" className="host-page__header">
        <div>
          <span className="host-eyebrow">Audience</span>
          <h1>Participants</h1>
          <p>Review participant performance across arenas.</p>
        </div>
      </header>
      <section id="host-participants-tools" className="host-toolbar">
        <label>
          <Search />
          <input
            value={search}
            onChange={(event) => {
              requestVersion.current += 1;
              setLoading(true);
              setLoadingMore(false);
              setSearch(event.target.value);
            }}
            placeholder="Search participants"
          />
        </label>
        <article>
          <Users />
          <div>
            <span>Total participants</span>
            <strong>{loading ? "—" : totalPlayers}</strong>
          </div>
        </article>
      </section>
      <section id="host-participants-list" className="host-section">
        {loading ? (
          <div className="host-loading">Loading participants...</div>
        ) : players.length === 0 ? (
          <article className="host-empty host-empty--compact">
            <Users />
            <h2>No participants found</h2>
            <p>Try another search or invite players to an arena.</p>
          </article>
        ) : (
          <>
            <div className="host-player-list">
              {players.map((player) => (
                <article
                  className="host-player-row host-player-row--deletable"
                  key={player.id}
                >
                  <ArenaPlayerAvatar
                    className="host-player-row__avatar"
                    name={player.username}
                    avatar={player.avatar}
                  />
                  <div>
                    <strong>{player.username || "Participant"}</strong>
                    <span>{player.arena_name || "Arena participant"}</span>
                  </div>
                  <b>{player.score ?? 0} pts</b>
                  <button
                    type="button"
                    className="host-danger-button"
                    aria-label={`Delete ${player.username || "participant"}`}
                    title="Delete participant"
                    onClick={() => setDeleteTarget(player)}
                    disabled={deleting}
                  >
                    <Trash2 />
                  </button>
                </article>
              ))}
            </div>
            <div className="host-player-pagination" aria-live="polite">
              <span>
                Showing {players.length} of {totalPlayers} participants
              </span>
              {players.length < totalPlayers && (
                <button
                  type="button"
                  className="host-primary-button"
                  onClick={loadMoreParticipants}
                  disabled={loading || loadingMore}
                >
                  {loadingMore ? "Loading participants..." : "Load more"}
                </button>
              )}
            </div>
          </>
        )}
      </section>
      <ConfirmModal
        open={deleteTarget !== null}
        title="Delete participant?"
        description={
          deleteTarget
            ? `${deleteTarget.username || "This participant"} and their scores, submitted payout details, and payout records will be permanently deleted and removed from the leaderboard.`
            : ""
        }
        confirmLabel="Delete participant"
        loading={deleting}
        onConfirm={deleteParticipant}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </main>
  );
}
