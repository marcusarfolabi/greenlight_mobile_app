"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  Bot,
  CircleHelp,
  Clock3,
  Gamepad2,
  History,
  Palette,
  Sparkles,
  Users,
} from "lucide-react";
import {
  hostApi,
  type ArenaTokenUsageLog,
  type OrganizationUsageSummary,
} from "@/app/lib/host-api";

const USAGE_PAGE_SIZE = 10;

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function formatLimit(used: number, limit: number | null, unit: string, hasPlan: boolean) {
  if (!hasPlan) return `${used.toLocaleString()} ${unit}`;
  if (limit === null) return `${used.toLocaleString()} / Unlimited`;
  return `${used.toLocaleString()} / ${limit.toLocaleString()} ${unit}`;
}

function getProgress(used: number, limit: number | null) {
  if (limit === null || limit <= 0) return 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

export default function AIUsagePage() {
  const [usage, setUsage] = useState<OrganizationUsageSummary | null>(null);
  const [logs, setLogs] = useState<ArenaTokenUsageLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [arenaLoading, setArenaLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [arenaHasMore, setArenaHasMore] = useState(false);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [error, setError] = useState("");
  const [arenaError, setArenaError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    hostApi
      .getOrganizationUsage(0, USAGE_PAGE_SIZE)
      .then((data) => {
        if (active) {
          setUsage(data);
          setArenaHasMore(data.arenas.length < data.arenas_used);
        }
      })
      .catch(() => {
        if (active) setError("Could not load subscription usage.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    hostApi
      .getTokenUsageLogs(0, USAGE_PAGE_SIZE)
      .then((data) => {
        if (active) {
          setLogs(data);
          setHistoryHasMore(data.length === USAGE_PAGE_SIZE);
        }
      })
      .catch(() => {
        if (active) setHistoryError("Could not load AI activity history.");
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const loadMoreArenas = async () => {
    if (!usage || arenaLoading || !arenaHasMore) return;

    const offset = usage.arenas.length;
    setArenaLoading(true);
    setArenaError("");
    try {
      const nextPage = await hostApi.getOrganizationUsage(
        offset,
        USAGE_PAGE_SIZE,
      );
      setUsage((current) =>
        current
          ? {
              ...current,
              arenas: [...current.arenas, ...nextPage.arenas],
              arenas_used: nextPage.arenas_used,
            }
          : current,
      );
      setArenaHasMore(offset + nextPage.arenas.length < nextPage.arenas_used);
    } catch {
      setArenaError("Could not load more arena usage. Please try again.");
    } finally {
      setArenaLoading(false);
    }
  };

  const loadMoreHistory = async () => {
    if (historyLoading || !historyHasMore) return;

    setHistoryLoading(true);
    setHistoryError("");
    try {
      const nextLogs = await hostApi.getTokenUsageLogs(
        logs.length,
        USAGE_PAGE_SIZE,
      );
      setLogs((current) => [...current, ...nextLogs]);
      setHistoryHasMore(nextLogs.length === USAGE_PAGE_SIZE);
    } catch {
      setHistoryError("Could not load more AI activity.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const hasPlan = usage?.plan_name !== null && usage?.plan_name !== undefined;
  const currentPeriodStart = usage?.ai_period_start
    ? formatDate(usage.ai_period_start)
    : null;

  return (
    <main id="host-usage" className="host-page">
      <header id="host-usage-header" className="host-page__header">
        <div>
          <span className="host-eyebrow">Workspace</span>
          <h1>Usage</h1>
          <p>Review your plan limits, current usage, and AI activity history.</p>
        </div>
        <Link className="host-primary-button usage-billing-link" href="/host/billing">
          View plans
        </Link>
      </header>

      {loading ? (
        <div className="host-loading" aria-live="polite">
          Loading workspace usage...
        </div>
      ) : error || !usage ? (
        <article className="host-empty usage-load-error">
          <CircleHelp aria-hidden="true" />
          <h2>Usage is unavailable</h2>
          <p>{error || "No usage information was returned."}</p>
          <button
            className="host-primary-button"
            type="button"
            onClick={() => {
              setLoading(true);
              setArenaLoading(false);
              setHistoryLoading(true);
              setError("");
              setArenaError("");
              setHistoryError("");
              setReloadKey((key) => key + 1);
            }}
          >
            Try again
          </button>
        </article>
      ) : (
        <>
          <section className="usage-overview" aria-label="Plan usage overview">
            <article className="usage-card">
              <span className="usage-card__icon"><Gamepad2 aria-hidden="true" /></span>
              <div className="usage-card__content">
                <span>Arenas</span>
                <strong>
                  {formatLimit(usage.arenas_used, usage.max_arenas, "arenas", hasPlan)}
                </strong>
                <p>{usage.plan_name || "No active subscription"}</p>
                {usage.max_arenas !== null && usage.max_arenas > 0 && (
                  <div
                    className="usage-progress"
                    role="progressbar"
                    aria-label="Arena limit used"
                    aria-valuemin={0}
                    aria-valuemax={usage.max_arenas}
                    aria-valuenow={Math.min(usage.arenas_used, usage.max_arenas)}
                  >
                    <span
                      style={{
                        width: `${getProgress(usage.arenas_used, usage.max_arenas)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </article>

            <article className="usage-card">
              <span className="usage-card__icon"><Users aria-hidden="true" /></span>
              <div className="usage-card__content">
                <span>Players in current runs</span>
                <strong>{usage.players_used.toLocaleString()}</strong>
                <p>
                  {usage.max_players === null
                    ? hasPlan
                      ? "Unlimited per arena"
                      : "No active subscription"
                    : `Plan limit: ${usage.max_players.toLocaleString()} per arena`}
                </p>
              </div>
            </article>

            <article className="usage-card">
              <span className="usage-card__icon"><Sparkles aria-hidden="true" /></span>
              <div className="usage-card__content">
                <span>AI tokens this period</span>
                <strong>
                  {usage.ai_tokens_limit === null
                    ? `${usage.ai_tokens_used.toLocaleString()} used`
                    : `${usage.ai_tokens_used.toLocaleString()} / ${usage.ai_tokens_limit.toLocaleString()}`}
                </strong>
                <p>
                  {usage.ai_tokens_remaining === null
                    ? "No active monthly allowance"
                    : `${usage.ai_tokens_remaining.toLocaleString()} remaining`}
                  {currentPeriodStart ? ` · Started ${currentPeriodStart}` : ""}
                </p>
                {usage.ai_tokens_limit !== null && usage.ai_tokens_limit > 0 && (
                  <div
                    className="usage-progress"
                    role="progressbar"
                    aria-label="AI token allowance used"
                    aria-valuemin={0}
                    aria-valuemax={usage.ai_tokens_limit}
                    aria-valuenow={Math.min(
                      usage.ai_tokens_used,
                      usage.ai_tokens_limit,
                    )}
                  >
                    <span
                      style={{
                        width: `${getProgress(usage.ai_tokens_used, usage.ai_tokens_limit)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </article>

            <article className="usage-card">
              <span className="usage-card__icon"><Palette aria-hidden="true" /></span>
              <div className="usage-card__content">
                <span>Custom themes</span>
                <strong>
                  {usage.custom_themes_tracked
                    ? formatLimit(
                        usage.custom_themes_used ?? 0,
                        usage.max_custom_themes,
                        "themes",
                        hasPlan,
                      )
                    : "Not tracked"}
                </strong>
                <p>
                  {usage.custom_themes_tracked
                    ? "Saved custom themes"
                    : usage.max_custom_themes === null
                      ? "No plan limit available"
                      : `Plan limit: ${usage.max_custom_themes} · saved-theme records are not available`}
                </p>
              </div>
            </article>
          </section>

          <section className="host-section" aria-labelledby="usage-arenas-title">
            <div className="host-section__heading">
              <div>
                <span>Per arena</span>
                <h2 id="usage-arenas-title">Arena usage</h2>
              </div>
            </div>
            {usage.arenas.length === 0 ? (
              <article className="host-empty host-empty--compact">
                <Gamepad2 aria-hidden="true" />
                <p>No arenas have been created for this workspace.</p>
              </article>
            ) : (
              <>
                <div className="usage-arena-list">
                  {usage.arenas.map((arena) => (
                    <article className="usage-arena-row" key={arena.arena_id}>
                      <div className="usage-arena-row__identity">
                        <strong>{arena.arena_name}</strong>
                        <span>Created {formatDate(arena.created_at)}</span>
                      </div>
                      <div className="usage-arena-row__metrics">
                        <span>
                          <Users aria-hidden="true" />
                          {arena.players_used}
                          {usage.max_players === null
                            ? hasPlan
                              ? " / Unlimited players"
                              : " players"
                            : ` / ${usage.max_players} players`}
                        </span>
                        <span>
                          <Sparkles aria-hidden="true" />
                          {arena.ai_tokens_used.toLocaleString()} AI tokens used
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="usage-pagination" aria-live="polite">
                  <span>
                    Showing {usage.arenas.length} of {usage.arenas_used} arenas
                  </span>
                  {arenaError && (
                    <p className="usage-history-error">{arenaError}</p>
                  )}
                  {arenaHasMore && (
                    <button
                      className="host-primary-button usage-load-more"
                      type="button"
                      onClick={loadMoreArenas}
                      disabled={arenaLoading}
                    >
                      {arenaLoading ? "Loading arenas..." : "Load more arenas"}
                    </button>
                  )}
                </div>
              </>
            )}
          </section>

          <section className="host-section" aria-labelledby="usage-history-title">
            <div className="host-section__heading">
              <div>
                <span>Recorded activity</span>
                <h2 id="usage-history-title">AI usage history</h2>
              </div>
            </div>
            {historyError && <p className="usage-history-error">{historyError}</p>}
            {!historyLoading && logs.length === 0 && !historyError ? (
              <article className="host-empty host-empty--compact">
                <History aria-hidden="true" />
                <p>No AI usage activity has been recorded yet.</p>
              </article>
            ) : logs.length > 0 ? (
              <>
                <div className="usage-history-list">
                  {logs.map((log) => (
                    <article className="usage-history-row" key={log.id}>
                      <span className="usage-history-row__icon">
                        {log.operation.includes("preview") ? (
                          <Bot aria-hidden="true" />
                        ) : (
                          <Activity aria-hidden="true" />
                        )}
                      </span>
                      <div className="usage-history-row__details">
                        <strong>
                          {log.arena_name ||
                            (log.arena_id
                              ? `Arena ${log.arena_id.slice(0, 8)}`
                              : "AI question preview")}
                        </strong>
                        <span>
                          {log.operation.replaceAll("_", " ")} ·{" "}
                          {formatDate(log.created_at)}
                        </span>
                      </div>
                      <b>{log.tokens_used.toLocaleString()} tokens</b>
                    </article>
                  ))}
                </div>
                <div className="usage-pagination" aria-live="polite">
                  <span>
                    Showing {logs.length} AI activity records
                    {historyHasMore ? " loaded" : ""}
                  </span>
                </div>
              </>
            ) : null}
            {historyLoading && logs.length === 0 && (
              <div className="host-loading" aria-live="polite">
                Loading AI history...
              </div>
            )}
            {historyHasMore && (
              <button
                className="host-primary-button usage-load-more"
                type="button"
                onClick={loadMoreHistory}
                disabled={historyLoading}
              >
                {historyLoading ? (
                  <>
                    <Clock3 aria-hidden="true" />
                    Loading history...
                  </>
                ) : (
                  "Load more activity"
                )}
              </button>
            )}
          </section>
        </>
      )}
    </main>
  );
}
