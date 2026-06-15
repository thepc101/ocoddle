// League tiers, per the product spec.

export interface League {
  name: string;
  min: number;
  max: number; // inclusive; Infinity for the top tier
  color: string; // tailwind-friendly hex for badges
}

export const LEAGUES: League[] = [
  { name: "Bronze", min: 0, max: 999, color: "#b45309" },
  { name: "Silver", min: 1000, max: 1499, color: "#94a3b8" },
  { name: "Gold", min: 1500, max: 1999, color: "#eab308" },
  { name: "Platinum", min: 2000, max: 2499, color: "#22d3ee" },
  { name: "Diamond", min: 2500, max: 2999, color: "#60a5fa" },
  { name: "Master", min: 3000, max: Infinity, color: "#a855f7" },
];

/** Resolve the league for a given trophy count. Never returns undefined. */
export function leagueForTrophies(trophies: number): League {
  const t = Math.max(0, Math.floor(trophies));
  for (const league of LEAGUES) {
    if (t >= league.min && t <= league.max) return league;
  }
  return LEAGUES[LEAGUES.length - 1];
}

/** Trophies remaining to reach the next league, or null if at the top. */
export function trophiesToNextLeague(trophies: number): number | null {
  const current = leagueForTrophies(trophies);
  if (current.max === Infinity) return null;
  return current.max + 1 - Math.max(0, Math.floor(trophies));
}
