import { describe, expect, it } from "vitest";
import { computeTrophyChange, TROPHY_RULES } from "@/lib/game/trophies";

describe("computeTrophyChange", () => {
  it("awards +25 for a first win with no streak bonus", () => {
    const r = computeTrophyChange(true, 30, 0);
    expect(r.delta).toBe(25);
    expect(r.newStreak).toBe(1);
  });

  it("adds streak bonus on consecutive wins", () => {
    // Going from streak 2 -> 3: bonus = (3-1)*5 = 10, total 35.
    const r = computeTrophyChange(true, 40, 2);
    expect(r.newStreak).toBe(3);
    expect(r.delta).toBe(TROPHY_RULES.WIN + 10);
  });

  it("applies a full loss when the margin is wide", () => {
    const r = computeTrophyChange(false, 40, 5);
    expect(r.delta).toBe(TROPHY_RULES.LOSS);
    expect(r.newStreak).toBe(0);
  });

  it("applies a close loss within the margin threshold", () => {
    const r = computeTrophyChange(false, TROPHY_RULES.CLOSE_MARGIN, 3);
    expect(r.delta).toBe(TROPHY_RULES.CLOSE_LOSS);
    expect(r.newStreak).toBe(0);
  });

  it("resets streak to zero on any loss", () => {
    expect(computeTrophyChange(false, 2, 9).newStreak).toBe(0);
  });
});
