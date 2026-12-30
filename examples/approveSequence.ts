import type { Approval } from "./types";
import {
  buildApproveAction,
  requireAction,
  type ChainAction,
} from "./msigActions";

/**
 * Ordered approve actions for accounts that have hasApproved=true in simulation,
 * or all approvers if forceAll.
 */
export function buildApproveSequence(input: {
  proposer: string;
  proposalName: string;
  approvals: Approval[];
  forceAll?: boolean;
  proposalHash?: string;
}): ChainAction[] {
  const list = input.forceAll
    ? input.approvals
    : input.approvals.filter((a) => a.hasApproved);
  return list.map((a) =>
    requireAction(
      buildApproveAction({
        proposer: input.proposer,
        proposalName: input.proposalName,
        level: {
          actor: a.account,
          permission: a.permission ?? "active",
        },
        proposal_hash: input.proposalHash,
      })
    )
  );
}

export function sequenceSummary(actions: ChainAction[]): string {
  return actions
    .map(
      (a, i) =>
        `${i + 1}. ${a.name} by ${(a.authorization[0] && a.authorization[0].actor) || "?"}`
    )
    .join("\n");
}
