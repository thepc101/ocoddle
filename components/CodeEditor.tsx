"use client";

import { useRef, useState } from "react";
import type { ConsoleEntry } from "@/components/Sandbox";
import type { SubmissionFiles } from "@/lib/types";

type Tab = keyof SubmissionFiles;
const TABS: { id: Tab; label: string }[] = [
  { id: "html", label: "HTML" },
  { id: "css", label: "CSS" },
  { id: "js", label: "JS" },
];

interface CodeEditorProps {
  files: SubmissionFiles;
  onChange: (files: SubmissionFiles) => void;
  readOnly?: boolean;
  console?: ConsoleEntry[];
}

export function CodeEditor({ files, onChange, readOnly, console: logs = [] }: CodeEditorProps) {
  const [tab, setTab] = useState<Tab>("html");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const [showConsole, setShowConsole] = useState(false);

  const errorCount = logs.filter((l) => l.level === "error").length;

  const [pasteBlocked, setPasteBlocked] = useState(false);

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Tab inserts two spaces instead of moving focus.
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = files[tab].slice(0, start) + "  " + files[tab].slice(end);
      onChange({ ...files, [tab]: next });
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  }

  // Anti-cheat: no pasting external code in. Type it yourself or use the AI.
  // We block paste, cut, and drop; copy is allowed.
  function blockPaste(e: React.ClipboardEvent | React.DragEvent) {
    e.preventDefault();
    setPasteBlocked(true);
    window.clearTimeout((blockPaste as { _t?: number })._t);
    (blockPaste as { _t?: number })._t = window.setTimeout(() => setPasteBlocked(false), 2200);
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0c0c16]">
      <div className="flex items-center gap-1 border-b border-white/10 px-2 py-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
              tab === t.id ? "bg-white/10 text-white" : "text-white/50 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          {errorCount > 0 && (
            <button
              onClick={() => setShowConsole((s) => !s)}
              className="rounded-md bg-red-500/15 px-2 py-1 text-xs font-semibold text-red-300"
            >
              {errorCount} error{errorCount > 1 ? "s" : ""}
            </button>
          )}
          <button
            onClick={() => setShowConsole((s) => !s)}
            className="rounded-md px-2 py-1 text-xs text-white/50 hover:text-white"
          >
            Console
          </button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        <textarea
          ref={taRef}
          value={files[tab]}
          readOnly={readOnly}
          spellCheck={false}
          onChange={(e) => onChange({ ...files, [tab]: e.target.value })}
          onKeyDown={handleKeyDown}
          onPaste={blockPaste}
          onCut={blockPaste}
          onDrop={blockPaste}
          onDragOver={(e) => e.preventDefault()}
          placeholder={readOnly ? "" : `Type your ${tab.toUpperCase()} here — or ask the AI below 👇`}
          className="mono thin-scroll absolute inset-0 resize-none bg-transparent p-3 text-[13px] leading-relaxed text-white/90 outline-none placeholder:text-white/25"
        />
        {pasteBlocked && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-red-500/90 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
            🚫 No pasting — type it or use the AI. No LARPing as a 10x dev.
          </div>
        )}
      </div>

      {showConsole && (
        <div className="thin-scroll max-h-40 overflow-auto border-t border-white/10 bg-black/40 p-2 text-xs">
          {logs.length === 0 ? (
            <p className="text-white/30">No console output.</p>
          ) : (
            logs.slice(-50).map((l, i) => (
              <div
                key={i}
                className={`mono whitespace-pre-wrap ${
                  l.level === "error" ? "text-red-300" : l.level === "warn" ? "text-amber-300" : "text-white/60"
                }`}
              >
                {l.text}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
