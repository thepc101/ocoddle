import { describe, expect, it } from "vitest";
import { leagueForTrophies, trophiesToNextLeague } from "@/lib/game/leagues";

describe("leagueForTrophies", () => {
  it("maps boundary values to the right league", () => {
    expect(leagueForTrophies(0).name).toBe("Bronze");
    expect(leagueForTrophies(999).name).toBe("Bronze");
    expect(leagueForTrophies(1000).name).toBe("Silver");
    expect(leagueForTrophies(1500).name).toBe("Gold");
    expect(leagueForTrophies(2000).name).toBe("Platinum");
    expect(leagueForTrophies(2500).name).toBe("Diamond");
    expect(leagueForTrophies(3000).name).toBe("Master");
    expect(leagueForTrophies(99999).name).toBe("Master");
  });

  it("clamps negative trophies to Bronze", () => {
    expect(leagueForTrophies(-50).name).toBe("Bronze");
  });

  it("returns null distance for the top league", () => {
    expect(trophiesToNextLeague(3200)).toBeNull();
  });

  it("computes distance to the next league", () => {
    expect(trophiesToNextLeague(1400)).toBe(100); // 1500 - 1400
  });
});
