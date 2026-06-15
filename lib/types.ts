// Shared domain types for Codemogger.

/** The three editable source buffers that make up a submission. */
export interface SubmissionFiles {
  html: string;
  css: string;
  js: string;
}

/** A battle challenge handed to both players. */
export interface Challenge {
  id: string;
  /** Short title, e.g. "Futuristic Calculator". */
  title: string;
  /** Full instruction shown to players. */
  prompt: string;
  /** Optional daily-mode theme this prompt belongs to. */
  theme?: string;
}

export type BattleMode = "ranked" | "casual" | "speed" | "theme" | "blind" | "remix";

export interface ModeConfig {
  id: BattleMode;
  label: string;
  description: string;
  /** Match duration in seconds. */
  durationSeconds: number;
  /** Hide live preview from the author while coding (Blind Mog). */
  blind: boolean;
  /** Start both players from a broken seed instead of blank (Remix Mog). */
  remix: boolean;
}

/** A captured, frozen submission ready for judging. */
export interface Submission {
  playerId: string;
  files: SubmissionFiles;
  /** PNG data URL captured from the rendered submission inside the sandbox. */
  screenshot: string | null;
}

export interface Player {
  id: string;
  username: string;
  avatar: string; // emoji or initial-based avatar token
  trophies: number;
  wins: number;
  losses: number;
  /** Current consecutive-win streak. */
  streak: number;
  /** True for the simulated opponent until real realtime matchmaking is wired. */
  isBot?: boolean;
  // ---- Cosmetics (see lib/game/cosmetics.ts). All optional with safe defaults. ----
  /** Accent color theme key. */
  accent?: string;
  /** Avatar border style key. */
  border?: string;
  /** Selected display title. */
  title?: string;
  /** Short profile bio. */
  bio?: string;
}

export const JUDGE_CATEGORIES = [
  "visualDesign",
  "creativity",
  "functionality",
  "promptAdherence",
  "polish",
] as const;

export type JudgeCategory = (typeof JUDGE_CATEGORIES)[number];

/** Weighting per the product spec (sums to 1.0). */
export const CATEGORY_WEIGHTS: Record<JudgeCategory, number> = {
  visualDesign: 0.3,
  creativity: 0.25,
  functionality: 0.2,
  promptAdherence: 0.15,
  polish: 0.1,
};

export const CATEGORY_LABELS: Record<JudgeCategory, string> = {
  visualDesign: "Visual Design",
  creativity: "Creativity",
  functionality: "Functionality",
  promptAdherence: "Prompt Adherence",
  polish: "Polish",
};

/** Per-submission scorecard, each category scored 0–100. */
export interface ScoreCard {
  categories: Record<JudgeCategory, number>;
  /** Weighted overall, 0–100. */
  overall: number;
}

export interface Judgement {
  a: ScoreCard;
  b: ScoreCard;
  /** "a" | "b" — which submission won. */
  winner: "a" | "b";
  /** Human-readable explanation of the verdict. */
  reasoning: string;
  /** True when produced by the offline heuristic rather than a real model. */
  mocked: boolean;
}

export interface BattleRecord {
  id: string;
  mode: BattleMode;
  challenge: Challenge;
  you: Submission;
  opponent: Submission;
  youPlayer: Player;
  opponentPlayer: Player;
  judgement: Judgement;
  /** Did the local player win? */
  youWon: boolean;
  /** Trophy delta applied to the local player. */
  trophyDelta: number;
  createdAt: number; // epoch ms
}
