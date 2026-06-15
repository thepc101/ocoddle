import { pickChallenge } from "@/lib/game/prompts";
import type { Challenge, Judgement, Player, SubmissionFiles } from "@/lib/types";

// Private-lobby helpers. Realtime PvP runs over a Supabase Realtime channel
// (presence + broadcast). Lobbies are CASUAL — they don't move ranked trophies
// (prevents win-trading with friends).

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no ambiguous 0/O/1/I/L

export function makeLobbyCode(): string {
  const c = globalThis.crypto;
  const out: string[] = [];
  if (c?.getRandomValues) {
    const buf = new Uint8Array(6);
    c.getRandomValues(buf);
    for (const b of buf) out.push(CODE_ALPHABET[b % CODE_ALPHABET.length]);
  } else {
    for (let i = 0; i < 6; i++) out.push(CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]);
  }
  return out.join("");
}

export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

/** Both players derive the identical challenge from the lobby code (no sync needed). */
export function challengeForLobby(code: string): Challenge {
  return pickChallenge(`lobby_${code}`);
}

export function channelName(code: string): string {
  return `lobby:${code}`;
}

/** Lobby battle duration (seconds). Private games are a relaxed 2 minutes. */
export const LOBBY_DURATION = 120;

// Broadcast message shapes exchanged between the two clients.
export type LobbyMessage =
  | { t: "start"; startAt: number }
  | { t: "submission"; playerId: string; files: SubmissionFiles; screenshot: string | null }
  | { t: "result"; aPlayerId: string; bPlayerId: string; judgement: Judgement };

export interface LobbyPresence {
  player: Player;
  isHost: boolean;
  joinedAt: number;
}
