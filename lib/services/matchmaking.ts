import { makeBot, makeBotSubmission, remixSeed } from "@/lib/game/bot";
import { getMode } from "@/lib/game/modes";
import { themeOfTheDay } from "@/lib/game/prompts";
import { generatePrompt } from "@/lib/services/ai";
import type { BattleMode, Challenge, Player, SubmissionFiles } from "@/lib/types";
import { clamp, makeId } from "@/lib/utils";

// Matchmaking. Today this pairs the player against a rating-matched bot and is
// the seam where real realtime pairing (Supabase presence + a queue) drops in.
// The public shape (findMatch -> Match) stays identical when that lands.

export interface Match {
  id: string;
  mode: BattleMode;
  challenge: Challenge;
  opponent: Player;
  /** 0..1 quality of the bot's generated submission, scaled by its rating. */
  opponentQuality: number;
  /** Pre-filled starting files (Remix Mog gives both players a broken site). */
  seed: SubmissionFiles | null;
}

function abortable(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

/**
 * Map a rating (0..10k) to a 0..1 submission-quality knob for the bot. Low
 * ranks face an easy generic build; from a few hundred trophies up, the bot
 * starts shipping the real, prompt-tailored app — and keeps getting sharper.
 */
function qualityForRating(trophies: number): number {
  return clamp(0.35 + trophies / 9000, 0.35, 0.97);
}

export async function findMatch(
  player: Player,
  modeId: BattleMode,
  signal?: AbortSignal,
): Promise<Match> {
  const mode = getMode(modeId);
  const matchId = makeId("b_");

  // Simulated queue wait. Real matchmaking targets < 10s; bots resolve faster.
  const wait = 1400 + Math.floor(Math.random() * 2200);
  await abortable(wait, signal);

  const theme = mode.id === "theme" ? themeOfTheDay(Math.floor(Date.now() / 86_400_000)) : undefined;
  const challenge = await generatePrompt({ theme, seed: matchId });
  if (theme) challenge.theme = theme;

  const opponent = makeBot(player.trophies, matchId);
  const seed = mode.remix ? remixSeed(challenge) : null;

  return {
    id: matchId,
    mode: mode.id,
    challenge,
    opponent,
    opponentQuality: qualityForRating(opponent.trophies),
    seed,
  };
}

/** Build the opponent's frozen submission for a resolved match. */
export function buildOpponentSubmission(match: Match): SubmissionFiles {
  return makeBotSubmission(match.challenge, match.opponentQuality);
}
