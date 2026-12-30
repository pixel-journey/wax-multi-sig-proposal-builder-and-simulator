import { describe, expect, it } from "vitest";
import {
  approvalsDoNotExtendExpiry,
  buildApproveAction,
  buildCancelAction,
  buildExecAction,
  buildInvalidateAction,
  buildProposeAction,
  exampleInnerTransfer,
  invalidateIsNotCancel,
} from "./msigActions";

describe("msigActions", () => {
  const requested = [
    { actor: "alice.wam", permission: "active" },
    { actor: "bob.wam", permission: "active" },
  ];

  it("builds propose envelope and refuses empty requested", () => {
    const inner = exampleInnerTransfer({
      from: "treasury",
      to: "bob.wam",
      quantity: "1.00000000 WAX",
    });
    const a = buildProposeAction({
      proposer: "alice.wam",
      proposalName: "pay1",
      requested,
      trx: { actions: [inner] },
    });
    expect(a.ok).toBe(true);
    if (a.ok) {
      expect(a.executed).toBe(false);
      expect(a.action.account).toBe("eosio.msig");
      expect(a.action.name).toBe("propose");
      expect(a.action.data.proposal_name).toBe("pay1");
    }

    expect(
      buildProposeAction({
        proposer: "alice.wam",
        proposalName: "pay1",
        requested: [],
        trx: { actions: [inner] },
      }).ok
    ).toBe(false);

    expect(
      buildProposeAction({
        proposer: "alice.wam",
        proposalName: "TOO_LONG_NAME_HERE",
        requested,
        trx: { actions: [inner] },
      }).ok
    ).toBe(false);
  });

  it("builds approve, cancel, exec, and invalidate", () => {
    const ap = buildApproveAction({
      proposer: "alice.wam",
      proposalName: "pay1",
      level: { actor: "bob.wam", permission: "active" },
    });
    expect(ap.ok).toBe(true);
    if (ap.ok) expect(ap.action.name).toBe("approve");

    const cancel = buildCancelAction({
      proposer: "alice.wam",
      proposalName: "pay1",
      canceler: "alice.wam",
    });
    expect(cancel.ok).toBe(true);
    if (cancel.ok) expect(cancel.action.name).toBe("cancel");

    const ex = buildExecAction({
      proposer: "alice.wam",
      proposalName: "pay1",
      executer: "carol.wam",
    });
    expect(ex.ok).toBe(true);
    if (ex.ok) expect(ex.action.name).toBe("exec");

    const inv = buildInvalidateAction({ account: "bob.wam" });
    expect(inv.ok).toBe(true);
    if (inv.ok) {
      expect(inv.action.name).toBe("invalidate");
      expect(inv.action.data.account).toBe("bob.wam");
      expect(inv.executed).toBe(false);
    }

    expect(approvalsDoNotExtendExpiry()).toBe(true);
    expect(invalidateIsNotCancel()).toBe(true);
  });
});
