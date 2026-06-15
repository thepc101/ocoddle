import { Avatar } from "@/components/Avatar";
import { LeagueBadge } from "@/components/Badges";
import { resolveCosmetics } from "@/lib/game/cosmetics";
import { leagueForTrophies } from "@/lib/game/leagues";
import type { Player } from "@/lib/types";

/** Compact stat card for a player — used to scope out your opponent. */
export function PlayerCard({ player, side }: { player: Player; side?: "you" | "opp" }) {
  const total = player.wins + player.losses;
  const winRate = total > 0 ? Math.round((player.wins / total) * 100) : 0;
  const { accent, title } = resolveCosmetics(player);

  return (
    <div className="rounded-2xl border bg-white/[0.04] p-4 text-left" style={{ borderColor: `${accent}55` }}>
      <div className="flex items-center gap-3">
        <Avatar player={player} size={46} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-bold">{player.username}</span>
            {player.isBot && <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/50">BOT</span>}
          </div>
          {title && (
            <div className="truncate text-xs font-semibold" style={{ color: accent }}>
              {title}
            </div>
          )}
          <div className="mt-0.5 flex items-center gap-2 text-xs text-white/50">
            <LeagueBadge trophies={player.trophies} />
            <span>🏆 {Math.round(player.trophies).toLocaleString()}</span>
          </div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Mini label="W" value={player.wins} tone="text-emerald-300" />
        <Mini label="L" value={player.losses} tone="text-red-300" />
        <Mini label="WR" value={`${winRate}%`} />
      </div>
      <div className="mt-2 text-center text-xs text-white/40">
        {player.streak > 0 ? `🔥 ${player.streak} win streak` : `${leagueForTrophies(player.trophies).name} league`}
      </div>
    </div>
  );
}

function Mini({ label, value, tone = "text-white" }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="rounded-lg bg-black/25 py-1.5">
      <div className={`text-base font-black tabular-nums ${tone}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-white/40">{label}</div>
    </div>
  );
}
