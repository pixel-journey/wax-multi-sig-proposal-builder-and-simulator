import { describe, expect, it } from "vitest";
import type { Approval } from "./types";
import {
  isStrictMajority,
  isSupermajority,
  isUnderThreshold,
  isUnanimous,
  isZeroBoard,
  weightStillNeeded,
} from "./majorityFlags";

const board: Approval[] = [
  { account: "alice", weight: 1 },
  { account: "bob", weight: 1 },
  { account: "carol", weight: 1 },
];

describe("majority flags", () => {
  it("locks 2-of-3, supermajority, and the under-threshold case", () => {
    expect(isZeroBoard([])).toBe(true);
    expect(isStrictMajority(board, 2)).toBe(true);
    expect(isSupermajority(board, 2)).toBe(true);
    expect(isUnanimous(board, 3)).toBe(true);
    expect(isUnderThreshold(1, 10)).toBe(true);
    expect(weightStillNeeded(10, 1, 10)).toBe(9);
  });
});
