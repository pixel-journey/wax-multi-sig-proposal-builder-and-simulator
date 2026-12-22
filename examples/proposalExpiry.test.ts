import { describe, expect, it } from "vitest";
import {
  MAX_INNER_LIFETIME_SEC,
  MIN_INNER_LIFETIME_SEC,
  buildProposalsTable,
  canCancel,
  canExec,
  canPackInnerLifetime,
  isExpired,
  isProposalName,
} from "./proposalExpiry";

describe("proposal expiry", () => {
  it("refuses exec after inner expiration and allows cancel", () => {
    expect(canPackInnerLifetime(MIN_INNER_LIFETIME_SEC)).toBe(true);
    expect(canPackInnerLifetime(MIN_INNER_LIFETIME_SEC - 1)).toBe(false);
    expect(canPackInnerLifetime(MAX_INNER_LIFETIME_SEC + 1)).toBe(false);

    const live = { innerExpireAtSec: 2_000, nowSec: 1_000 };
    expect(isExpired(live)).toBe(false);
    expect(canExec(live, true).ok).toBe(true);
    expect(canExec(live, false).ok).toBe(false);

    const dead = { innerExpireAtSec: 1_000, nowSec: 1_000 };
    expect(isExpired(dead)).toBe(true);
    expect(canExec(dead, true).ok).toBe(false);
    expect(canCancel(dead).ok).toBe(true);

    expect(isProposalName("unpause1")).toBe(true);
    expect(isProposalName("BadName")).toBe(false);

    const req = buildProposalsTable("https://wax.greymass.com", "alice");
    expect(req.ok).toBe(true);
    if (req.ok) {
      expect(req.request.executed).toBe(false);
      expect(req.request.body).toMatchObject({
        code: "eosio.msig",
        scope: "alice",
        table: "proposal",
      });
    }
  });
});
