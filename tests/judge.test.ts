import { describe, expect, it } from "vitest";
import { judgeHeuristic } from "@/lib/services/judge-heuristic";
import { pickChallenge } from "@/lib/game/prompts";
import type { Submission } from "@/lib/types";

const challenge = pickChallenge("seed-1");

function sub(files: Partial<Submission["files"]>, shot = true): Submission {
  return {
    playerId: "p",
    files: { html: "", css: "", js: "", ...files },
    screenshot: shot ? "data:image/png;base64,xx" : null,
  };
}

describe("judgeHeuristic", () => {
  it("is deterministic for identical inputs", () => {
    const a = sub({ html: "<button>go</button>", css: "button{color:red}", js: "addEventListener('click',()=>{})" });
    const b = sub({ html: "<div>x</div>" });
    const r1 = judgeHeuristic(challenge, a, b);
    const r2 = judgeHeuristic(challenge, a, b);
    expect(r1).toEqual(r2);
  });

  it("rewards a richer submission over an empty one", () => {
    const rich = sub({
      html: "<canvas></canvas><button>go</button>",
      css: "body{background:linear-gradient(#000,#fff)}button{transition:.2s;border-radius:8px}@keyframes a{}",
      js: "const c=document.querySelector('canvas');addEventListener('click',()=>requestAnimationFrame(()=>{}))",
    });
    const empty = sub({});
    const r = judgeHeuristic(challenge, rich, empty);
    expect(r.winner).toBe("a");
    expect(r.a.overall).toBeGreaterThan(r.b.overall);
  });

  it("produces overall scores within 0..100", () => {
    const r = judgeHeuristic(challenge, sub({ html: "<h1>x</h1>" }), sub({ html: "<h1>y</h1>" }));
    for (const card of [r.a, r.b]) {
      expect(card.overall).toBeGreaterThanOrEqual(0);
      expect(card.overall).toBeLessThanOrEqual(100);
    }
  });

  it("always flags the heuristic verdict as mocked", () => {
    const r = judgeHeuristic(challenge, sub({}), sub({}));
    expect(r.mocked).toBe(true);
  });
});
