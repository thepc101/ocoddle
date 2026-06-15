import {
  CATEGORY_WEIGHTS,
  JUDGE_CATEGORIES,
  type Challenge,
  type JudgeCategory,
  type Judgement,
  type ScoreCard,
  type Submission,
} from "@/lib/types";
import { clamp } from "@/lib/utils";

// Deterministic offline judge used when no GROQ_API_KEY is set. It scores from
// code SIGNALS (distinct capabilities present), deliberately NOT from raw code
// length — padding your code shouldn't win. The real judge additionally looks at
// screenshots; this is the playable placeholder.

function has(s: string, re: RegExp): boolean {
  return re.test(s);
}
function count(s: string, re: RegExp): number {
  return (s.match(re) || []).length;
}
/** Award `pts` if the signal is present (feature-based, not volume-based). */
function flag(present: boolean, pts: number): number {
  return present ? pts : 0;
}

function scoreOne(card: { html: string; css: string; js: string }, challenge: Challenge, hasShot: boolean): ScoreCard {
  const css = card.css.toLowerCase();
  const js = card.js.toLowerCase();
  const html = card.html.toLowerCase();
  const all = `${html}\n${css}\n${js}`;
  const nonEmpty = all.replace(/\s/g, "").length > 30;

  if (!nonEmpty) {
    // An empty/near-empty submission floors out across the board.
    const zero = { visualDesign: 8, creativity: 6, functionality: 4, promptAdherence: 6, polish: 4 };
    return finalize(zero);
  }

  // ---- Visual design: layout + color + depth ----
  let visual = 34;
  visual += flag(has(css, /gradient/), 14);
  visual += flag(has(css, /border-radius/), 8);
  visual += flag(has(css, /box-shadow|filter:\s*blur|backdrop-filter/), 12);
  visual += flag(has(css, /flex|grid/), 12);
  visual += flag(has(css, /@media/), 6);
  visual += clamp(new Set(all.match(/#[0-9a-f]{3,6}|hsl\(|rgb\(/g) || []).size * 2, 0, 14);

  // ---- Creativity: distinct expressive techniques ----
  let creativity = 30;
  creativity += flag(has(all, /<canvas|getcontext/), 16);
  creativity += flag(has(all, /<svg|<path|<circle|<rect/), 12);
  creativity += flag(has(css, /@keyframes|animation/), 14);
  creativity += flag(has(js, /math\.random/), 8);
  creativity += flag(has(js, /requestanimationframe/), 8);

  // ---- Functionality: real interactivity, not boilerplate ----
  let functionality = 28;
  functionality += clamp(new Set(all.match(/addeventlistener|onclick/g) || []).size * 8, 0, 24);
  functionality += flag(has(html, /<button|<input|<select|<textarea/), 14);
  functionality += flag(has(js, /setinterval|settimeout|requestanimationframe/), 10);
  functionality += flag(has(js, /queryselector|getelementby/), 8);
  functionality += flag(has(js, /if\s*\(|switch|for\s*\(|while\s*\(/), 8); // actual logic

  // ---- Prompt adherence: keyword overlap with the challenge ----
  const words = `${challenge.title} ${challenge.prompt}`
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP.has(w));
  const unique = Array.from(new Set(words)).slice(0, 12);
  const hits = unique.filter((w) => all.includes(w)).length;
  const adherence = 48 + (unique.length ? (hits / unique.length) * 48 : 0);

  // ---- Polish: micro-interactions + it actually rendered ----
  let polish = 32;
  polish += flag(has(css, /transition/), 16);
  polish += flag(has(css, /:hover|:active|:focus/), 14);
  polish += flag(has(css, /@keyframes/), 10);
  polish += flag(hasShot, 14); // captured a real screenshot => it rendered

  // Penalize obvious breakage (syntax-ish smells) lightly.
  const broken = count(js, /\bfunction\s+\w+\s*\([^)]*\)\s*\{/g) > 0 && /for\s*\([^;]*[a-z0-9]\s+[a-z0-9]/.test(js);
  const penalty = broken ? 8 : 0;

  return finalize({
    visualDesign: visual - penalty,
    creativity: creativity - penalty,
    functionality: functionality - penalty,
    promptAdherence: adherence,
    polish: polish - penalty,
  });
}

function finalize(raw: Record<JudgeCategory, number>): ScoreCard {
  const categories = {} as Record<JudgeCategory, number>;
  for (const c of JUDGE_CATEGORIES) categories[c] = clamp(Math.round(raw[c]), 0, 100);
  const overall = JUDGE_CATEGORIES.reduce((s, c) => s + categories[c] * CATEGORY_WEIGHTS[c], 0);
  return { categories, overall: Math.round(overall * 10) / 10 };
}

const STOP = new Set([
  "build", "create", "make", "design", "with", "that", "your", "this", "into",
  "must", "only", "everything", "external", "local", "locally", "browser",
  "frontend", "backend", "data", "apis", "the", "and", "for", "invent", "them",
  "imaginable", "actually", "want", "feel", "look", "lean",
]);

const LABEL: Record<JudgeCategory, string> = {
  visualDesign: "visual design",
  creativity: "creativity",
  functionality: "functionality",
  promptAdherence: "prompt adherence",
  polish: "polish",
};

export function judgeHeuristic(challenge: Challenge, a: Submission, b: Submission): Judgement {
  const cardA = scoreOne(a.files, challenge, !!a.screenshot);
  const cardB = scoreOne(b.files, challenge, !!b.screenshot);

  const winner: "a" | "b" = cardB.overall > cardA.overall ? "b" : "a";
  const win = winner === "a" ? cardA : cardB;
  const lose = winner === "a" ? cardB : cardA;
  const margin = Math.abs(cardA.overall - cardB.overall);

  const topCat = JUDGE_CATEGORIES.reduce((best, c) => (win.categories[c] > win.categories[best] ? c : best));
  const loserBest = JUDGE_CATEGORIES.reduce((best, c) => (lose.categories[c] > lose.categories[best] ? c : best));

  const winLetter = winner.toUpperCase();
  const loseLetter = winner === "a" ? "B" : "A";
  const verdictWord = margin < 4 ? "barely edged it" : margin > 18 ? "absolutely cooked the lobby" : "took the W";

  const reasoning =
    `Player ${winLetter} ${verdictWord}, ${win.overall} to ${lose.overall}. ` +
    `Their ${LABEL[topCat]} carried — it ate. ` +
    `Player ${loseLetter} had a real moment in ${LABEL[loserBest]} but came up mid on the weighted total. ` +
    `(Offline heuristic judge — drop in a GROQ_API_KEY for a screenshot-aware verdict, no cap.)`;

  return { a: cardA, b: cardB, winner, reasoning, mocked: true };
}
