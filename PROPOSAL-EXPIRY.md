# Proposal expiry vs exec

> **Trust:** `educational-reference`. `examples/proposalExpiry.ts` does not broadcast.

An `eosio.msig` proposal wraps an **inner transaction**. That inner trx has its own `expiration`. Approvals do not extend it. When the window closes, **`exec` is the wrong path** — cancel (or leave it) and propose again if needed.

## Locked rules

| Rule | Teaching value |
| --- | --- |
| Min inner lifetime | **300** s |
| Max inner lifetime | **14** days (upper bound in this lab) |
| Weight met, still live | `canExec` ok |
| Weight met, expired | `canExec` **false** — cancel or re-propose |
| Cancel after expiry | Allowed (frees the proposal name) |
| Proposal name | Antelope name shape |
| Unsent table | `eosio.msig` / scope proposer / table `proposal` limit **1–100** |

Related: TAPOS freshness for any packed trx is [wax-offline-transaction-queue](https://github.com/pixel-journey/wax-offline-transaction-queue). Threshold arithmetic is already in this repo's majority / weight engines.

## Operator checklist

1. Pack the inner trx with enough lifetime for every co-signer to approve.
2. Track approvals against the **account permission threshold**, not against "number of people in the Discord."
3. Before `exec`, re-check that the inner expiration is still in the future.
4. If expired, `cancel` then `propose` with a new name or after the old row is gone.

## What this page will not claim

- A live `eosio.msig` table read.
- That 14 days is a chain hard limit — it is a teaching upper bound here; re-check `max_transaction_lifetime` on the network you use.
