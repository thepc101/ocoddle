"use client";

import { useEffect, useMemo, useRef } from "react";
import { buildSandboxDoc } from "@/lib/sandbox/template";
import type { SubmissionFiles } from "@/lib/types";

export interface ConsoleEntry {
  level: "log" | "warn" | "error" | "info";
  text: string;
  ts: number;
}

interface SandboxProps {
  files: SubmissionFiles;
  className?: string;
  title?: string;
  /** Receives forwarded console output from inside the sandbox. */
  onConsole?: (entry: ConsoleEntry) => void;
  /** Visually hide the rendered output (Blind Mog) while still running it. */
  hidden?: boolean;
}

/**
 * Renders untrusted submission code inside a hardened iframe.
 *
 * Security: sandbox="allow-scripts" WITHOUT allow-same-origin forces a null
 * origin, so the code cannot reach the host's cookies/localStorage/Supabase
 * session or the parent window. A strict CSP (injected in the srcdoc) blocks all
 * network access and forbids loading any external or first-party script.
 * See lib/sandbox/template.ts for the full rationale.
 */
export function Sandbox({ files, className, title = "submission preview", onConsole, hidden }: SandboxProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const doc = useMemo(() => buildSandboxDoc(files), [files]);

  useEffect(() => {
    if (!onConsole) return;
    function onMessage(e: MessageEvent) {
      const frame = iframeRef.current;
      if (!frame || e.source !== frame.contentWindow) return;
      const data = e.data as { __ocoddle?: boolean; type?: string; level?: string; args?: string[] } | undefined;
      if (!data || data.__ocoddle !== true || data.type !== "console") return;
      onConsole!({
        level: (data.level as ConsoleEntry["level"]) || "log",
        text: (data.args || []).join(" "),
        ts: Date.now(),
      });
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onConsole]);

  return (
    <iframe
      ref={iframeRef}
      title={title}
      // No allow-same-origin: keeps the document at a null origin (key isolation).
      sandbox="allow-scripts"
      srcDoc={doc}
      className={className}
      style={hidden ? { visibility: "hidden" } : undefined}
    />
  );
}
