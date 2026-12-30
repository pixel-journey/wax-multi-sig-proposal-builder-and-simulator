# Multi-sig lifecycle plan

> **Trust:** `educational-reference`. `examples/msigLifecycle.ts` does not broadcast.

| Host state | Next step |
| --- | --- |
| Building outer envelope | `planPropose` |
| Co-signer present | `planApprove` |
| Weight short, not expired | `wait-approvals` |
| Weight met, inner still live | `exec` |
| Expired (met or not) | `cancel` — approvals do **not** extend expiry |

```ts
const after = planAfterApprovals({
  proposer: "alice",
  proposalName: "pay1",
  executer: "alice",
  canceler: "alice",
  config: { proposalName: "pay1", threshold: 2, approvals: [...] },
  clock: { innerExpireAtSec, nowSec },
});
// if after.next.step === "exec" → session.transact({ actions: [after.next.action] })
```

Inner packing and TAPOS remain host responsibility ([wax-offline-transaction-queue](https://github.com/pixel-journey/wax-offline-transaction-queue)). Threshold math: `examples/engines.ts`. Action shapes: [MSIG-SUBMIT.md](MSIG-SUBMIT.md).

## What this page will not claim

- Live `eosio.msig` table rows.
- That Discord headcount equals permission weight.
- A broadcast from this repository.
