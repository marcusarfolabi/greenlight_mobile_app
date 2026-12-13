import Image from "next/image";
import { DICEBEAR_GAMY_STYLES, getAvatarUrl } from "@/app/lib/game-avatar";

type ArenaPlayerAvatarProps = {
  name?: string | null;
  avatar?: string | null;
  className: string;
};

export function ArenaPlayerAvatar({
  name,
  avatar,
  className,
}: ArenaPlayerAvatarProps) {
  const savedStyle = DICEBEAR_GAMY_STYLES.find((style) => style === avatar);
  const displayName = name?.trim() || "Player";

  return (
    <span className={`${className} arena-player-avatar`}>
      {savedStyle ? (
        <Image
          src={getAvatarUrl(displayName, savedStyle)}
          alt={`${displayName} avatar`}
          width={44}
          height={44}
          unoptimized
        />
      ) : (
        displayName.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}
