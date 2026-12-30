import { describe, expect, it } from "vitest";
import {
  msigLifecycleHonesty,
  planAfterApprovals,
  planApprove,
  planPropose,
} from "./msigLifecycle";
import type { ProposalConfig } from "./types";

const baseConfig = (approved: boolean[]): ProposalConfig => ({
  proposalName: "pay1",
  threshold: 2,
  approvals: [
    { account: "alice", weight: 1, hasApproved: approved[0] },
    { account: "bob", weight: 1, hasApproved: approved[1] },
    { account: "carol", weight: 1, hasApproved: approved[2] },
  ],
});

describe("msigLifecycle", () => {
  it("plans propose and approve shapes", () => {
    const p = planPropose({
      proposer: "alice",
      proposalName: "pay1",
      requested: [
        { actor: "alice", permission: "active" },
        { actor: "bob", permission: "active" },
      ],
      trx: { packed: true },
    });
    expect(p.ok).toBe(true);
    if (p.ok) expect(p.next.step).toBe("propose");

    const a = planApprove({
      proposer: "alice",
      proposalName: "pay1",
      level: { actor: "bob", permission: "active" },
    });
    expect(a.ok).toBe(true);
    if (a.ok) expect(a.next.step).toBe("approve");
  });

  it("waits when weight short; execs when met and live; cancels when expired", () => {
    const wait = planAfterApprovals({
      proposer: "alice",
      proposalName: "pay1",
      executer: "alice",
      canceler: "alice",
      config: baseConfig([true, false, false]),
      clock: { innerExpireAtSec: 2_000, nowSec: 1_000 },
    });
    expect(wait.next.step).toBe("wait-approvals");

    const exec = planAfterApprovals({
      proposer: "alice",
      proposalName: "pay1",
      executer: "alice",
      canceler: "alice",
      config: baseConfig([true, true, false]),
      clock: { innerExpireAtSec: 2_000, nowSec: 1_000 },
    });
    expect(exec.next.step).toBe("exec");

    const cancel = planAfterApprovals({
      proposer: "alice",
      proposalName: "pay1",
      executer: "alice",
      canceler: "alice",
      config: baseConfig([true, true, false]),
      clock: { innerExpireAtSec: 1_000, nowSec: 2_000 },
    });
    expect(cancel.next.step).toBe("cancel");

    expect(msigLifecycleHonesty().approvalsDoNotExtendExpiry).toBe(true);
  });
});
