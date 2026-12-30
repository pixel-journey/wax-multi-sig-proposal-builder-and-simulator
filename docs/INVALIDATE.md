# invalidate vs cancel

> **Trust:** `educational-reference`. `buildInvalidateAction` does not broadcast.

| Action | Effect |
| --- | --- |
| `cancel` | Removes the **proposal** (proposer/canceler path) |
| `invalidate` | Clears **this account's** prior approval weight until it approves again |
| `unapprove` | Withdraws approval on a specific proposal |
| `exec` | Runs the inner trx once threshold is met |

```ts
const inv = buildInvalidateAction({ account: "bob.wam" });
// { account: "eosio.msig", name: "invalidate", data: { account: "bob.wam" } }
```

Re-check the live `eosio.msig` ABI on the target chain before packing. Approvals still do **not** extend the inner transaction expiration ([PROPOSAL-EXPIRY.md](../PROPOSAL-EXPIRY.md)).

## What this page will not claim

- That invalidate deletes the proposal row.
- Cross-chain ABI identity without a live `get_abi`.
- A broadcast from this repository.
