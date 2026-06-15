import type { Challenge } from "@/lib/types";

interface PromptSeed {
  title: string;
  prompt: string;
  theme?: string;
}

// Frontend-only challenges. Rules are enforced both socially (in the prompt) and
// technically (the sandbox blocks network / storage). See lib/sandbox/template.ts.
const RULES =
  "Frontend only — no external APIs, no backend, no databases. Everything must run locally in the browser.";

export const PROMPT_BANK: PromptSeed[] = [
  { title: "Weather Dashboard", prompt: "Build a weather dashboard. Invent the data — make it gorgeous." },
  { title: "Habit Tracker", prompt: "Create a habit tracker that makes people actually want to use it." },
  { title: "Futuristic Calculator", prompt: "Make a futuristic calculator. Lean into the sci-fi." },
  { title: "Pokémon Card Generator", prompt: "Design a Pokémon-style card generator with randomized cards." },
  { title: "Fake Startup Landing Page", prompt: "Create a fake startup landing page that looks fundable." },
  { title: "Music Player UI", prompt: "Build a music player UI with playful controls and visualizer." },
  { title: "Productivity Timer", prompt: "Design a productivity / focus timer that feels premium." },
  { title: "Neon Snake Game", prompt: "Build a tiny playable Snake game with neon styling.", theme: "Gaming" },
  { title: "Spaceship Cockpit", prompt: "Design an interactive spaceship cockpit dashboard.", theme: "Space" },
  { title: "Cyberpunk Terminal", prompt: "Make a cyberpunk hacker terminal with live typing effects.", theme: "Cyberpunk" },
  { title: "Retro Boombox", prompt: "Build a retro 80s boombox UI with animated equalizer.", theme: "Retro" },
  { title: "Kanban Board", prompt: "Create a draggable kanban productivity board.", theme: "Productivity" },
  { title: "Galaxy Generator", prompt: "Generate an animated procedural galaxy on a canvas.", theme: "Space" },
  { title: "Tip Calculator", prompt: "Make the most delightful tip-splitting calculator imaginable." },
];

// Themes used by Theme Mog. The active theme rotates daily (see pickChallenge).
export const THEMES = ["Cyberpunk", "Space", "Gaming", "Productivity", "Retro"] as const;

/** Deterministic 32-bit hash so both players in a match get the same prompt. */
function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function toChallenge(seed: PromptSeed, salt: string): Challenge {
  return {
    id: `c_${hashString(seed.title + salt).toString(36)}`,
    title: seed.title,
    prompt: `${seed.prompt}\n\n${RULES}`,
    theme: seed.theme,
  };
}

/**
 * Pick a challenge deterministically from a seed (the match id) so both players
 * receive the identical prompt without coordination. `theme` filters the bank.
 */
export function pickChallenge(matchSeed: string, theme?: string): Challenge {
  const pool = theme
    ? PROMPT_BANK.filter((p) => p.theme === theme)
    : PROMPT_BANK;
  const usable = pool.length > 0 ? pool : PROMPT_BANK;
  const idx = hashString(matchSeed) % usable.length;
  return toChallenge(usable[idx], matchSeed);
}

/** Today's rotating Theme-Mog theme, derived from the date (UTC day). */
export function themeOfTheDay(dayEpoch: number): string {
  return THEMES[dayEpoch % THEMES.length];
}
