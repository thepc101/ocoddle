import { NextResponse } from "next/server";
import { z } from "zod";
import { LIMITS } from "@/lib/config";
import { assistFallback } from "@/lib/services/assist-fallback";
import { groqAssist, isGroqConfigured } from "@/lib/services/groq";
import { clampFiles } from "@/lib/utils";

export const runtime = "nodejs";

const filesSchema = z.object({
  html: z.string().max(LIMITS.MAX_FILE_CHARS),
  css: z.string().max(LIMITS.MAX_FILE_CHARS),
  js: z.string().max(LIMITS.MAX_FILE_CHARS),
});

const bodySchema = z.object({
  challenge: z.object({
    id: z.string().max(64),
    title: z.string().max(80),
    prompt: z.string().max(800),
    theme: z.string().max(40).optional(),
  }),
  files: filesSchema,
  instruction: z.string().min(1).max(LIMITS.MAX_ASSIST_CHARS),
});

export async function POST(req: Request) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (isGroqConfigured()) {
    try {
      const files = clampFiles(await groqAssist(body.challenge, body.files, body.instruction));
      return NextResponse.json({ files, mocked: false });
    } catch (err) {
      console.error("assist: Groq failed, falling back:", err);
    }
  }

  const files = clampFiles(assistFallback(body.challenge, body.files, body.instruction));
  return NextResponse.json({ files, mocked: true });
}
