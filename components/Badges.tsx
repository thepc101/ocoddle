import { leagueForTrophies } from "@/lib/game/leagues";

export function LeagueBadge({ trophies, size = "sm" }: { trophies: number; size?: "sm" | "lg" }) {
  const league = leagueForTrophies(trophies);
  const lg = size === "lg";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${
        lg ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs"
      }`}
      style={{ background: `${league.color}22`, color: league.color, border: `1px solid ${league.color}55` }}
    >
      <span
        className="inline-block rounded-full"
        style={{ width: lg ? 10 : 7, height: lg ? 10 : 7, background: league.color }}
      />
      {league.name}
    </span>
  );
}

export function TrophyBadge({ trophies, size = "sm" }: { trophies: number; size?: "sm" | "lg" }) {
  const lg = size === "lg";
  return (
    <span className={`inline-flex items-center gap-1 font-bold ${lg ? "text-xl" : "text-sm"}`}>
      <span>🏆</span>
      <span className="tabular-nums">{Math.round(trophies).toLocaleString()}</span>
    </span>
  );
}
