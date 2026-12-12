import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";

export function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
  href,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone: "blue" | "yellow" | "pink" | "green";
  href: string;
}) {
  return (
    <Link
      className={`metric-card metric-card--${tone}`}
      href={href}
      aria-label={`Open ${label}`}
    >
      <div className="metric-card__glow" aria-hidden="true" />
      <span className="metric-card__icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="metric-card__body">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <span className="metric-card__action" aria-hidden="true">
        <ArrowRight />
      </span>
    </Link>
  );
}
