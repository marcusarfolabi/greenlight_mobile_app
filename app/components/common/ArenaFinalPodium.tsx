"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Crown, Trophy } from "lucide-react";
import { ArenaPlayerAvatar } from "@/app/components/common/ArenaPlayerAvatar";

export type ArenaFinalResultRow = {
  player_id: number;
  username: string | null;
  avatar?: string | null;
  total_score: number;
  answers_correct?: number;
  answers_total?: number;
  accuracy_percentage?: number;
  rank: number | null;
  payout_eligible?: boolean;
};

export function ArenaFinalPodium({
  rows,
}: {
  rows: ArenaFinalResultRow[];
}) {
  const reduceMotion = useReducedMotion();
  const rankedRows = rows
    .map((row, index) => ({ ...row, rank: row.rank ?? index + 1 }))
    .sort((a, b) => a.rank - b.rank);
  const podium = [2, 1, 3]
    .map((rank) => rankedRows.find((row) => row.rank === rank))
    .filter((row): row is (typeof rankedRows)[number] => Boolean(row));
  const remaining = rankedRows.filter((row) => row.rank > 3);

  return (
    <section className="arena-final-results" aria-label="Final arena results">
      <header className="arena-final-results__header">
        <span>
          <Trophy aria-hidden="true" />
          Arena complete
        </span>
        <h1>Final podium</h1>
        <p>Final scores are in. Congratulations to everyone who played.</p>
      </header>

      {podium.length ? (
        <div className="arena-final-podium">
          {podium.map((row, index) => (
            <motion.article
              key={row.player_id}
              className={`arena-final-podium__place arena-final-podium__place--${row.rank}`}
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduceMotion ? 0 : index * 0.12 }}
            >
              <span className="arena-final-podium__crown" aria-hidden="true">
                {row.rank === 1 ? <Crown /> : <Trophy />}
              </span>
              <ArenaPlayerAvatar
                className="arena-final-podium__avatar"
                name={row.username}
                avatar={row.avatar}
              />
              <strong className="arena-final-podium__name">
                {row.username || "Player"}
              </strong>
              <span className="arena-final-podium__score">
                {row.total_score.toLocaleString()} <small>pts</small>
              </span>
              {row.payout_eligible && (
                <small className="arena-final-podium__eligibility">
                  Payout details requested
                </small>
              )}
              <div className="arena-final-podium__step">
                <strong>{row.rank}</strong>
                <span>{row.rank === 1 ? "Champion" : "Place"}</span>
              </div>
            </motion.article>
          ))}
        </div>
      ) : (
        <p className="arena-final-results__empty">No players joined this arena.</p>
      )}

      {remaining.length > 0 && (
        <section className="arena-final-list" aria-label="Other final rankings">
          <div className="arena-final-list__heading">
            <h2>Final rankings</h2>
            <span>{remaining.length} players</span>
          </div>
          <ol>
            {remaining.map((row) => (
              <li key={row.player_id}>
                <strong className="arena-final-list__rank">{row.rank}</strong>
                <ArenaPlayerAvatar
                  className="arena-final-list__avatar"
                  name={row.username}
                  avatar={row.avatar}
                />
                <span className="arena-final-list__name">
                  {row.username || "Player"}
                  {row.payout_eligible && (
                    <small>Payout details requested</small>
                  )}
                </span>
                <strong className="arena-final-list__score">
                  {row.total_score.toLocaleString()} <small>pts</small>
                </strong>
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}
