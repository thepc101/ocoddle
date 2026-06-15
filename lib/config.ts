// Central tunables and limits. Keeping limits here makes the security review
// surface (size caps, durations) easy to audit in one place.

export const LIMITS = {
  /** Max characters accepted for any single source buffer (DoS / payload guard). */
  MAX_FILE_CHARS: 100_000,
  /** Max bytes for a screenshot data URL accepted by the judge API. */
  MAX_SCREENSHOT_BYTES: 4_000_000,
  /** Max characters for an AI-assist instruction. */
  MAX_ASSIST_CHARS: 2_000,
  /** Max characters of source we forward to the judge model per submission. */
  MAX_JUDGE_CODE_CHARS: 24_000,
} as const;

export const STORAGE_KEY = "ocoddle.store.v1";

/** Every player starts from zero and grinds up. */
export const STARTING_TROPHIES = 0;

/** Hard ceiling — trophies cap out here. */
export const MAX_TROPHIES = 10_000;

/** Clamp a trophy value into the valid [0, MAX] range. */
export function clampTrophies(t: number): number {
  return Math.max(0, Math.min(MAX_TROPHIES, Math.round(t)));
}

/**
 * Anti-cheat: if a player hides/closes their tab for longer than this during a
 * live battle, they forfeit and the opponent wins.
 */
export const FORFEIT_TIMEOUT_MS = 30_000;

/** Heartbeat cadence for realtime lobby presence (opponent-disconnect detection). */
export const HEARTBEAT_MS = 5_000;
