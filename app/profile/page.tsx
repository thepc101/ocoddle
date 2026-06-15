"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { LeagueBadge, TrophyBadge } from "@/components/Badges";
import { resolveCosmetics } from "@/lib/game/cosmetics";
import { leagueForTrophies, trophiesToNextLeague } from "@/lib/game/leagues";
import { useProfile } from "@/lib/hooks/useProfile";
import { getStore } from "@/lib/services/store";
import type { BattleRecord } from "@/lib/types";

export default function ProfilePage() {
  const { profile, refresh } = useProfile();
  const [history, setHistory] = useState<BattleRecord[]>([]);

  useEffect(() => {
    setHistory(getStore().getHistory());
  }, []);

  if (!profile) {
    return <div className="flex min-h-[50vh] items-center justify-center text-white/50">Loading…</div>;
  }

  const total = profile.wins + profile.losses;
  const winRate = total > 0 ? Math.round((profile.wins / total) * 100) : 0;
  const toNext = trophiesToNextLeague(profile.trophies);
  const league = leagueForTrophies(profile.trophies);
  const { accent, title } = resolveCosmetics(profile);

  function reset() {
    if (!confirm("Reset your profile and battle history? This cannot be undone.")) return;
    getStore().reset();
    refresh();
    setHistory([]);
  }

  return (
    <div className="space-y-8 pt-8">
      <section
        className="flex flex-wrap items-center gap-4 rounded-2xl border bg-white/[0.03] p-6"
        style={{ borderColor: `${accent}55` }}
      >
        <Avatar player={profile} size={72} />
        <div className="flex-1">
          <h1 className="text-2xl font-black">{profile.username}</h1>
          {title && (
            <div className="text-sm font-semibold" style={{ color: accent }}>
              {title}
            </div>
          )}
          <div className="mt-2 flex items-center gap-3">
            <LeagueBadge trophies={profile.trophies} size="lg" />
            <TrophyBadge trophies={profile.trophies} size="lg" />
          </div>
          {profile.bio && <p className="mt-2 max-w-md text-sm text-white/60">{profile.bio}</p>}
          {toNext !== null && (
            <p className="mt-2 text-sm text-white/50">
              {toNext} 🏆 to reach the next league above {league.name}.
            </p>
          )}
        </div>
        <Link
          href="/settings"
          className="self-start rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/10"
        >
          ⚙️ Customize
        </Link>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Wins" value={profile.wins} accent="text-emerald-300" />
        <Stat label="Losses" value={profile.losses} accent="text-red-300" />
        <Stat label="Win rate" value={`${winRate}%`} />
        <Stat label="Streak" value={`${profile.streak}🔥`} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-white/40">Battle history</h2>
        {history.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center text-white/50">
            No battles yet.{" "}
            <Link href="/play?mode=ranked" className="text-violet-300 hover:underline">
              Play your first
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {history.map((b) => (
              <Link
                key={b.id}
                href={`/battle/${b.id}`}
                className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3 transition hover:bg-white/[0.06]"
              >
                <span className="text-lg">{b.youWon ? "🥇" : "💀"}</span>
                <span className="flex-1 truncate font-medium">{b.challenge.title}</span>
                <span className="text-xs text-white/40">{b.mode}</span>
                <span className={`tabular-nums text-sm font-semibold ${b.trophyDelta >= 0 ? "text-emerald-300" : "text-red-300"}`}>
                  {b.trophyDelta >= 0 ? "+" : ""}
                  {b.trophyDelta}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <button onClick={reset} className="text-sm text-red-300/70 hover:text-red-300">
          Reset profile
        </button>
      </section>
    </div>
  );
}

function Stat({ label, value, accent = "text-white" }: { label: string; value: string | number; accent?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-center">
      <div className={`text-2xl font-black tabular-nums ${accent}`}>{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-white/40">{label}</div>
    </div>
  );
}
