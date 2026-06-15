import type { Player } from "@/lib/types";

// Player customization. Cosmetics unlock as you earn trophies, giving the
// progression some teeth. Everything has a safe default so older/guest profiles
// without these fields still render fine.

export interface Cosmetic {
  key: string;
  label: string;
  /** Trophies required to unlock. */
  unlock: number;
}

export interface AccentCosmetic extends Cosmetic {
  color: string; // hex
}

export const ACCENTS: AccentCosmetic[] = [
  { key: "violet", label: "Violet", color: "#a78bfa", unlock: 0 },
  { key: "sky", label: "Sky", color: "#38bdf8", unlock: 0 },
  { key: "rose", label: "Rose", color: "#fb7185", unlock: 0 },
  { key: "emerald", label: "Emerald", color: "#34d399", unlock: 300 },
  { key: "amber", label: "Amber", color: "#fbbf24", unlock: 800 },
  { key: "fuchsia", label: "Fuchsia", color: "#e879f9", unlock: 1500 },
  { key: "crimson", label: "Crimson", color: "#ef4444", unlock: 3000 },
  { key: "gold", label: "Gold", color: "#facc15", unlock: 5000 },
];

export const BORDERS: Cosmetic[] = [
  { key: "none", label: "None", unlock: 0 },
  { key: "ring", label: "Ring", unlock: 0 },
  { key: "glow", label: "Glow", unlock: 400 },
  { key: "gradient", label: "Gradient", unlock: 1500 },
  { key: "holo", label: "Holographic", unlock: 3500 },
];

export const TITLES: Cosmetic[] = [
  { key: "fresh", label: "Fresh Account", unlock: 0 },
  { key: "pixel", label: "Pixel Pusher", unlock: 250 },
  { key: "div", label: "div Enjoyer", unlock: 500 },
  { key: "css", label: "CSS Sorcerer", unlock: 1000 },
  { key: "layout", label: "Layout King", unlock: 1800 },
  { key: "goblin", label: "Frontend Goblin", unlock: 2800 },
  { key: "certified", label: "Certified Mogger", unlock: 4000 },
  { key: "grand", label: "Grand Codemogger", unlock: 6000 },
];

export const DEFAULT_ACCENT = "violet";
export const DEFAULT_BORDER = "ring";
export const DEFAULT_TITLE = "fresh";

export function isUnlocked(item: Cosmetic, trophies: number): boolean {
  return trophies >= item.unlock;
}

export function accentColor(key: string | undefined): string {
  return ACCENTS.find((a) => a.key === key)?.color ?? ACCENTS[0].color;
}

export function titleLabel(key: string | undefined): string {
  return TITLES.find((t) => t.key === key)?.label ?? "";
}

export interface ResolvedCosmetics {
  accentKey: string;
  accent: string; // hex
  border: string;
  title: string; // label, "" if none
}

/** Resolve a player's cosmetics to concrete values, applying defaults. */
export function resolveCosmetics(p: Pick<Player, "accent" | "border" | "title">): ResolvedCosmetics {
  const accentKey = p.accent ?? DEFAULT_ACCENT;
  return {
    accentKey,
    accent: accentColor(accentKey),
    border: p.border ?? DEFAULT_BORDER,
    title: titleLabel(p.title ?? DEFAULT_TITLE),
  };
}
