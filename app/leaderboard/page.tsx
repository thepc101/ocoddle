"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { LeagueBadge } from "@/components/Badges";
import { getStore } from "@/lib/services/store";
import { getSupabase, isSupabaseConfigured } from "@/lib/services/supabase";
import type { Player } from "@/lib/types";

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Player[]>([]);
  const [meId, setMeId] = useState<string>("");
  const [source, setSource] = useState<"global" | "local">("local");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (isSupabaseConfigured()) {
        const sb = getSupabase()!;
        const { data, error } = await sb
          .from("profiles")
          .select("id, username, avatar, trophies, wins, losses, streak")
          .order("trophies", { ascending: false })
          .limit(100);
        if (!cancelled && !error && data) {
          setRows(data as unknown as Player[]);
          setMeId(user?.id ?? "");
          setSource("global");
          return;
        }
      }
      if (!cancelled) {
        const store = getStore();
        setRows(store.getLeaderboard());
        setMeId(store.getProfile().id);
        setSource("local");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  return (
    <div className="pt-8">
      <h1 className="mb-1 text-3xl font-black">Leaderboard</h1>
      <p className="mb-6 text-sm text-white/50">
        {source === "global" ? "Top 100 players worldwide" : "Local ladder (sign in for the global board)"} — the top
        100 earn the <span className="text-fuchsia-300">Grand Codemogger</span> title.
      </p>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center text-white/50">
          No ranked players yet. Be the first to climb. 🧗
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/10">
          {rows.map((p, i) => {
            const isMe = p.id === meId;
            const total = p.wins + p.losses;
            const winRate = total > 0 ? Math.round((p.wins / total) * 100) : 0;
            return (
              <div
                key={p.id}
                className={`flex items-center gap-3 border-b border-white/5 px-4 py-3 last:border-0 ${
                  isMe ? "bg-violet-500/10" : i % 2 ? "bg-white/[0.02]" : ""
                }`}
              >
                <span className="w-8 text-center font-black tabular-nums text-white/40">{i + 1}</span>
                <span className="text-xl">{p.avatar}</span>
                <span className="flex-1 truncate font-semibold">
                  {p.username}
                  {isMe && <span className="ml-2 text-xs text-violet-300">(you)</span>}
                </span>
                <LeagueBadge trophies={p.trophies} />
                <span className="hidden w-20 text-right text-sm text-white/50 sm:block">{winRate}% WR</span>
                <span className="w-20 text-right font-bold tabular-nums">🏆 {Math.round(p.trophies).toLocaleString()}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
