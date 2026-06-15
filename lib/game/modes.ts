import type { BattleMode, ModeConfig } from "@/lib/types";

export const MODES: Record<BattleMode, ModeConfig> = {
  ranked: {
    id: "ranked",
    label: "Ranked",
    description: "2 minutes. Trophies on the line.",
    durationSeconds: 120,
    blind: false,
    remix: false,
  },
  casual: {
    id: "casual",
    label: "Casual",
    description: "2 minutes. No trophies, just vibes.",
    durationSeconds: 120,
    blind: false,
    remix: false,
  },
  speed: {
    id: "speed",
    label: "Speed Mog",
    description: "1 minute only. Pure chaos.",
    durationSeconds: 60,
    blind: false,
    remix: false,
  },
  theme: {
    id: "theme",
    label: "Theme Mog",
    description: "2 minutes. Every prompt follows a daily theme.",
    durationSeconds: 120,
    blind: false,
    remix: false,
  },
  blind: {
    id: "blind",
    label: "Blind Mog",
    description: "2 minutes. No live preview — see your site only at the end.",
    durationSeconds: 120,
    blind: true,
    remix: false,
  },
  remix: {
    id: "remix",
    label: "Remix Mog",
    description: "2 minutes. Improve a broken website.",
    durationSeconds: 120,
    blind: false,
    remix: true,
  },
};

export function getMode(id: string): ModeConfig {
  return MODES[(id as BattleMode)] ?? MODES.ranked;
}

/** Modes that affect ranked trophies. */
export function isRankedMode(id: BattleMode): boolean {
  return id === "ranked";
}
