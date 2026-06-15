import { NextResponse } from "next/server";
import { z } from "zod";
import { LIMITS } from "@/lib/config";
import { groqJudge, isGroqConfigured } from "@/lib/services/groq";
import { judgeHeuristic } from "@/lib/services/judge-heuristic";
import type { Submission } from "@/lib/types";

export const runtime = "nodejs";

const filesSchema = z.object({
  html: z.string().max(LIMITS.MAX_FILE_CHARS),
  css: z.string().max(LIMITS.MAX_FILE_CHARS),
  js: z.string().max(LIMITS.MAX_FILE_CHARS),
});

// Screenshot is a data URL; cap its length to bound payload size.
const screenshotSchema = z
  .string()
  .max(LIMITS.MAX_SCREENSHOT_BYTES)
  .regex(/^data:image\/(png|jpeg|webp);base64,/, "must be an image data URL")
  .nullable();

const submissionSchema = z.object({
  playerId: z.string().max(64),
  files: filesSchema,
  screenshot: screenshotSchema,
});

const bodySchema = z.object({
  challenge: z.object({
    id: z.string().max(64),
    title: z.string().max(80),
    prompt: z.string().max(800),
    theme: z.string().max(40).optional(),
  }),
  a: submissionSchema,
  b: submissionSchema,
});

export async function POST(req: Request) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const a = body.a as Submission;
  const b = body.b as Submission;

  if (isGroqConfigured()) {
    try {
      const judgement = await groqJudge(body.challenge, a, b);
      return NextResponse.json({ judgement });
    } catch (err) {
      console.error("judge: Groq failed, falling back to heuristic:", err);
    }
  }

  const judgement = judgeHeuristic(body.challenge, a, b);
  return NextResponse.json({ judgement });
}
