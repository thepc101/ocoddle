"use client";

import { useState } from "react";
import { requestAssist } from "@/lib/services/ai";
import type { Challenge, SubmissionFiles } from "@/lib/types";

interface AssistPanelProps {
  challenge: Challenge;
  files: SubmissionFiles;
  onApply: (files: SubmissionFiles) => void;
  disabled?: boolean;
}

const QUICK = ["Scaffold a starter", "Make it more colorful", "Add an animation", "Add interactivity"];

export function AssistPanel({ challenge, files, onApply, disabled }: AssistPanelProps) {
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(text: string) {
    const value = text.trim();
    if (!value || busy || disabled) return;
    setBusy(true);
    setError(null);
    try {
      const { files: next } = await requestAssist(challenge, files, value);
      onApply(next);
      setInstruction("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Assist failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[#0c0c16] p-3">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-violet-300">
        <span>✨ AI Vibecoding Assist</span>
        {busy && <span className="text-white/40">thinking…</span>}
      </div>
      <div className="flex gap-2">
        <input
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run(instruction)}
          disabled={disabled || busy}
          placeholder="Tell the AI what to build or change…"
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm outline-none focus:border-violet-400/50 disabled:opacity-50"
        />
        <button
          onClick={() => run(instruction)}
          disabled={disabled || busy || !instruction.trim()}
          className="rounded-lg bg-violet-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-400 disabled:opacity-40"
        >
          Send
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q}
            onClick={() => run(q)}
            disabled={disabled || busy}
            className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/60 transition hover:border-violet-400/50 hover:text-white disabled:opacity-40"
          >
            {q}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
    </div>
  );
}
