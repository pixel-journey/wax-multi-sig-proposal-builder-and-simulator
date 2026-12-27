# Submit eosio.msig actions

> **Trust:** `educational-reference`. `examples/msigActions.ts` does not broadcast.

| Action | Required | Refusals in this lab |
| --- | --- | --- |
| **propose** | proposer, Antelope `proposal_name`, ≥1 `requested`, host-packed `trx` | Empty requested; bad names; missing trx object |
| **approve** / **unapprove** | proposer, name, `level` actor@permission | Bad names |
| **cancel** | proposer, name, canceler | Bad names |
| **exec** | proposer, name, executer | Bad names; **also** check inner expiry first — [PROPOSAL-EXPIRY.md](../PROPOSAL-EXPIRY.md) |

`executed` is always **false** on the builder result. The host only calls `session.transact` after the user confirms.

## Lifecycle (host)

1. Build the **inner** actions (e.g. `exampleInnerTransfer`).
2. **Serialize / pack** the inner transaction with WharfKit (expiration, TAPOS, signatures later). This lab does not pack.
3. `buildProposeAction({ …, trx: packed })` → user signs `eosio.msig::propose`.
4. Each co-signer: `buildApproveAction`.
5. Before exec: re-check inner **expiration** is still in the future and threshold weight is met.
6. `buildExecAction` — or `buildCancelAction` if expired / abandoned.

```ts
import {
  buildProposeAction,
  buildApproveAction,
  buildExecAction,
  exampleInnerTransfer,
} from "../examples/msigActions";

const inner = exampleInnerTransfer({
  from: "treasury",
  to: "bob.wam",
  quantity: "1.00000000 WAX",
  memo: "ops",
});

// Host packs `inner` into a transaction object (WharfKit) — not shown here.
const packed = { /* serialized trx from host */ };

const proposed = buildProposeAction({
  proposer: "alice.wam",
  proposalName: "pay1",
  requested: [
    { actor: "alice.wam", permission: "active" },
    { actor: "bob.wam", permission: "active" },
  ],
  trx: packed,
});
if (!proposed.ok) throw new Error(proposed.reason);

await session.transact({ actions: [proposed.action] });
```

## Security notes

- **Approvals do not extend expiry.** `approvalsDoNotExtendExpiry()` is true.
- Threshold is **permission weight**, not Discord headcount — majority engines in this repo.
- Inner transfer amounts and memos are part of the packed trx; reviewers must read the full inner payload before approve.
- Re-check WAX `max_transaction_lifetime` and chain_id on the network you use.

## What this page will not claim

- That the host-packed `trx` field is already valid TAPOS/expiration (host responsibility).
- Live `eosio.msig` table rows.
- A broadcast from this repository.

Related: [PROPOSAL-EXPIRY.md](../PROPOSAL-EXPIRY.md) · [wax-offline-transaction-queue](https://github.com/pixel-journey/wax-offline-transaction-queue) · [wax-permission-visualizer-and-editor](https://github.com/pixel-journey/wax-permission-visualizer-and-editor)
