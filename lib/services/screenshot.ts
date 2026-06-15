import type { SubmissionFiles } from "@/lib/types";

// Client wrapper for the server-side screenshot service. Returns a PNG data URL
// of the rendered submission, or null when no screenshot backend is configured
// (the judge then falls back to code + the live side-by-side render). Never
// throws — a failed capture must not break the battle flow.
export async function captureSubmission(files: SubmissionFiles): Promise<string | null> {
  try {
    const res = await fetch("/api/screenshot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ files }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { dataUrl?: string | null };
    return data.dataUrl ?? null;
  } catch {
    return null;
  }
}
