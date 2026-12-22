/**
 * Educational rules for eosio.msig proposal lifetime.
 * The inner trx carries its own expiration. Approvals do not extend it.
 * This file does not broadcast.
 *
 * Teaching defaults:
 * - Prefer an inner expiration at least a few hours out so co-signers can act.
 * - After expiration, exec is refused; cancel (or ignore) is the path.
 */

export const MIN_INNER_LIFETIME_SEC = 300;
export const MAX_INNER_LIFETIME_SEC = 3600 * 24 * 14; // 14 days teaching upper bound

export type ProposalClock = {
  /** unix seconds when the inner packed trx expires */
  innerExpireAtSec: number;
  /** unix seconds "now" for the check */
  nowSec: number;
};

export function innerLifetimeSec(headTimeSec: number, expireTimeSec: number): number {
  if (!Number.isInteger(headTimeSec) || !Number.isInteger(expireTimeSec)) {
    throw new Error("times must be integer unix seconds");
  }
  return expireTimeSec - headTimeSec;
}

export function canPackInnerLifetime(lifetimeSec: number): boolean {
  return (
    Number.isInteger(lifetimeSec) &&
    lifetimeSec >= MIN_INNER_LIFETIME_SEC &&
    lifetimeSec <= MAX_INNER_LIFETIME_SEC
  );
}

export function isExpired(clock: ProposalClock): boolean {
  return clock.nowSec >= clock.innerExpireAtSec;
}

/**
 * exec is only sensible while the inner trx is still within its expiration window.
 * Approvals already collected do not revive an expired trx.
 */
export function canExec(clock: ProposalClock, weightMet: boolean): {
  ok: boolean;
  reason: string;
} {
  if (!weightMet) return { ok: false, reason: "requested weight not met" };
  if (isExpired(clock)) {
    return {
      ok: false,
      reason: "inner transaction expired; cancel or propose again, do not exec",
    };
  }
  return { ok: true, reason: "weight met and inner trx still within expiration" };
}

/** Cancel remains the cleanup path after expiry (or before). */
export function canCancel(clock: ProposalClock): {
  ok: boolean;
  reason: string;
} {
  if (isExpired(clock)) {
    return { ok: true, reason: "expired proposal may be cancelled to free the name" };
  }
  return { ok: true, reason: "proposer (or authorized canceler) may cancel before exec" };
}

/** Proposal names are Antelope names (1-12, a-z1-5.). */
export function isProposalName(name: string): boolean {
  return /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/.test(name);
}

/** Unsent table probe: proposals under proposer scope. */
export function buildProposalsTable(
  origin: string,
  proposer: string,
  limit = 20
): {
  ok: false;
  reason: string;
} | {
  ok: true;
  request: {
    method: "POST";
    url: string;
    body: Record<string, unknown>;
    executed: false;
  };
} {
  let base: URL;
  try {
    base = new URL(origin);
  } catch {
    return { ok: false, reason: "origin must be an https URL" };
  }
  if (base.protocol !== "https:" || base.pathname !== "/") {
    return { ok: false, reason: "origin must be https with no path" };
  }
  if (!isProposalName(proposer)) return { ok: false, reason: "proposer must be an Antelope name" };
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return { ok: false, reason: "limit must be 1 to 100" };
  }
  return {
    ok: true,
    request: {
      method: "POST",
      url: new URL("/v1/chain/get_table_rows", base).toString(),
      body: {
        json: true,
        code: "eosio.msig",
        scope: proposer,
        table: "proposal",
        limit,
      },
      executed: false,
    },
  };
}
