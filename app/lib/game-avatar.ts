export const DICEBEAR_GAMY_STYLES = [
  "pixel-art",
  "pixel-art-neutral",
  "adventurer",
  "adventurer-neutral",
  "bottts",
  "bottts-neutral",
  "big-ears",
  "big-ears-neutral",
  "lorelei",
  "lorelei-neutral",
  "avataaars",
  "avataaars-neutral",
  "micah",
  "miniavs",
  "croodles",
  "croodles-neutral",
  "open-peeps",
  "fun-emoji",
] as const;

export function getDeterministicAvatarIndex(seed: string) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = seed.charCodeAt(index) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % DICEBEAR_GAMY_STYLES.length;
}

export function getAvatarUrl(name: string, style: string) {
  return `https://api.dicebear.com/10.x/${style}/svg?seed=${encodeURIComponent(name || "arena-player")}`;
}
