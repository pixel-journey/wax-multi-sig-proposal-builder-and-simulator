# AI handoff — multi-sig proposal builder

## Agent tooling

```bash
git clone https://github.com/wharfkit/skill.git ~/.claude/skills/wharfkit
```

| Source | Role |
| --- | --- |
| [WAX permissions](https://docs.wax.io/build/core-concepts/permissions) | Account thresholds |
| [eosio.msig](https://github.com/AntelopeIO/reference-contracts/tree/main/contracts/eosio.msig) | Named proposals |
| [wharfkit/skill](https://github.com/wharfkit/skill) | SessionKit for propose/approve/execute hosts |
| [social recovery](https://github.com/pixel-journey/wax-social-recovery-and-key-backup-tools) | Owner weights vs named proposals |

## Non-negotiables

1. Progress 50% when 1 of 2 weight approved (locked sample).
2. Threshold 10 with one weight-1 approver → score **60**, label **high** (critical ≥75).
3. Majority / supermajority of three equal weights both suggest **2**.
4. WAX mainnet chain id: `1064487b3cd1a897ce03ae5b6a865651747e2e152090f99c1d19d44e01aea5a4` — refuse a session that returns a different id when the host claims mainnet.
5. Action shapes are **unsent** in unit tests. Simulation UI ≠ broadcast.
6. Flag any single weight ≥ threshold.
7. msig pattern ports; chain id and proposer accounts are local.

## Prompt seeds

- "Using computeThresholdSnapshot and analyzeProposalRisks on this ProposalConfig JSON, report progress, remaining weight, and all risks with triggers."
- "Suggest weights for a 3-of-5 treasury multi-sig where no single key meets threshold."
- "List confirmation steps before WharfKit propose/approve/execute. Separate simulation from broadcast."
- "Contrast named eosio.msig proposals with owner permission weights in social recovery."

## Do not

- Auto-execute from the simulator.
- Treat a string `eosio.msig` as a completed proposal (see pausable lab).
- Skip chain-id checks on a claimed mainnet host.
