import { describe, expect, it } from "vitest";
import { LEADERBOARD_VIEWERS, canSeeLeaderboard } from "../src/config/leaderboard";

describe("who sees the leaderboard", () => {
  it("is the listed wallet, however its address is cased", () => {
    const [viewer] = LEADERBOARD_VIEWERS;
    expect(viewer).toBe("0xB1549E9BD6Da8d0edB0BFC2b2F1d68a76CD0ad06");
    expect(canSeeLeaderboard(viewer)).toBe(true);
    expect(canSeeLeaderboard(viewer!.toLowerCase())).toBe(true);
    expect(canSeeLeaderboard(`0x${viewer!.slice(2).toUpperCase()}`)).toBe(true);
  });

  it("is nobody else, and nobody without a wallet", () => {
    expect(canSeeLeaderboard("0x285Dc9998beF6f02Ac32924cDF0E0b06eB802459")).toBe(false);
    expect(canSeeLeaderboard(null)).toBe(false);
    expect(canSeeLeaderboard(undefined)).toBe(false);
    expect(canSeeLeaderboard("")).toBe(false);
  });
});
