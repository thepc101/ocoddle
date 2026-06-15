import type { Challenge, Judgement, Submission, SubmissionFiles } from "@/lib/types";

// Client-side AI facade. Talks to our own /api routes (which hold the Groq key
// server-side and fall back to deterministic mocks when it's absent). Callers
// never know or care whether a real model answered.

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error((detail as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function generatePrompt(opts: { theme?: string; seed?: string }): Promise<Challenge> {
  const { challenge } = await postJson<{ challenge: Challenge }>("/api/generate-prompt", opts);
  return challenge;
}

export async function requestAssist(
  challenge: Challenge,
  files: SubmissionFiles,
  instruction: string,
): Promise<{ files: SubmissionFiles; mocked: boolean }> {
  return postJson<{ files: SubmissionFiles; mocked: boolean }>("/api/assist", {
    challenge,
    files,
    instruction,
  });
}

export async function requestJudgement(
  challenge: Challenge,
  a: Submission,
  b: Submission,
): Promise<Judgement> {
  const { judgement } = await postJson<{ judgement: Judgement }>("/api/judge", {
    challenge,
    a,
    b,
  });
  return judgement;
}
