/**
 * Educational eosio.msig lifecycle planner.
 * Does not pack inner trx. Does not broadcast.
 */

import {
  buildApproveAction,
  buildCancelAction,
  buildExecAction,
  buildProposeAction,
  type Auth,
  type ChainAction,
} from "./msigActions";
import { canExec, type ProposalClock } from "./proposalExpiry";
import { computeThresholdSnapshot } from "./engines";
import type { ProposalConfig } from "./types";

export type LifecycleStep =
  | { step: "propose"; action: ChainAction; executed: false }
  | { step: "approve"; action: ChainAction; executed: false }
  | { step: "wait-approvals"; remainingWeight: number; executed: false }
  | { step: "exec"; action: ChainAction; executed: false }
  | { step: "cancel"; action: ChainAction; reason: string; executed: false }
  | { step: "blocked"; reason: string; executed: false };

export function planPropose(input: {
  proposer: string;
  proposalName: string;
  requested: Auth[];
  trx: Record<string, unknown>;
  permission?: string;
}): { ok: false; reason: string } | { ok: true; next: LifecycleStep } {
  const built = buildProposeAction(input);
  if (!built.ok) return built;
  return {
    ok: true,
    next: { step: "propose", action: built.action, executed: false },
  };
}

export function planApprove(input: {
  proposer: string;
  proposalName: string;
  level: Auth;
  proposal_hash?: string;
}): { ok: false; reason: string } | { ok: true; next: LifecycleStep } {
  const built = buildApproveAction(input);
  if (!built.ok) return built;
  return {
    ok: true,
    next: { step: "approve", action: built.action, executed: false },
  };
}

/**
 * After approvals are collected (host state), decide wait / exec / cancel.
 * Weight from permission model; expiry from inner packed trx clock.
 */
export function planAfterApprovals(input: {
  proposer: string;
  proposalName: string;
  executer: string;
  canceler: string;
  config: ProposalConfig;
  clock: ProposalClock;
  permission?: string;
}): { ok: true; next: LifecycleStep } {
  const snap = computeThresholdSnapshot(input.config);
  const execGate = canExec(input.clock, snap.thresholdMet);

  if (execGate.ok) {
    const built = buildExecAction({
      proposer: input.proposer,
      proposalName: input.proposalName,
      executer: input.executer,
      permission: input.permission,
    });
    if (!built.ok) {
      return {
        ok: true,
        next: { step: "blocked", reason: built.reason, executed: false },
      };
    }
    return {
      ok: true,
      next: { step: "exec", action: built.action, executed: false },
    };
  }

  if (!snap.thresholdMet) {
    // still gathering weight — only cancel if already expired
    if (input.clock.nowSec >= input.clock.innerExpireAtSec) {
      const cancel = buildCancelAction({
        proposer: input.proposer,
        proposalName: input.proposalName,
        canceler: input.canceler,
        permission: input.permission,
      });
      if (!cancel.ok) {
        return {
          ok: true,
          next: { step: "blocked", reason: cancel.reason, executed: false },
        };
      }
      return {
        ok: true,
        next: {
          step: "cancel",
          action: cancel.action,
          reason: "inner transaction expired before threshold was met",
          executed: false,
        },
      };
    }
    return {
      ok: true,
      next: {
        step: "wait-approvals",
        remainingWeight: snap.remainingWeight,
        executed: false,
      },
    };
  }

  // weight met but cannot exec (typically expired)
  const cancel = buildCancelAction({
    proposer: input.proposer,
    proposalName: input.proposalName,
    canceler: input.canceler,
    permission: input.permission,
  });
  if (!cancel.ok) {
    return {
      ok: true,
      next: { step: "blocked", reason: cancel.reason, executed: false },
    };
  }
  return {
    ok: true,
    next: {
      step: "cancel",
      action: cancel.action,
      reason: execGate.reason,
      executed: false,
    },
  };
}

export function msigLifecycleHonesty(): {
  approvalsDoNotExtendExpiry: true;
  executedAlwaysFalseUntilHost: true;
} {
  return {
    approvalsDoNotExtendExpiry: true,
    executedAlwaysFalseUntilHost: true,
  };
}
