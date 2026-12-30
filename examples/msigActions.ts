/**
 * eosio.msig action payload builders for WharfKit session.transact.
 * Inner `trx` for propose must be serialized by the host (WharfKit API).
 * These builders cover the outer msig envelope only.
 * Does not broadcast. executed is always false on validated helpers.
 */

export type Auth = { actor: string; permission: string };

export interface ChainAction {
  account: string;
  name: string;
  authorization: Auth[];
  data: Record<string, unknown>;
}

const MSIG = "eosio.msig";
const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

function isName(s: string): boolean {
  return NAME.test(s);
}

function isAuth(a: Auth): boolean {
  return isName(a.actor) && isName(a.permission);
}

export type BuildResult =
  | { ok: false; reason: string }
  | { ok: true; action: ChainAction; executed: false };

/** Return the unsigned action, or throw the validation refusal. */
export function requireAction(built: BuildResult): ChainAction {
  if (!built.ok) {
    throw new Error(built.reason);
  }
  return built.action;
}

/**
 * propose — requires at least one requested approver and a host-packed trx.
 * Proposal name must be an Antelope name (≤12, a-z1-5.).
 */
export function buildProposeAction(input: {
  proposer: string;
  proposalName: string;
  requested: Auth[];
  /** Host supplies packed/serialized transaction object from WharfKit */
  trx: Record<string, unknown>;
  permission?: string;
}): BuildResult {
  if (!isName(input.proposer)) return { ok: false, reason: "proposer must be an Antelope name" };
  if (!isName(input.proposalName)) {
    return { ok: false, reason: "proposal_name must be an Antelope name (a-z1-5., max 12)" };
  }
  if (!input.requested.length) {
    return { ok: false, reason: "requested must contain at least one permission level" };
  }
  for (const r of input.requested) {
    if (!isAuth(r)) return { ok: false, reason: "each requested level needs Antelope actor@permission" };
  }
  if (input.trx == null || typeof input.trx !== "object") {
    return { ok: false, reason: "trx must be a host-packed object (WharfKit serialize)" };
  }

  return {
    ok: true,
    executed: false,
    action: {
      account: MSIG,
      name: "propose",
      authorization: [
        { actor: input.proposer, permission: input.permission ?? "active" },
      ],
      data: {
        proposer: input.proposer,
        proposal_name: input.proposalName,
        requested: input.requested,
        trx: input.trx,
      },
    },
  };
}

export function buildApproveAction(input: {
  proposer: string;
  proposalName: string;
  level: Auth;
  /** Optional proposal hash when required by chain version */
  proposal_hash?: string;
}): BuildResult {
  if (!isName(input.proposer) || !isName(input.proposalName)) {
    return { ok: false, reason: "proposer and proposal_name must be Antelope names" };
  }
  if (!isAuth(input.level)) {
    return { ok: false, reason: "level must be Antelope actor@permission" };
  }
  const data: Record<string, unknown> = {
    proposer: input.proposer,
    proposal_name: input.proposalName,
    level: input.level,
  };
  if (input.proposal_hash) data.proposal_hash = input.proposal_hash;
  return {
    ok: true,
    executed: false,
    action: {
      account: MSIG,
      name: "approve",
      authorization: [input.level],
      data,
    },
  };
}

export function buildUnapproveAction(input: {
  proposer: string;
  proposalName: string;
  level: Auth;
}): BuildResult {
  if (!isName(input.proposer) || !isName(input.proposalName)) {
    return { ok: false, reason: "proposer and proposal_name must be Antelope names" };
  }
  if (!isAuth(input.level)) {
    return { ok: false, reason: "level must be Antelope actor@permission" };
  }
  return {
    ok: true,
    executed: false,
    action: {
      account: MSIG,
      name: "unapprove",
      authorization: [input.level],
      data: {
        proposer: input.proposer,
        proposal_name: input.proposalName,
        level: input.level,
      },
    },
  };
}

export function buildCancelAction(input: {
  proposer: string;
  proposalName: string;
  canceler: string;
  permission?: string;
}): BuildResult {
  if (!isName(input.proposer) || !isName(input.proposalName) || !isName(input.canceler)) {
    return { ok: false, reason: "proposer, proposal_name, and canceler must be Antelope names" };
  }
  return {
    ok: true,
    executed: false,
    action: {
      account: MSIG,
      name: "cancel",
      authorization: [
        { actor: input.canceler, permission: input.permission ?? "active" },
      ],
      data: {
        proposer: input.proposer,
        proposal_name: input.proposalName,
        canceler: input.canceler,
      },
    },
  };
}

export function buildExecAction(input: {
  proposer: string;
  proposalName: string;
  executer: string;
  permission?: string;
}): BuildResult {
  if (!isName(input.proposer) || !isName(input.proposalName) || !isName(input.executer)) {
    return { ok: false, reason: "proposer, proposal_name, and executer must be Antelope names" };
  }
  return {
    ok: true,
    executed: false,
    action: {
      account: MSIG,
      name: "exec",
      authorization: [
        { actor: input.executer, permission: input.permission ?? "active" },
      ],
      data: {
        proposer: input.proposer,
        proposal_name: input.proposalName,
        executer: input.executer,
      },
    },
  };
}

/**
 * invalidate — marks the account so its prior approvals no longer count
 * until a new approval is given. Distinct from cancel (which removes the proposal).
 * Host must confirm the live eosio.msig ABI on the target chain.
 */
export function buildInvalidateAction(input: {
  account: string;
  permission?: string;
}): BuildResult {
  if (!isName(input.account)) {
    return { ok: false, reason: "account must be an Antelope name" };
  }
  return {
    ok: true,
    executed: false,
    action: {
      account: MSIG,
      name: "invalidate",
      authorization: [
        { actor: input.account, permission: input.permission ?? "active" },
      ],
      data: {
        account: input.account,
      },
    },
  };
}

/** Example inner transfer the host would pack into propose.trx */
export function exampleInnerTransfer(input: {
  from: string;
  to: string;
  quantity: string;
  memo?: string;
}): ChainAction {
  return {
    account: "eosio.token",
    name: "transfer",
    authorization: [{ actor: input.from, permission: "active" }],
    data: {
      from: input.from,
      to: input.to,
      quantity: input.quantity,
      memo: input.memo ?? "",
    },
  };
}

/** Approvals do not extend the inner transaction expiration. */
export function approvalsDoNotExtendExpiry(): true {
  return true;
}

/** invalidate clears prior approval weight; it does not delete the proposal row. */
export function invalidateIsNotCancel(): true {
  return true;
}
