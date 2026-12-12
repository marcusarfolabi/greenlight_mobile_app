import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function ArenaBackButton({ arenaId }: { arenaId: string }) {
  const href = `/host/arenas/manage?arenaId=${encodeURIComponent(arenaId)}`;

  return (
    <Link className="arena-back-button" href={href}>
      <ArrowLeft />
      <span>Back to arena</span>
    </Link>
  );
}
