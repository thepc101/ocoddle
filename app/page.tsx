"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LeagueBadge, TrophyBadge } from "@/components/Badges";
import { MODES } from "@/lib/game/modes";
import { themeOfTheDay } from "@/lib/game/prompts";
import { useProfile } from "@/lib/hooks/useProfile";
import { getStore } from "@/lib/services/store";
import type { BattleRecord } from "@/lib/types";

const MODE_ORDER = ["ranked", "casual", "speed", "theme", "blind", "remix"] as const;
const MODE_ICON: Record<string, string> = {
  ranked: "🏆", casual: "🎲", speed: "⚡️", theme: "🎨", blind: "🙈", remix: "🛠️",
};

export default function HomePage() {
  const { profile } = useProfile();
  const [history, setHistory] = useState<BattleRecord[]>([]);

  useEffect(() => {
    setHistory(getStore().getHistory().slice(0, 4));
  }, []);

  const theme = themeOfTheDay(Math.floor(Date.now() / 86_400_000));

  return (
    <div className="space-y-10 pt-8">
      <section className="rise text-center">
        <h1 className="text-balance text-4xl font-black tracking-tight sm:text-6xl">
          Two minutes.{" "}
          <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
            One prompt.
          </span>{" "}
          Codemog them.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-pretty text-white/60">
          Get matched, lock in, and build the coolest frontend you can in 120 seconds. The AI judge decides who ate and
          who got cooked. No pasting — type it or use the in-app AI.
        </p>

        {profile && (
          <div className="mt-5 flex items-center justify-center gap-3">
            <span className="text-2xl">{profile.avatar}</span>
            <LeagueBadge trophies={profile.trophies} size="lg" />
            <TrophyBadge trophies={profile.trophies} size="lg" />
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/play?mode=ranked"
            className="pulse-ring rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 px-7 py-3.5 text-lg font-bold text-white shadow-lg transition hover:brightness-110"
          >
            ⚔️ Quick Play
          </Link>
          <Link
            href="/play?mode=casual"
            className="rounded-xl border border-white/15 px-6 py-3.5 text-lg font-semibold text-white/80 transition hover:bg-white/5"
          >
            Casual
          </Link>
          <Link
            href="/lobby"
            className="rounded-xl border border-white/15 px-6 py-3.5 text-lg font-semibold text-white/80 transition hover:bg-white/5"
          >
            🎟️ Play a friend
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-white/40">Game modes</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODE_ORDER.map((id) => {
            const m = MODES[id];
            return (
              <Link
                key={id}
                href={`/play?mode=${id}`}
                className="group rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-violet-400/40 hover:bg-white/[0.06]"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl">{MODE_ICON[id]}</span>
                  <span className="font-bold">{m.label}</span>
                  {id === "theme" && (
                    <span className="ml-auto rounded-full bg-fuchsia-500/15 px-2 py-0.5 text-xs text-fuchsia-300">
                      {theme}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-white/50">{m.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {history.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-white/40">Recent battles</h2>
          <div className="space-y-2">
            {history.map((b) => (
              <Link
                key={b.id}
                href={`/battle/${b.id}`}
                className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3 transition hover:bg-white/[0.06]"
              >
                <span className={`text-lg ${b.youWon ? "" : "grayscale"}`}>{b.youWon ? "🥇" : "💀"}</span>
                <span className="flex-1 truncate font-medium">{b.challenge.title}</span>
                <span className={`text-sm font-semibold ${b.youWon ? "text-emerald-300" : "text-red-300"}`}>
                  {b.youWon ? "Win" : "Loss"}
                </span>
                <span className={`tabular-nums text-sm ${b.trophyDelta >= 0 ? "text-emerald-300" : "text-red-300"}`}>
                  {b.trophyDelta >= 0 ? "+" : ""}
                  {b.trophyDelta}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
