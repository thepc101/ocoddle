import { NextResponse } from "next/server";
import { z } from "zod";
import { pickChallenge } from "@/lib/game/prompts";
import { groqGeneratePrompt, isGroqConfigured } from "@/lib/services/groq";
import { makeId } from "@/lib/utils";
import type { Challenge } from "@/lib/types";

export const runtime = "nodejs";

const bodySchema = z.object({
  theme: z.string().max(40).optional(),
  seed: z.string().max(64).optional(),
});

export async function POST(req: Request) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const seed = body.seed || makeId("seed_");

  if (isGroqConfigured()) {
    try {
      const { title, prompt } = await groqGeneratePrompt(body.theme);
      const challenge: Challenge = { id: makeId("c_"), title, prompt, theme: body.theme };
      return NextResponse.json({ challenge, mocked: false });
    } catch (err) {
      console.error("generate-prompt: Groq failed, falling back:", err);
    }
  }

  const challenge = pickChallenge(seed, body.theme);
  return NextResponse.json({ challenge, mocked: true });
}
