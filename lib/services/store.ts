import { STARTING_TROPHIES, STORAGE_KEY } from "@/lib/config";
import type { BattleRecord, Player } from "@/lib/types";
import { makeId } from "@/lib/utils";

// -----------------------------------------------------------------------------
// Persistence layer. Currently backed by browser localStorage so the app is
// fully playable with no backend. To wire Supabase later, implement this same
// `Store` interface against your tables (users / battles / leaderboards) and
// swap `getStore()` to return the Supabase-backed instance — no caller changes.
// -----------------------------------------------------------------------------

/** Window event fired whenever the local store is written. */
export const STORE_EVENT = "ocoddle:store-changed";

export interface Store {
  getProfile(): Player;
  saveProfile(p: Player): void;
  recordBattle(rec: BattleRecord): void;
  getHistory(): BattleRecord[];
  getBattle(id: string): BattleRecord | null;
  /** Leaderboard rows sorted by trophies desc, local player included. */
  getLeaderboard(): Player[];
  reset(): void;
}

interface Persisted {
  profile: Player;
  history: BattleRecord[];
}

const LEADERBOARD_BOTS: Omit<Player, "id">[] = [
  { username: "Codemog_Kai", avatar: "👑", trophies: 3120, wins: 412, losses: 88, streak: 12, isBot: true },
  { username: "VaporViper", avatar: "🌀", trophies: 2780, wins: 301, losses: 120, streak: 3, isBot: true },
  { username: "GridReaper", avatar: "🎮", trophies: 2540, wins: 260, losses: 140, streak: 0, isBot: true },
  { username: "NeonNomad", avatar: "⚡️", trophies: 2210, wins: 220, losses: 150, streak: 5, isBot: true },
  { username: "AsyncAce", avatar: "🧪", trophies: 1980, wins: 190, losses: 160, streak: 2, isBot: true },
  { username: "PixelGoblin", avatar: "👾", trophies: 1740, wins: 160, losses: 150, streak: 0, isBot: true },
  { username: "FluxKnight", avatar: "🦾", trophies: 1510, wins: 130, losses: 140, streak: 1, isBot: true },
  { username: "QuantumQuill", avatar: "🔮", trophies: 1180, wins: 90, losses: 120, streak: 0, isBot: true },
];

function freshProfile(): Player {
  return {
    id: makeId("u_"),
    username: "You",
    avatar: "🦊",
    trophies: STARTING_TROPHIES,
    wins: 0,
    losses: 0,
    streak: 0,
  };
}

class LocalStore implements Store {
  private read(): Persisted {
    if (typeof window === "undefined") {
      return { profile: freshProfile(), history: [] };
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = { profile: freshProfile(), history: [] };
        this.write(init);
        return init;
      }
      const parsed = JSON.parse(raw) as Partial<Persisted>;
      return {
        profile: parsed.profile ?? freshProfile(),
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
    } catch {
      return { profile: freshProfile(), history: [] };
    }
  }

  private write(data: Persisted): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Quota or privacy mode — degrade silently; session still works in memory.
    }
    // Notify in-page subscribers (e.g. the nav) that the profile/history changed.
    window.dispatchEvent(new Event(STORE_EVENT));
  }

  getProfile(): Player {
    return this.read().profile;
  }

  saveProfile(p: Player): void {
    const data = this.read();
    data.profile = p;
    this.write(data);
  }

  recordBattle(rec: BattleRecord): void {
    const data = this.read();
    // Screenshots are only needed transiently for the judge call; the replay
    // page re-renders submissions live. Strip the heavy data URLs before
    // persisting so localStorage (~5MB) can't be blown by a few battles.
    const slim: BattleRecord = {
      ...rec,
      you: { ...rec.you, screenshot: null },
      opponent: { ...rec.opponent, screenshot: null },
    };
    data.history = [slim, ...data.history].slice(0, 30);
    this.write(data);
  }

  getHistory(): BattleRecord[] {
    return this.read().history;
  }

  getBattle(id: string): BattleRecord | null {
    return this.read().history.find((b) => b.id === id) ?? null;
  }

  getLeaderboard(): Player[] {
    const me = this.read().profile;
    const bots: Player[] = LEADERBOARD_BOTS.map((b, i) => ({ ...b, id: `lb_${i}` }));
    return [...bots, me].sort((a, b) => b.trophies - a.trophies);
  }

  reset(): void {
    this.write({ profile: freshProfile(), history: [] });
  }
}

let instance: Store | null = null;

export function getStore(): Store {
  if (!instance) instance = new LocalStore();
  return instance;
}
