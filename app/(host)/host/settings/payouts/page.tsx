"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import axios from "axios";
import { Save } from "lucide-react";
import toast from "react-hot-toast";
import ArenaInputCheck from "@/app/components/common/ArenaInputCheck";
import { ArenaSelect } from "@/app/components/common/ArenaSelect";
import {
  hostApi,
  type ArenaPayoutDetailsConfig,
  type ArenaSummary,
} from "@/app/lib/host-api";

const positionOptions = [
  { value: "1st", label: "1st place" },
  { value: "2nd", label: "2nd place" },
  { value: "3rd", label: "3rd place" },
  { value: "top_5", label: "Top 5" },
  { value: "top_10", label: "Top 10" },
  { value: "top_15", label: "Top 15" },
  { value: "top_20", label: "Top 20" },
  { value: "top_25", label: "Top 25" },
  { value: "top_30", label: "Top 30" },
  { value: "top_35", label: "Top 35" },
  { value: "top_40", label: "Top 40" },
  { value: "top_45", label: "Top 45" },
  { value: "top_50", label: "Top 50" },
  { value: "participants", label: "All participants" },
];

type PayoutConfigLoadState =
  | {
      arenaId: string;
      status: "success";
      config: ArenaPayoutDetailsConfig;
    }
  | { arenaId: string; status: "error" }
  | null;

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ detail?: string }>(error)) {
    return error.response?.data?.detail || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export default function PayoutSettingsPage() {
  const [arenas, setArenas] = useState<ArenaSummary[]>([]);
  const [selectedArenaId, setSelectedArenaId] = useState("");
  const [arenaListLoading, setArenaListLoading] = useState(true);
  const [arenaListError, setArenaListError] = useState(false);
  const [payoutConfigLoadState, setPayoutConfigLoadState] =
    useState<PayoutConfigLoadState>(null);
  const [savingPositions, setSavingPositions] = useState(false);

  useEffect(() => {
    let active = true;

    hostApi
      .listArenas(0, 100)
      .then((items) => {
        if (!active) return;
        setArenas(items);
        setSelectedArenaId((current) => current || items[0]?.id || "");
      })
      .catch((error: unknown) => {
        console.error("Failed to load arenas for payout configuration", error);
        if (active) setArenaListError(true);
      })
      .finally(() => {
        if (active) setArenaListLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedArenaId) {
      return;
    }

    let active = true;

    hostApi
      .getArenaPayoutDetailPositions(selectedArenaId)
      .then((config) => {
        if (active) {
          setPayoutConfigLoadState({
            arenaId: selectedArenaId,
            status: "success",
            config,
          });
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to load arena payout positions", error);
        if (active) {
          setPayoutConfigLoadState({
            arenaId: selectedArenaId,
            status: "error",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedArenaId]);

  const currentPayoutConfigLoadState =
    payoutConfigLoadState?.arenaId === selectedArenaId
      ? payoutConfigLoadState
      : null;
  const configLoading =
    Boolean(selectedArenaId) && !currentPayoutConfigLoadState;
  const configError = currentPayoutConfigLoadState?.status === "error";
  const payoutConfig =
    currentPayoutConfigLoadState?.status === "success"
      ? currentPayoutConfigLoadState.config
      : null;

  const updatePosition = (position: string, checked: boolean) => {
    setPayoutConfigLoadState((current) => {
      if (
        !current ||
        current.arenaId !== selectedArenaId ||
        current.status !== "success"
      ) {
        return current;
      }
      const positions = new Set(current.config.positions);
      if (checked) positions.add(position);
      else positions.delete(position);
      return {
        arenaId: current.arenaId,
        status: "success",
        config: {
          ...current.config,
          positions: positionOptions
            .filter((option) => positions.has(option.value))
            .map((option) => option.value),
        },
      };
    });
  };

  const saveArenaPositions = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedArenaId || !payoutConfig) return;

    setSavingPositions(true);
    try {
      const updated = await hostApi.updateArenaPayoutDetailPositions(
        selectedArenaId,
        payoutConfig.positions,
      );
      setPayoutConfigLoadState({
        arenaId: selectedArenaId,
        status: "success",
        config: updated,
      });
      toast.success("Arena payout positions saved.");
    } catch (error: unknown) {
      toast.error(
        getErrorMessage(error, "Could not save arena payout positions."),
      );
    } finally {
      setSavingPositions(false);
    }
  };

  const useOrganizationDefaults = async () => {
    if (!selectedArenaId) return;

    setSavingPositions(true);
    try {
      const updated = await hostApi.updateArenaPayoutDetailPositions(
        selectedArenaId,
        null,
      );
      setPayoutConfigLoadState({
        arenaId: selectedArenaId,
        status: "success",
        config: updated,
      });
      toast.success("Organization payout rules restored for this arena.");
    } catch (error: unknown) {
      toast.error(
        getErrorMessage(error, "Could not restore organization payout rules."),
      );
    } finally {
      setSavingPositions(false);
    }
  };

  return (
    <main id="settings-payouts" className="host-page host-page--narrow">
      <header className="host-page__header">
        <div>
          <span className="host-eyebrow">Payments</span>
          <h1>Payouts</h1>
          <p>Choose which finishing positions can submit payout details.</p>
        </div>
      </header>

      <section className="host-section">
        <div className="host-section__heading">
          <div>
            <span>Eligibility</span>
            <h2>Request payout details by arena</h2>
          </div>
        </div>
        <p className="host-form__hint">
          Select an arena, then choose positions that may submit payout details
          after a completed game. This configures eligibility only; it does not
          set reward amounts or make payments.
        </p>

        {arenaListLoading ? (
          <div className="host-loading">Loading arenas...</div>
        ) : arenaListError ? (
          <p className="host-form__error" role="alert">
            Arenas could not be loaded. Please try again.
          </p>
        ) : arenas.length === 0 ? (
          <article className="host-empty host-empty--compact">
            <h3>No arenas yet</h3>
            <p>Create an arena before configuring payout eligibility.</p>
            <Link href="/host/arenas/setup" className="host-primary-button">
              Create an arena
            </Link>
          </article>
        ) : (
          <>
            <ArenaSelect
              label="Arena"
              name="payout_arena"
              options={arenas.map((arena) => ({
                value: arena.id,
                label: arena.arena_name,
              }))}
              value={selectedArenaId}
              onChange={setSelectedArenaId}
              placeholder="Select an arena"
            />

            {configLoading ? (
              <div className="host-loading">Loading payout positions...</div>
            ) : configError ? (
              <p className="host-form__error" role="alert">
                Payout positions could not be loaded for this arena.
              </p>
            ) : payoutConfig ? (
              <form
                className="host-form arena-payout-position-form"
                onSubmit={saveArenaPositions}
              >
                <p className="host-form__hint">
                  {payoutConfig.uses_arena_positions
                    ? payoutConfig.positions.length
                      ? "Custom positions are set for this arena."
                      : "Payout detail requests are disabled for this arena."
                    : payoutConfig.positions.length
                      ? "No arena-specific setup exists yet. Organization positions are preselected; save to create custom positions for this arena."
                      : "No payout positions are configured for this arena yet. Select positions below to create an arena-specific setup."}
                </p>
                <div className="arena-payout-position-grid">
                  {positionOptions.map((option) => (
                    <ArenaInputCheck
                      key={option.value}
                      id={`payout-position-${option.value}`}
                      label={option.label}
                      checked={payoutConfig.positions.includes(option.value)}
                      onChange={(checked) =>
                        updatePosition(option.value, checked)
                      }
                    />
                  ))}
                </div>
                <div className="arena-payout-position-actions">
                  <button
                    className="host-primary-button"
                    type="submit"
                    disabled={savingPositions}
                  >
                    <Save />
                    {savingPositions
                      ? "Saving..."
                      : payoutConfig.uses_arena_positions
                        ? "Save positions"
                        : "Create arena setup"}
                  </button>
                 

                  <span role="status">
                    {payoutConfig.payout_details_requested
                      ? "Players will be asked for payout details."
                      : "Payout details are not requested for this arena."}
                  </span>
                </div>
              </form>
            ) : null}
          </>
        )}
      </section>
    </main>
  );
}
