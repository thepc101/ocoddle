"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { AssistPanel } from "@/components/AssistPanel";
import { CodeEditor } from "@/components/CodeEditor";
import { PlayerCard } from "@/components/PlayerCard";
import { Sandbox, type ConsoleEntry } from "@/components/Sandbox";
import { FORFEIT_TIMEOUT_MS } from "@/lib/config";
import { requestJudgement } from "@/lib/services/ai";
import {
  challengeForLobby,
  channelName,
  LOBBY_DURATION,
  normalizeCode,
  type LobbyMessage,
} from "@/lib/services/lobby";
import { captureSubmission } from "@/lib/services/screenshot";
import { getStore } from "@/lib/services/store";
import { getSupabase, isSupabaseConfigured } from "@/lib/services/supabase";
import type { BattleRecord, Judgement, Player, Submission, SubmissionFiles } from "@/lib/types";
import { clampFiles, EMPTY_FILES, formatClock } from "@/lib/utils";

type Room = "connecting" | "waiting" | "ready" | "reveal" | "coding" | "judging" | "closed";

export default function LobbyRoomPage() {
  const params = useParams<{ code: string }>();
  const code = normalizeCode(params.code || "");
  const router = useRouter();
  const { profile } = useAuth();
  const configured = isSupabaseConfigured();
  const challenge = challengeForLobby(code);

  const [room, setRoom] = useState<Room>("connecting");
  const [opponent, setOpponent] = useState<Player | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [secondsLeft, setSecondsLeft] = useState(LOBBY_DURATION);
  const [files, setFiles] = useState<SubmissionFiles>(EMPTY_FILES);
  const [preview, setPreview] = useState<SubmissionFiles>(EMPTY_FILES);
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const [closedMsg, setClosedMsg] = useState("");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const channelRef = useRef<any>(null);
  const startAtRef = useRef<number | null>(null);
  const subsRef = useRef<Record<string, Submission>>({});
  const resultDoneRef = useRef(false);
  const endedRef = useRef(false);
  const meRef = useRef<Player | null>(null);
  const oppRef = useRef<Player | null>(null);
  const isHostRef = useRef(false);

  meRef.current = profile;
  oppRef.current = opponent;
  isHostRef.current = isHost;

  const onConsole = useCallback((e: ConsoleEntry) => setLogs((p) => [...p.slice(-80), e]), []);

  // Build my local record from a global judgement and redirect to the result.
  const finishWithResult = useCallback(
    (aId: string, bId: string, judgement: Judgement) => {
      if (resultDoneRef.current) return;
      const me = meRef.current;
      const opp = oppRef.current;
      if (!me) return;
      resultDoneRef.current = true;

      const iAmA = me.id === aId;
      const myCard = iAmA ? judgement.a : judgement.b;
      const oppCard = iAmA ? judgement.b : judgement.a;
      const youWon = iAmA ? judgement.winner === "a" : judgement.winner === "b";
      const mySub = subsRef.current[me.id] ?? { playerId: me.id, files: clampFiles(files), screenshot: null };
      const oppSub = subsRef.current[opp?.id ?? bId] ?? {
        playerId: opp?.id ?? bId,
        files: EMPTY_FILES,
        screenshot: null,
      };

      const record: BattleRecord = {
        id: code,
        mode: "casual",
        challenge,
        you: mySub,
        opponent: oppSub,
        youPlayer: me,
        opponentPlayer: opp ?? { ...mySub, id: bId, username: "Opponent", avatar: "👤", trophies: 0, wins: 0, losses: 0, streak: 0 },
        judgement: { a: myCard, b: oppCard, winner: youWon ? "a" : "b", reasoning: judgement.reasoning, mocked: judgement.mocked },
        youWon,
        trophyDelta: 0, // private lobbies are casual
        createdAt: Date.now(),
      };
      getStore().recordBattle(record);
      try {
        channelRef.current?.untrack();
      } catch {
        /* ignore */
      }
      router.push(`/battle/${code}`);
    },
    [challenge, code, files, router],
  );

  // Host judges once it holds both submissions, then broadcasts the verdict.
  const tryJudge = useCallback(async () => {
    const me = meRef.current;
    const opp = oppRef.current;
    if (!isHostRef.current || !me || !opp || resultDoneRef.current) return;
    const a = subsRef.current[me.id];
    const b = subsRef.current[opp.id];
    if (!a || !b) return;
    const judgement = await requestJudgement(challenge, a, b);
    channelRef.current?.send({
      type: "broadcast",
      event: "msg",
      payload: { t: "result", aPlayerId: me.id, bPlayerId: opp.id, judgement } satisfies LobbyMessage,
    });
    finishWithResult(me.id, opp.id, judgement);
  }, [challenge, finishWithResult]);

  // Freeze: capture my screenshot, broadcast my submission, then maybe judge.
  const freezeAndSubmit = useCallback(async () => {
    if (endedRef.current) return;
    endedRef.current = true;
    setRoom("judging");
    const me = meRef.current;
    if (!me) return;
    const finalFiles = clampFiles(files);
    setPreview(finalFiles);
    const shot = await captureSubmission(finalFiles);
    const sub: Submission = { playerId: me.id, files: finalFiles, screenshot: shot };
    subsRef.current[me.id] = sub;
    channelRef.current?.send({
      type: "broadcast",
      event: "msg",
      payload: { t: "submission", playerId: me.id, files: finalFiles, screenshot: shot } satisfies LobbyMessage,
    });
    void tryJudge();
  }, [files, tryJudge]);

  // Opponent vanished mid-battle → you win by forfeit.
  const opponentForfeited = useCallback(() => {
    if (resultDoneRef.current) return;
    const me = meRef.current;
    if (!me) return;
    resultDoneRef.current = true;
    const win = { visualDesign: 70, creativity: 65, functionality: 70, promptAdherence: 70, polish: 65 };
    const zero = { visualDesign: 0, creativity: 0, functionality: 0, promptAdherence: 0, polish: 0 };
    const record: BattleRecord = {
      id: code,
      mode: "casual",
      challenge,
      you: subsRef.current[me.id] ?? { playerId: me.id, files: clampFiles(files), screenshot: null },
      opponent: { playerId: "left", files: EMPTY_FILES, screenshot: null },
      youPlayer: me,
      opponentPlayer: oppRef.current ?? { id: "left", username: "Opponent", avatar: "👤", trophies: 0, wins: 0, losses: 0, streak: 0 },
      judgement: {
        a: { categories: win, overall: 68 },
        b: { categories: zero, overall: 0 },
        winner: "a",
        reasoning: "Your opponent rage-quit / disconnected. Free W — you take the lobby. 🏆",
        mocked: true,
      },
      youWon: true,
      trophyDelta: 0,
      createdAt: Date.now(),
    };
    getStore().recordBattle(record);
    router.push(`/battle/${code}`);
  }, [challenge, code, files, router]);

  // ---- Realtime wiring ----
  useEffect(() => {
    if (!configured || !profile || code.length !== 6) return;
    const sb = getSupabase()!;
    const me = profile;
    const joinedAt = Date.now();
    const ch = sb.channel(channelName(code), {
      config: { presence: { key: me.id }, broadcast: { self: false } },
    });
    channelRef.current = ch;

    function recomputePresence() {
      const state = ch.presenceState() as Record<string, { player: Player; joinedAt: number }[]>;
      const entries = Object.values(state)
        .map((arr) => arr[0])
        .filter(Boolean);
      const others = entries.filter((e) => e.player.id !== me.id);
      setOpponent(others[0]?.player ?? null);
      // Host = earliest joiner (tiebreak by id) among everyone present.
      const all = [...entries].sort((x, y) => x.joinedAt - y.joinedAt || x.player.id.localeCompare(y.player.id));
      setIsHost(all[0]?.player.id === me.id);
      setRoom((r) => {
        if (r === "coding" || r === "judging" || r === "reveal" || r === "closed") return r;
        return others.length > 0 ? "ready" : "waiting";
      });
    }

    ch.on("presence", { event: "sync" }, recomputePresence);
    ch.on("presence", { event: "join" }, recomputePresence);
    ch.on("presence", { event: "leave" }, () => {
      recomputePresence();
      // If the battle was live and our opponent left, we win.
      setRoom((r) => {
        if ((r === "coding" || r === "judging") && !resultDoneRef.current) opponentForfeited();
        return r;
      });
    });

    ch.on("broadcast", { event: "msg" }, ({ payload }: { payload: LobbyMessage }) => {
      if (payload.t === "start") {
        startAtRef.current = payload.startAt;
        setRoom("reveal");
      } else if (payload.t === "submission") {
        subsRef.current[payload.playerId] = {
          playerId: payload.playerId,
          files: payload.files,
          screenshot: payload.screenshot,
        };
        void tryJudge();
      } else if (payload.t === "result") {
        finishWithResult(payload.aPlayerId, payload.bPlayerId, payload.judgement);
      }
    });

    ch.subscribe((status: string) => {
      if (status === "SUBSCRIBED") {
        ch.track({ player: me, joinedAt });
        setRoom((r) => (r === "connecting" ? "waiting" : r));
      }
    });

    return () => {
      try {
        ch.untrack();
      } catch {
        /* ignore */
      }
      sb.removeChannel(ch);
      channelRef.current = null;
    };
  }, [configured, profile, code, tryJudge, finishWithResult, opponentForfeited]);

  // Host starts the match for both clients.
  function startMatch() {
    const startAt = Date.now() + 3500;
    startAtRef.current = startAt;
    channelRef.current?.send({
      type: "broadcast",
      event: "msg",
      payload: { t: "start", startAt } satisfies LobbyMessage,
    });
    setRoom("reveal");
  }

  // Reveal countdown synced to startAt.
  useEffect(() => {
    if (room !== "reveal") return;
    const iv = setInterval(() => {
      const at = startAtRef.current;
      if (!at) return;
      const remain = Math.ceil((at - Date.now()) / 1000);
      if (remain <= 0) {
        clearInterval(iv);
        setRoom("coding");
      } else {
        setCountdown(remain);
      }
    }, 200);
    return () => clearInterval(iv);
  }, [room]);

  // Coding timer synced to startAt + duration.
  useEffect(() => {
    if (room !== "coding") return;
    const at = startAtRef.current ?? Date.now();
    const endAt = at + LOBBY_DURATION * 1000;
    const iv = setInterval(() => {
      const remain = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSecondsLeft(remain);
      if (remain <= 0) {
        clearInterval(iv);
        void freezeAndSubmit();
      }
    }, 250);
    return () => clearInterval(iv);
  }, [room, freezeAndSubmit]);

  // Live preview debounce.
  useEffect(() => {
    if (room !== "coding") return;
    const t = setTimeout(() => setPreview(files), 350);
    return () => clearTimeout(t);
  }, [files, room]);

  // Tab-away 30s = forfeit (leave the channel so the opponent gets the win).
  useEffect(() => {
    if (room !== "coding") return;
    let timer: number | undefined;
    function onVis() {
      if (document.visibilityState === "hidden") {
        timer = window.setTimeout(() => {
          try {
            channelRef.current?.untrack();
          } catch {
            /* ignore */
          }
          setClosedMsg("You left the battle — auto-forfeit. Your opponent takes the W. 🔒");
          setRoom("closed");
        }, FORFEIT_TIMEOUT_MS);
      } else if (timer) {
        window.clearTimeout(timer);
      }
    }
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (timer) window.clearTimeout(timer);
    };
  }, [room]);

  function copyLink() {
    navigator.clipboard.writeText(window.location.href).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      },
      () => setCopied(false),
    );
  }

  // ---------------------------------------------------------------- render
  if (!configured) {
    return (
      <Center>
        <span className="text-4xl">🔌</span>
        <h1 className="mt-3 text-2xl font-black">Private lobbies need Supabase</h1>
        <p className="mt-2 text-white/60">
          Live 1v1s run over realtime, which needs Supabase connected. Your link still works — share it and play once
          accounts are enabled.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button onClick={copyLink} className="rounded-lg bg-white/10 px-4 py-2 font-semibold hover:bg-white/20">
            {copied ? "Copied!" : "Copy link"}
          </button>
          <Link href="/" className="rounded-lg px-4 py-2 font-semibold text-white/60 hover:text-white">
            Lobby
          </Link>
        </div>
      </Center>
    );
  }

  if (!profile || room === "connecting") {
    return <Center>Connecting to lobby {code}…</Center>;
  }

  if (room === "closed") {
    return (
      <Center>
        <p className="text-lg font-bold text-red-300">{closedMsg || "Lobby closed."}</p>
        <Link href="/lobby" className="mt-4 inline-block rounded-lg bg-white/10 px-4 py-2 font-semibold hover:bg-white/20">
          New lobby
        </Link>
      </Center>
    );
  }

  if (room === "waiting" || room === "ready") {
    return (
      <Center wide>
        <p className="text-xs font-bold uppercase tracking-widest text-violet-300">Private lobby</p>
        <h1 className="mt-1 text-4xl font-black tracking-[0.2em]">{code}</h1>
        <p className="mt-2 text-sm text-white/55">Send this link to a friend to start the 1v1.</p>
        <button onClick={copyLink} className="mt-3 rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">
          {copied ? "Link copied! ✓" : "📋 Copy invite link"}
        </button>

        <div className="mt-6 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <PlayerCard player={{ ...profile, username: `${profile.username} (you)` }} side="you" />
          <div className="text-2xl font-black text-white/40">VS</div>
          {opponent ? (
            <PlayerCard player={opponent} side="opp" />
          ) : (
            <div className="rounded-2xl border border-dashed border-white/15 p-6 text-white/40">
              <div className="pulse-ring mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                ⏳
              </div>
              <p className="mt-2 text-sm">Waiting for opponent…</p>
            </div>
          )}
        </div>

        <div className="mt-6">
          {isHost ? (
            <button
              onClick={startMatch}
              disabled={room !== "ready"}
              className="rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 px-7 py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-40"
            >
              {room === "ready" ? "⚔️ Start battle" : "Waiting for opponent…"}
            </button>
          ) : (
            <p className="text-sm text-white/50">Waiting for the host to start…</p>
          )}
        </div>
        <p className="mt-3 text-xs text-white/35">Casual match — no trophies. Just bragging rights.</p>
      </Center>
    );
  }

  if (room === "reveal") {
    return (
      <Center wide>
        <p className="text-xs font-bold uppercase tracking-widest text-violet-300">Private lobby</p>
        <h2 className="mt-2 text-3xl font-black">{challenge.title}</h2>
        <p className="mx-auto mt-3 max-w-md whitespace-pre-line text-white/60">{challenge.prompt}</p>
        <div className="pop mt-7 text-7xl font-black tabular-nums text-white">{countdown || "GO!"}</div>
        <div className="mt-3 text-sm text-white/50">
          {profile.avatar} You vs {opponent?.avatar} {opponent?.username ?? "Opponent"}
        </div>
      </Center>
    );
  }

  // coding / judging
  return (
    <div className="pt-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-violet-300">Lobby {code}</span>
          <h2 className="font-bold">{challenge.title}</h2>
        </div>
        {opponent && (
          <span className="hidden text-sm text-white/45 sm:inline">
            vs {opponent.avatar} {opponent.username}
          </span>
        )}
        <div
          className={`ml-auto rounded-lg px-4 py-1.5 text-2xl font-black tabular-nums ${
            secondsLeft <= 15 ? "bg-red-500/20 text-red-300" : "bg-white/10 text-white"
          }`}
        >
          {formatClock(secondsLeft)}
        </div>
        {room === "coding" && (
          <button
            onClick={() => void freezeAndSubmit()}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10"
          >
            Submit early
          </button>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-2" style={{ height: "min(70vh, 640px)" }}>
        <div className="flex min-h-0 flex-col gap-3">
          <div className="min-h-0 flex-1">
            <CodeEditor files={files} onChange={setFiles} readOnly={room === "judging"} console={logs} />
          </div>
          <AssistPanel challenge={challenge} files={files} onApply={setFiles} disabled={room === "judging"} />
        </div>
        <div className="relative min-h-0 overflow-hidden rounded-xl border border-white/10 bg-white">
          <Sandbox files={preview} onConsole={onConsole} className="h-full w-full" title="your preview" />
        </div>
      </div>

      {room === "judging" && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/70 backdrop-blur">
          <div className="pulse-ring mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/20 text-3xl">
            🧠
          </div>
          <p className="text-lg font-bold">Judging both builds…</p>
          <p className="mt-1 text-sm text-white/50">Waiting on submissions & verdict</p>
        </div>
      )}
    </div>
  );
}

function Center({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className={`rise w-full ${wide ? "max-w-2xl" : "max-w-md"} rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center`}>
        {children}
      </div>
    </div>
  );
}
