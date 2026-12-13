"use client";

import { LogOut, Power, PowerOff, Share2, Volume2, VolumeX } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

type GuestArenaHeaderProps = {
  accessCode: string;
  joinUrl: string;
  status?: string;
  connected?: boolean;
  soundEnabled: boolean;
  soundLabel: string;
  logoutLabel?: string;
  onToggleSound: () => void | Promise<void>;
  onShare: () => void | Promise<void>;
  onLogout: () => void | Promise<void>;
  volume: number;
  volumeLabel: string;
  onVolumeChange: (volume: number) => void;
  className?: string;
};

export default function GuestArenaHeader({
  accessCode,
  joinUrl,
  status,
  connected = false,
  soundEnabled,
  soundLabel,
  logoutLabel = "Log out of arena",
  onToggleSound,
  onShare,
  onLogout,
  volume,
  volumeLabel,
  onVolumeChange,
  className = "",
}: GuestArenaHeaderProps) {
  return (
    <div className={`game-lobby__header ${className}`.trim()}>
      <div className="game-lobby__qr-code">
        <QRCodeSVG
          value={joinUrl}
          size={88}
          level="H"
          includeMargin
          title={`Scan to join arena ${accessCode}`}
        />
      </div>
        <div className="game-lobby__access">
        <strong>{accessCode || "----"}</strong>
        <p>Scan or enter code to join.</p>
      </div>
      <div className="game-lobby__header-actions">
        {/* {status && (
          <span
            className={`game-lobby__status${connected ? " game-lobby__status--connected" : ""}`}
            role="status"
            aria-label={status}
            title={status}
          >
            {connected ? (
              <Power size={16} aria-hidden="true" />
            ) : (
              <PowerOff size={16} aria-hidden="true" />
            )}
          </span>
        )} */}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? `Mute ${soundLabel}` : `Play ${soundLabel}`}
          title={soundEnabled ? `Mute ${soundLabel}` : `Play ${soundLabel}`}
        >
          {soundEnabled ? (
            <Volume2 size={16} aria-hidden="true" />
          ) : (
            <VolumeX size={16} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={onShare}
          aria-label="Share game join link"
          title="Share join link"
        >
          <Share2 size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onLogout}
          aria-label={logoutLabel}
          title="Log out"
        >
          <LogOut size={16} aria-hidden="true" />
        </button>
        <label
          className="game-lobby__volume"
          title={`${volumeLabel} ${volume}%`}
        >
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={volume}
            onChange={(event) => onVolumeChange(Number(event.target.value))}
            aria-label={volumeLabel}
          />
        </label>
      </div>
    </div>
  );
}
