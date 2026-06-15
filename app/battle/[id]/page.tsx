"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ScoreBreakdown } from "@/components/ScoreBreakdown";
import { Sandbox } from "@/components/Sandbox";
import { getStore } from "@/lib/services/store";
import type { BattleRecord } from "@/lib/types";

export default function BattlePage() {
  const params = useParams<{ id: string }>();
  const [record, setRecord] = useState<BattleRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setRecord(getStore().getBattle(params.id));
    setLoaded(true);
  }, [params.id]);

  if (!loaded) {
    return <div className="flex min-h-[60vh] items-center justify-center text-white/50">Loading battle…</div>;
  }

  if (!record) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-white/60">
          Battle not found. Replays are stored locally for now — they live on the device they were played on.
        </p>
        <Link href="/" className="rounded-lg bg-white/10 px-4 py-2 font-semibold hover:bg-white/20">
          Back to lobby
        </Link>
      </div>
    );
  }

  const { judgement, youWon, trophyDelta, challenge, youPlayer, opponentPlayer } = record;
  const youScore = judgement.a.overall;
  const oppScore = judgement.b.overall;

  async function share() {
    const text = `I just ${youWon ? "codemogged" : "got codemogged in"} a ${youScore}/100 "${challenge.title}" battle on Codemogger ⚔️`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6 pt-6">
      {/* Verdict banner */}
      <div className={`pop rounded-2xl border p-6 text-center ${youWon ? "border-emerald-400/30 bg-emerald-400/10" : "border-red-400/30 bg-red-400/10"}`}>
        <h1 className={`text-3xl font-black tracking-tight sm:text-4xl ${youWon ? "text-emerald-300" : "text-red-300"}`}>
          {youWon ? "YOU CODEMOGGED YOUR OPPONENT" : "YOU WERE CODEMOGGED"}
        </h1>
        <p className="mt-2 text-white/60">
          {challenge.title} • final {youScore} – {oppScore}
        </p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-black/30 px-4 py-1.5 font-bold">
          🏆 <span className={trophyDelta >= 0 ? "text-emerald-300" : "text-red-300"}>
            {trophyDelta >= 0 ? "+" : ""}
            {trophyDelta}
          </span>
          <span className="text-white/40">→ {youPlayer.trophies.toLocaleString()}</span>
        </div>
      </div>

      {/* Side-by-side renders */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SubmissionPane
          label={`${youPlayer.avatar} You`}
          score={youScore}
          color="violet"
          winner={judgement.winner === "a"}
          files={record.you.files}
        />
        <SubmissionPane
          label={`${opponentPlayer.avatar} ${opponentPlayer.username}`}
          score={oppScore}
          color="pink"
          winner={judgement.winner === "b"}
          files={record.opponent.files}
        />
      </div>

      {/* Scores + reasoning */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/40">Scorecard</h3>
          <ScoreBreakdown judgement={judgement} labelA="You" labelB={opponentPlayer.username} />
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="mb-3 flex items-center gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white/40">AI Verdict</h3>
            {judgement.mocked && (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-300">heuristic</span>
            )}
          </div>
          <p className="text-sm leading-relaxed text-white/70">{judgement.reasoning}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href={`/play?mode=${record.mode}`}
          className="rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 px-6 py-3 font-bold text-white transition hover:brightness-110"
        >
          ⚔️ Rematch
        </Link>
        <button onClick={share} className="rounded-xl border border-white/15 px-6 py-3 font-semibold text-white/80 transition hover:bg-white/5">
          {copied ? "Copied!" : "📋 Share result"}
        </button>
        <Link href="/" className="rounded-xl px-6 py-3 font-semibold text-white/50 hover:text-white">
          Lobby
        </Link>
      </div>
    </div>
  );
}

function SubmissionPane({
  label,
  score,
  color,
  winner,
  files,
}: {
  label: string;
  score: number;
  color: "violet" | "pink";
  winner: boolean;
  files: BattleRecord["you"]["files"];
}) {
  const ring = color === "violet" ? "border-violet-400/40" : "border-pink-400/40";
  const text = color === "violet" ? "text-violet-300" : "text-pink-300";
  return (
    <div className={`overflow-hidden rounded-2xl border bg-[#0c0c16] ${winner ? ring : "border-white/10"}`}>
      <div className="flex items-center justify-between px-4 py-2.5">
        <span className="flex items-center gap-2 font-bold">
          {label}
          {winner && <span className="rounded-full bg-yellow-400/20 px-2 py-0.5 text-xs text-yellow-300">WINNER</span>}
        </span>
        <span className={`tabular-nums font-black ${text}`}>{score}</span>
      </div>
      <div className="h-[360px] w-full bg-white">
        <Sandbox files={files} className="h-full w-full" title={`${label} submission`} />
      </div>
    </div>
  );
}
