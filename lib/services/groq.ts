import "server-only";
import { z } from "zod";
import { LIMITS } from "@/lib/config";
import {
  CATEGORY_WEIGHTS,
  JUDGE_CATEGORIES,
  type Challenge,
  type JudgeCategory,
  type Judgement,
  type ScoreCard,
  type Submission,
  type SubmissionFiles,
} from "@/lib/types";
import { clamp } from "@/lib/utils";

// -----------------------------------------------------------------------------
// Server-only Groq client. Powers prompt generation, vibecoding assist, and the
// AI judge. The API key never leaves the server (these run inside /api routes).
// All functions THROW on any failure so the calling route can fall back to the
// offline mock — the app never hard-depends on Groq being reachable.
// -----------------------------------------------------------------------------

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

export function isGroqConfigured(): boolean {
  return !!process.env.GROQ_API_KEY;
}

function model(): string {
  return process.env.GROQ_MODEL || DEFAULT_MODEL;
}

type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

interface ChatMessage {
  role: "system" | "user";
  content: string | ContentPart[];
}

async function chat(messages: ChatMessage[], opts?: { json?: boolean; temperature?: number }): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY not configured");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: model(),
        messages,
        temperature: opts?.temperature ?? 0.6,
        max_tokens: 4096,
        ...(opts?.json ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Groq ${res.status}: ${detail.slice(0, 200)}`);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("Groq returned empty content");
    return content;
  } finally {
    clearTimeout(timeout);
  }
}

/** Extract the first JSON object from a model response (handles code fences). */
function parseJson<T>(raw: string, schema: z.ZodType<T>): T {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) text = fence[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1) text = text.slice(start, end + 1);
  return schema.parse(JSON.parse(text));
}

// ---------------------------------------------------------------------------
// Prompt generation
// ---------------------------------------------------------------------------
const challengeSchema = z.object({
  title: z.string().min(2).max(80),
  prompt: z.string().min(8).max(600),
});

export async function groqGeneratePrompt(theme?: string): Promise<Pick<Challenge, "title" | "prompt">> {
  const themeLine = theme ? `The challenge MUST fit the theme: "${theme}".` : "";
  const raw = await chat(
    [
      {
        role: "system",
        content:
          "You generate short, fun, frontend-only web app challenges for a 2-minute competitive coding game. " +
          "The app must be buildable with only HTML/CSS/JS, no APIs, no backend. " +
          'Respond ONLY as JSON: {"title": string, "prompt": string}.',
      },
      { role: "user", content: `Give me one creative challenge. ${themeLine}` },
    ],
    { json: true },
  );
  return parseJson(raw, challengeSchema);
}

// ---------------------------------------------------------------------------
// Vibecoding assist
// ---------------------------------------------------------------------------
const filesSchema = z.object({
  html: z.string().max(LIMITS.MAX_FILE_CHARS),
  css: z.string().max(LIMITS.MAX_FILE_CHARS),
  js: z.string().max(LIMITS.MAX_FILE_CHARS),
});

export async function groqAssist(
  challenge: Challenge,
  files: SubmissionFiles,
  instruction: string,
): Promise<SubmissionFiles> {
  const raw = await chat(
    [
      {
        role: "system",
        content:
          "You are an AI coding copilot inside a 2-minute frontend battle. The user gives an instruction and " +
          "their current HTML/CSS/JS. Return the COMPLETE updated files (not a diff). " +
          "Frontend only: no external APIs, no network, no imports from URLs. " +
          'Respond ONLY as JSON: {"html": string, "css": string, "js": string}.',
      },
      {
        role: "user",
        content:
          `Challenge: ${challenge.title} — ${challenge.prompt}\n\n` +
          `Instruction: ${instruction}\n\n` +
          `Current HTML:\n${files.html}\n\nCurrent CSS:\n${files.css}\n\nCurrent JS:\n${files.js}`,
      },
    ],
    { json: true },
  );
  return parseJson(raw, filesSchema);
}

// ---------------------------------------------------------------------------
// AI judge — sends BOTH screenshots AND code (the key anti-gaming design).
// ---------------------------------------------------------------------------
const cardSchema = z.object({
  visualDesign: z.number(),
  creativity: z.number(),
  functionality: z.number(),
  promptAdherence: z.number(),
  polish: z.number(),
});
const judgeSchema = z.object({
  a: cardSchema,
  b: cardSchema,
  winner: z.enum(["a", "b"]),
  reasoning: z.string().min(1).max(2000),
});

function toCard(c: z.infer<typeof cardSchema>): ScoreCard {
  const categories = {} as Record<JudgeCategory, number>;
  for (const cat of JUDGE_CATEGORIES) categories[cat] = clamp(Math.round(c[cat]), 0, 100);
  const overall = JUDGE_CATEGORIES.reduce((s, cat) => s + categories[cat] * CATEGORY_WEIGHTS[cat], 0);
  return { categories, overall: Math.round(overall * 10) / 10 };
}

export async function groqJudge(
  challenge: Challenge,
  a: Submission,
  b: Submission,
): Promise<Judgement> {
  const codeFor = (s: Submission) =>
    `HTML:\n${s.files.html}\n\nCSS:\n${s.files.css}\n\nJS:\n${s.files.js}`.slice(
      0,
      LIMITS.MAX_JUDGE_CODE_CHARS,
    );

  const content: ContentPart[] = [
    {
      type: "text",
      text:
        `Challenge: ${challenge.title} — ${challenge.prompt}\n\n` +
        "Two players each had 2 minutes to build a frontend-only website. " +
        "Judge primarily on the RENDERED SCREENSHOTS (what the user actually sees); " +
        "use the source code only as supporting evidence for functionality. " +
        "Do NOT reward verbose or padded code. Score each player 0-100 in: " +
        "visualDesign, creativity, functionality, promptAdherence, polish. " +
        'Respond ONLY as JSON: {"a":{...5 scores}, "b":{...5 scores}, "winner":"a"|"b", "reasoning": string}.',
    },
    { type: "text", text: "Player A screenshot:" },
  ];
  if (a.screenshot) content.push({ type: "image_url", image_url: { url: a.screenshot } });
  else content.push({ type: "text", text: "(no screenshot — render failed)" });
  content.push({ type: "text", text: `Player A code:\n${codeFor(a)}` });
  content.push({ type: "text", text: "Player B screenshot:" });
  if (b.screenshot) content.push({ type: "image_url", image_url: { url: b.screenshot } });
  else content.push({ type: "text", text: "(no screenshot — render failed)" });
  content.push({ type: "text", text: `Player B code:\n${codeFor(b)}` });

  const raw = await chat(
    [
      {
        role: "system",
        content:
          "You are a fair, decisive AI judge for a competitive vibecoding game. " +
          "You ALWAYS pick a winner. Judge what the user SEES in the screenshot first; " +
          "code is only supporting evidence. Explicitly do NOT reward longer, verbose, or " +
          "padded code — a short build that looks and works better beats a long one. " +
          "Be concrete: cite specific visual elements you see.",
      },
      { role: "user", content },
    ],
    { json: true, temperature: 0.2 },
  );

  const parsed = parseJson(raw, judgeSchema);
  return {
    a: toCard(parsed.a),
    b: toCard(parsed.b),
    winner: parsed.winner,
    reasoning: parsed.reasoning,
    mocked: false,
  };
}
