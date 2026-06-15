import { LIMITS } from "@/lib/config";
import type { SubmissionFiles } from "@/lib/types";

/** Random url-safe id. Uses crypto when available, falls back gracefully. */
export function makeId(prefix = ""): string {
  let rand: string;
  const c = globalThis.crypto;
  if (c && typeof c.getRandomValues === "function") {
    const buf = new Uint8Array(8);
    c.getRandomValues(buf);
    rand = Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
  } else {
    // Last-resort fallback. Not used in security-sensitive paths.
    rand = Math.abs((globalThis.performance?.now?.() ?? 0) | 0).toString(36) + "x";
  }
  return prefix + rand;
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** Format seconds as M:SS for the battle countdown. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

/** Enforce per-buffer size caps. Returns a safe copy. */
export function clampFiles(files: SubmissionFiles): SubmissionFiles {
  const cap = (s: string) => (typeof s === "string" ? s.slice(0, LIMITS.MAX_FILE_CHARS) : "");
  return { html: cap(files.html), css: cap(files.css), js: cap(files.js) };
}

export const EMPTY_FILES: SubmissionFiles = { html: "", css: "", js: "" };
