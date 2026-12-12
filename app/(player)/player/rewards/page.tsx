"use client";

import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { playerApi, type ScoreEntry } from "@/app/lib/player-api";

export default function PlayerRewardsPage() {
  const [data, setData] = useState<ScoreEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    playerApi.listRewards().then(setData).catch(() => setError("Could not load your rewards.")).finally(() => setLoading(false));
  }, []);

  return (
    <main id="player-rewards" className="player-page player-page--narrow">
      <header className="player-page__header"><div><span className="player-eyebrow">Leaderboard</span><h1>Rewards</h1><p>Review rankings and performance across arenas.</p></div></header>

      {loading ? (
        <div className="player-loading">Loading leaderboard...</div>
      ) : error ? (
        <article className="player-empty"><Trophy /><h2>Leaderboard unavailable</h2><p>{error}</p></article>
      ) : data.length === 0 ? (
        <article className="player-empty"><Trophy /><h2>No rewards yet</h2><p>Finish an arena to appear on the leaderboard.</p></article>
      ) : (
        <div className="player-reward-list">
          {data.map((row) => (
            <article className="player-reward-row" key={row.player_id}>
              <span className={row.rank <= 3 ? "player-reward-row__rank player-reward-row__rank--top" : "player-reward-row__rank"}>{row.rank}</span>
              <div><strong>{row.username}</strong><span>{row.answers_correct}/{row.answers_total} correct</span></div>
              <div className="player-reward-row__score"><strong>{row.total_score}</strong><span>{row.accuracy_percentage}% accuracy</span></div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
