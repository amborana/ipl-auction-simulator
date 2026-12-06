export interface FranchiseRewardMetrics {
  /** All quality metrics are basis points in the inclusive range 0..10,000. */
  readonly squadQualityBps: number;
  readonly roleCoverageBps: number;
  readonly budgetEfficiencyBps: number;
  readonly playerDevelopmentBps: number;
  readonly seasonPerformanceBps: number;
  readonly ruleViolations: number;
}

export interface FranchiseRewardWeights {
  readonly squadQualityBps: number;
  readonly roleCoverageBps: number;
  readonly budgetEfficiencyBps: number;
  readonly playerDevelopmentBps: number;
  readonly seasonPerformanceBps: number;
}

export interface FranchiseReward {
  readonly rewardBps: number;
  readonly eligibleForLearning: boolean;
  readonly disqualificationReason: "rule-violation" | null;
}

export const DEFAULT_FRANCHISE_REWARD_WEIGHTS: FranchiseRewardWeights = Object.freeze({
  squadQualityBps: 2_500,
  roleCoverageBps: 2_000,
  budgetEfficiencyBps: 1_500,
  playerDevelopmentBps: 1_000,
  seasonPerformanceBps: 3_000,
});

function assertBasisPoints(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0 || value > 10_000) {
    throw new Error(field + " must be an integer from 0 to 10000");
  }
}

export function calculateFranchiseReward(
  metrics: FranchiseRewardMetrics,
  weights: FranchiseRewardWeights = DEFAULT_FRANCHISE_REWARD_WEIGHTS,
): FranchiseReward {
  const metricFields = [
    "squadQualityBps", "roleCoverageBps", "budgetEfficiencyBps",
    "playerDevelopmentBps", "seasonPerformanceBps",
  ] as const;
  for (const key of metricFields) {
    if (!Object.hasOwn(metrics, key)) throw new Error("Missing reward metric: " + key);
    assertBasisPoints(metrics[key], key);
  }
  if (!Number.isSafeInteger(metrics.ruleViolations) || metrics.ruleViolations < 0) {
    throw new Error("ruleViolations must be a non-negative safe integer");
  }

  const weightFields = [
    "squadQualityBps", "roleCoverageBps", "budgetEfficiencyBps",
    "playerDevelopmentBps", "seasonPerformanceBps",
  ] as const;
  if (Object.keys(weights).length !== weightFields.length) throw new Error("Reward weights must define exactly the five supported objectives");
  let totalWeight = 0;
  for (const key of weightFields) {
    if (!Object.hasOwn(weights, key)) throw new Error("Missing reward weight: " + key);
    const value = weights[key];
    if (!Number.isSafeInteger(value) || value < 0) throw new Error(key + " weight must be a non-negative safe integer");
    totalWeight += value;
  }
  if (totalWeight !== 10_000) throw new Error("Reward weights must sum to 10000 basis points");

  if (metrics.ruleViolations > 0) {
    return { rewardBps: 0, eligibleForLearning: false, disqualificationReason: "rule-violation" };
  }

  const rewardBps = Math.round(
    (metrics.squadQualityBps * weights.squadQualityBps
      + metrics.roleCoverageBps * weights.roleCoverageBps
      + metrics.budgetEfficiencyBps * weights.budgetEfficiencyBps
      + metrics.playerDevelopmentBps * weights.playerDevelopmentBps
      + metrics.seasonPerformanceBps * weights.seasonPerformanceBps) / 10_000,
  );

  return { rewardBps, eligibleForLearning: true, disqualificationReason: null };
}
