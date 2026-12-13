"use client";

import { useEffect, useState } from "react";
import { Search, Trash2, Users } from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmModal } from "@/app/components/common/ConfirmModal";
import { hostApi, type HostPlayer } from "@/app/lib/host-api";

export default function PlayersPage() {
  const [players, setPlayers] = useState<HostPlayer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<HostPlayer | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let mounted = true;
    hostApi
      .listPlayers(0, 100, search)
      .then((data) => {
        if (mounted) setPlayers(data);
      })
      .catch(() => {
        toast.error("Could not load participants.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [search]);

  const deleteParticipant = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await hostApi.deletePlayer(deleteTarget.id);
      setPlayers((current) =>
        current.filter((player) => player.id !== deleteTarget.id),
      );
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
              setLoading(true);
              setSearch(event.target.value);
            }}
            placeholder="Search participants"
          />
        </label>
        <article>
          <Users />
          <div>
            <span>Total</span>
            <strong>{loading ? "—" : players.length}</strong>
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
          <div className="host-player-list">
            {players.map((player) => (
              <article
                className="host-player-row host-player-row--deletable"
                key={player.id}
              >
                <span className="host-player-row__avatar">
                  {player.username?.slice(0, 1).toUpperCase() || "P"}
                </span>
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
