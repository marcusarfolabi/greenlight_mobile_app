import Link from "next/link";
import { ArrowRight, Gamepad2, Users } from "lucide-react";

export type ArenaCardProps = {
  id: string | number;
  name: string;
  href: string;
  isPublic?: boolean;
  accessCode?: number;
  questionCount?: number;
  playerCount?: number;
  actionLabel?: string;
  variant?: "host" | "player";
};

export function ArenaCard({
  id,
  name,
  href,
  isPublic,
  accessCode,
  questionCount = 0,
  playerCount = 0,
  actionLabel,
  variant = "player",
}: ArenaCardProps) {
  const defaultAction = variant === "host" ? "Manage arena" : "Enter arena";

  return (
    <Link
      id={`arena-card-${id}`}
      className={`arena-card arena-card--${variant}`}
      href={href}
      aria-label={`${actionLabel || defaultAction}: ${name}`}
    >
      <div className="arena-card__glow" aria-hidden="true" />
      <div className="arena-card__top">
        <span className="arena-card__status">
          <span aria-hidden="true" />
          {isPublic ? "Public" : "Private"}
        </span>
        {accessCode ? <strong>#{accessCode}</strong> : <strong>Live</strong>}
      </div>

      <div className="arena-card__body">
        <span className="arena-card__icon" aria-hidden="true">
          <Gamepad2 />
        </span>
        <h2>{name}</h2>
      </div>

      <div className="arena-card__meta">
        <span><Gamepad2 /> {questionCount} questions</span>
        <span><Users /> {playerCount} players</span>
      </div>

      <span className="arena-card__action">
        {actionLabel || defaultAction}
        <ArrowRight />
      </span>
    </Link>
  );
}
