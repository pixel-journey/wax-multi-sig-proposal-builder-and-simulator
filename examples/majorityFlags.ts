/**
 * Flags on majority and supermajority suggestions.
 * Requests are not broadcast.
 */

import type { Approval } from "./types";
import {
  suggestMajorityThreshold,
  suggestSupermajorityThreshold,
  totalApproverWeight,
} from "./majorityThreshold";

export function isZeroBoard(approvals: Approval[]): boolean {
  return totalApproverWeight(approvals) <= 0;
}

/** True when the chosen threshold is exactly floor(total/2)+1. */
export function isStrictMajority(approvals: Approval[], threshold: number): boolean {
  return !isZeroBoard(approvals) && threshold === suggestMajorityThreshold(approvals);
}

/** True when the chosen threshold is the 2/3 supermajority. */
export function isSupermajority(approvals: Approval[], threshold: number): boolean {
  return !isZeroBoard(approvals) && threshold === suggestSupermajorityThreshold(approvals);
}

/** True when every weight unit must approve. */
export function isUnanimous(approvals: Approval[], threshold: number): boolean {
  const total = totalApproverWeight(approvals);
  return total > 0 && threshold === total;
}

/** Weight still needed after the listed approvals. Never negative. */
export function weightStillNeeded(totalWeight: number, approvedWeight: number, threshold: number): number {
  if (!Number.isFinite(totalWeight) || !Number.isFinite(approvedWeight) || !Number.isFinite(threshold)) {
    return 0;
  }
  return Math.max(0, threshold - Math.max(0, approvedWeight));
}

/** README case: one weight of 1 against threshold 10 is not enough. Score stays educational. */
export function isUnderThreshold(approvedWeight: number, threshold: number): boolean {
  return Number.isFinite(approvedWeight) && Number.isFinite(threshold) && approvedWeight < threshold;
}
