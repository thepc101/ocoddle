"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AssistPanel } from "@/components/AssistPanel";
import { CodeEditor } from "@/components/CodeEditor";
import { PlayerCard } from "@/components/PlayerCard";
import { Sandbox, type ConsoleEntry } from "@/components/Sandbox";
import { clampTrophies, FORFEIT_TIMEOUT_MS } from "@/lib/config";
import { getMode, isRankedMode } from "@/lib/game/modes";
import { computeTrophyChange } from "@/lib/game/trophies";
import { useProfile } from "@/lib/hooks/useProfile";
import { requestJudgement } from "@/lib/services/ai";
import { captureSubmission } from "@/lib/services/screenshot";
import { buildOpponentSubmission, findMatch, type Match } from "@/lib/services/matchmaking";
import { getStore } from "@/lib/services/store";
import type { BattleMode, BattleRecord, Judgement, Player, Submission, SubmissionFiles } from "@/lib/types";
import { clampFiles, EMPTY_FILES, formatClock } from "@/lib/utils";

type Phase = "queue" | "reveal" | "coding" | "judging" | "error";

function PlayInner() {
  const router = useRouter();
  const params = useSearchParams();
  const modeId = (params.get("mode") as BattleMode) || "ranked";
  const mode = getMode(modeId);
  const { profile, update, refresh } = useProfile();

  const [phase, setPhase] = useState<Phase>("queue");
  const [match, setMatch] = useState<Match | null>(null);
  const [countdown, setCountdown] = useState(3);
  const [secondsLeft, setSecondsLeft] = useState(mode.durationSeconds);
  const [files, setFiles] = useState<SubmissionFiles>(EMPTY_FILES);
  const [preview, setPreview] = useState<SubmissionFiles>(EMPTY_FILES);
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [opponentFiles, setOpponentFiles] = useState<SubmissionFiles | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const endingRef = useRef(false);
  const judgingRef = useRef(false);
  const forfeitRef = useRef(false);
  const [awayWarning, setAwayWarning] = useState(false);

  const onConsole = useCallback((e: ConsoleEntry) => {
    setLogs((prev) => [...prev.slice(-80), e]);
  }, []);

  // ---- Phase 1: matchmaking ----
  useEffect(() => {
    if (!profile) return;
    const ctrl = new AbortController();
    let cancelled = false;
    setPhase("queue");
    findMatch(profile, modeId, ctrl.signal)
      .then((m) => {
        if (cancelled) return;
        setMatch(m);
        if (m.seed) {
          setFiles(m.seed);
          setPreview(m.seed);
        }
        setSecondsLeft(getMode(m.mode).durationSeconds);
        setPhase("reveal");
      })
      .catch((err) => {
        if (cancelled || err?.name === "AbortError") return;
        setErrorMsg(err instanceof Error ? err.message : "Matchmaking failed");
        setPhase("error");
      });
    return () => {
      cancelled = true;
      ctrl.abort();
    };
    // Re-queue only when the player identity or mode changes.
  }, [profile?.id, modeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Phase 2: reveal countdown 3-2-1 ----
  useEffect(() => {
    if (phase !== "reveal") return;
    setCountdown(3);
    const iv = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(iv);
          setPhase("coding");
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [phase]);

  // ---- Phase 3: coding timer ----
  useEffect(() => {
    if (phase !== "coding") return;
    const iv = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(iv);
          endBattle();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
    // endBattle is stable enough; we intentionally start one interval per coding phase.
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Live preview debounce (skipped visually in blind mode) ----
  useEffect(() => {
    if (phase !== "coding") return;
    const t = setTimeout(() => setPreview(files), 350);
    return () => clearTimeout(t);
  }, [files, phase]);

  const endBattle = useCallback(
    (forfeit = false) => {
      if (endingRef.current || !match) return;
      endingRef.current = true;
      forfeitRef.current = forfeit;
      setPreview(files); // ensure the live sandbox holds final code for capture
      setOpponentFiles(buildOpponentSubmission(match));
      setPhase("judging");
    },
    [files, match],
  );

  // ---- Anti-cheat: leaving your tab for 30s+ during a battle = forfeit (opp wins) ----
  useEffect(() => {
    if (phase !== "coding") return;
    let timer: number | undefined;
    function onVisibility() {
      if (document.visibilityState === "hidden") {
        setAwayWarning(true);
        timer = window.setTimeout(() => endBattle(true), FORFEIT_TIMEOUT_MS);
      } else {
        setAwayWarning(false);
        if (timer) window.clearTimeout(timer);
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (timer) window.clearTimeout(timer);
    };
  }, [phase, endBattle]);

  // ---- Phase 4: capture + judge + persist ----
  useEffect(() => {
    if (phase !== "judging" || judgingRef.current || !match || !profile) return;
    judgingRef.current = true;

    (async () => {
      try {
        const finalFiles = clampFiles(files);
        const oppFinal = clampFiles(opponentFiles ?? EMPTY_FILES);

        let judgement;
        let you: Submission;
        let opp: Submission;
        if (forfeitRef.current) {
          // Player bailed (tab away 30s+). Auto-loss, no capture/AI needed.
          you = { playerId: profile.id, files: finalFiles, screenshot: null };
          opp = { playerId: match.opponent.id, files: oppFinal, screenshot: null };
          judgement = forfeitJudgement();
        } else {
          // Capture both rendered submissions server-side (null when no backend
          // is configured; the judge degrades gracefully).
          const [myShot, oppShot] = await Promise.all([
            captureSubmission(finalFiles),
            captureSubmission(oppFinal),
          ]);
          you = { playerId: profile.id, files: finalFiles, screenshot: myShot };
          opp = { playerId: match.opponent.id, files: oppFinal, screenshot: oppShot };
          judgement = await requestJudgement(match.challenge, you, opp);
        }

        const youWon = judgement.winner === "a";
        const margin = Math.abs(judgement.a.overall - judgement.b.overall);

        // Trophies & record-keeping. Only ranked mode moves the ladder.
        let trophyDelta = 0;
        let updated: Player = profile;
        if (isRankedMode(match.mode)) {
          const outcome = computeTrophyChange(youWon, margin, profile.streak);
          trophyDelta = outcome.delta;
          updated = {
            ...profile,
            trophies: clampTrophies(profile.trophies + outcome.delta),
            wins: profile.wins + (youWon ? 1 : 0),
            losses: profile.losses + (youWon ? 0 : 1),
            streak: outcome.newStreak,
          };
          update(updated);
        }

        const record: BattleRecord = {
          id: match.id,
          mode: match.mode,
          challenge: match.challenge,
          you,
          opponent: opp,
          youPlayer: updated,
          opponentPlayer: match.opponent,
          judgement,
          youWon,
          trophyDelta,
          createdAt: Date.now(),
        };
        getStore().recordBattle(record);
        refresh();
        router.push(`/battle/${match.id}`);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Judging failed");
        setPhase("error");
      }
    })();
  }, [phase, match, profile, files, opponentFiles, update, refresh, router]);

  // -------------------------------------------------------------------------
  // Render per phase
  // -------------------------------------------------------------------------
  if (!profile) {
    return <CenterCard>Loading profile…</CenterCard>;
  }

  if (phase === "error") {
    return (
      <CenterCard>
        <p className="mb-4 text-red-300">{errorMsg ?? "Something went wrong."}</p>
        <button
          onClick={() => router.push("/")}
          className="rounded-lg bg-white/10 px-4 py-2 font-semibold hover:bg-white/20"
        >
          Back to lobby
        </button>
      </CenterCard>
    );
  }

  if (phase === "queue") {
    return (
      <CenterCard>
        <div className="pulse-ring mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/20 text-3xl">
          ⚔️
        </div>
        <h2 className="text-xl font-bold">Finding an opponent…</h2>
        <p className="mt-1 text-sm text-white/50">
          {mode.label} • matching near {profile.trophies} 🏆
        </p>
        <button
          onClick={() => router.push("/")}
          className="mt-6 rounded-lg px-4 py-2 text-sm text-white/50 hover:text-white"
        >
          Cancel
        </button>
      </CenterCard>
    );
  }

  if (phase === "reveal" && match) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center">
        <div className="rise w-full max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-violet-300">{mode.label} Challenge</p>
          <h2 className="mt-2 text-3xl font-black">{match.challenge.title}</h2>
          <p className="mx-auto mt-3 max-w-md whitespace-pre-line text-white/60">{match.challenge.prompt}</p>

          <div className="mt-6 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <PlayerCard player={{ ...profile, username: "You" }} side="you" />
            <div className="text-2xl font-black text-white/40">VS</div>
            <PlayerCard player={match.opponent} side="opp" />
          </div>

          <div className="pop mt-7 text-7xl font-black tabular-nums text-white">{countdown || "GO!"}</div>
          <p className="mt-2 text-sm text-white/40">Lock in. No pasting, no LARPing — type it or use the AI.</p>
        </div>
      </div>
    );
  }

  // coding / judging share the editor layout
  const locked = phase === "judging";
  return (
    <div className="pt-4">
      {match && (
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-300">{mode.label}</span>
            <h2 className="font-bold">{match.challenge.title}</h2>
          </div>
          <span className="hidden text-sm text-white/45 sm:inline">
            vs {match.opponent.avatar} {match.opponent.username} · 🏆 {Math.round(match.opponent.trophies).toLocaleString()}
          </span>
          <div
            className={`ml-auto rounded-lg px-4 py-1.5 text-2xl font-black tabular-nums ${
              secondsLeft <= 15 ? "bg-red-500/20 text-red-300" : "bg-white/10 text-white"
            }`}
          >
            {formatClock(secondsLeft)}
          </div>
          {phase === "coding" && (
            <button
              onClick={() => endBattle(false)}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10"
            >
              Submit early
            </button>
          )}
        </div>
      )}

      {awayWarning && phase === "coding" && (
        <div className="mb-3 rounded-lg border border-red-400/40 bg-red-500/15 px-4 py-2 text-sm font-semibold text-red-200">
          ⚠️ Come back! Leaving the tab for 30s = auto-forfeit and your opponent wins.
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-2" style={{ height: "min(70vh, 640px)" }}>
        <div className="flex min-h-0 flex-col gap-3">
          <div className="min-h-0 flex-1">
            <CodeEditor files={files} onChange={(f) => setFiles(f)} readOnly={locked} console={logs} />
          </div>
          {match && (
            <AssistPanel challenge={match.challenge} files={files} onApply={(f) => setFiles(f)} disabled={locked} />
          )}
        </div>

        <div className="relative min-h-0 overflow-hidden rounded-xl border border-white/10 bg-white">
          <Sandbox
            files={preview}
            onConsole={onConsole}
            hidden={mode.blind && phase === "coding"}
            className="h-full w-full"
            title="your preview"
          />
          {mode.blind && phase === "coding" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0c0c16] text-center">
              <span className="text-4xl">🙈</span>
              <p className="mt-2 font-bold">Blind Mog</p>
              <p className="text-sm text-white/50">No preview — reveal at the buzzer.</p>
            </div>
          )}
        </div>
      </div>

      {phase === "judging" && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/70 backdrop-blur">
          <div className="pulse-ring mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/20 text-3xl">
            🧠
          </div>
          <p className="text-lg font-bold">AI judge is scoring both builds…</p>
          <p className="mt-1 text-sm text-white/50">Capturing screenshots & comparing</p>
        </div>
      )}

    </div>
  );
}

// Synthetic verdict when a player forfeits by leaving the battle.
function forfeitJudgement(): Judgement {
  const zero = { visualDesign: 0, creativity: 0, functionality: 0, promptAdherence: 0, polish: 0 };
  const win = { visualDesign: 70, creativity: 65, functionality: 70, promptAdherence: 70, polish: 65 };
  return {
    a: { categories: zero, overall: 0 },
    b: { categories: win, overall: 68 },
    winner: "b",
    reasoning: "You left the battle (tab away for 30s+). Auto-forfeit — your opponent takes the W. Lock in next time. 🔒",
    mocked: true,
  };
}

function CenterCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="rise w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
        {children}
      </div>
    </div>
  );
}

export default function PlayPage() {
  return (
    <Suspense fallback={<CenterCard>Loading…</CenterCard>}>
      <PlayInner />
    </Suspense>
  );
}
