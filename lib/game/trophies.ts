// Trophy math, per the product spec:
//   Win:        +25
//   Loss:       -20
//   Close Loss: -10  (lost by a small overall-score margin)
//   Streak Bonus: +5 per consecutive win (applied on a win)

export const TROPHY_RULES = {
  WIN: 25,
  LOSS: -20,
  CLOSE_LOSS: -10,
  STREAK_BONUS_PER_WIN: 5,
  /** Overall-score gap at or below which a loss counts as "close". */
  CLOSE_MARGIN: 5,
} as const;

export interface TrophyOutcome {
  delta: number;
  /** Streak value AFTER this battle. */
  newStreak: number;
  /** Breakdown for UI display. */
  parts: { label: string; value: number }[];
}

/**
 * Compute the trophy change for the local player.
 *
 * @param won          did the local player win?
 * @param scoreMargin  absolute difference between the two overall scores (0–100)
 * @param currentStreak the player's win streak BEFORE this battle
 */
export function computeTrophyChange(
  won: boolean,
  scoreMargin: number,
  currentStreak: number,
): TrophyOutcome {
  const parts: { label: string; value: number }[] = [];

  if (won) {
    parts.push({ label: "Win", value: TROPHY_RULES.WIN });
    const newStreak = currentStreak + 1;
    // Streak bonus scales with the new streak length; a lone win (streak 1)
    // earns no bonus — the bonus rewards *consecutive* wins beyond the first.
    const streakWins = Math.max(0, newStreak - 1);
    const bonus = streakWins * TROPHY_RULES.STREAK_BONUS_PER_WIN;
    if (bonus > 0) parts.push({ label: `Streak x${newStreak}`, value: bonus });
    return {
      delta: TROPHY_RULES.WIN + bonus,
      newStreak,
      parts,
    };
  }

  const isClose = scoreMargin <= TROPHY_RULES.CLOSE_MARGIN;
  const loss = isClose ? TROPHY_RULES.CLOSE_LOSS : TROPHY_RULES.LOSS;
  parts.push({ label: isClose ? "Close Loss" : "Loss", value: loss });
  return { delta: loss, newStreak: 0, parts };
}
