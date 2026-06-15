"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { makeLobbyCode, normalizeCode } from "@/lib/services/lobby";
import { isSupabaseConfigured } from "@/lib/services/supabase";

export default function LobbyLandingPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const configured = isSupabaseConfigured();

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="rise w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <span className="text-4xl">🎟️</span>
        <h1 className="mt-3 text-2xl font-black">Private lobby</h1>
        <p className="mt-2 text-sm text-white/55">
          Make a room, send the link to a friend, and 1v1 them on the same prompt. Casual — no trophies on the line.
        </p>

        {!configured && (
          <p className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
            Heads up: live private matches need Supabase connected. You can still create a link to share — it&apos;ll
            work once accounts are enabled.
          </p>
        )}

        <button
          onClick={() => router.push(`/lobby/${makeLobbyCode()}`)}
          className="mt-6 w-full rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 px-6 py-3 font-bold text-white transition hover:brightness-110"
        >
          ✦ Create a lobby
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-white/30">
          <div className="h-px flex-1 bg-white/10" />
          OR JOIN
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            placeholder="ENTER CODE"
            className="mono min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-center text-lg tracking-[0.3em] outline-none focus:border-violet-400/50"
          />
          <button
            onClick={() => code.length === 6 && router.push(`/lobby/${code}`)}
            disabled={code.length !== 6}
            className="rounded-lg bg-white/10 px-5 py-2 font-semibold hover:bg-white/20 disabled:opacity-40"
          >
            Join
          </button>
        </div>
      </div>
    </div>
  );
}
