import { describe, expect, it } from "vitest";
import {
  isAgentTrainingExperience,
  type AgentExperience,
  type AgentPolicyState,
} from "../src/engine/learning/contracts";
import {
  calculateFranchiseReward,
  DEFAULT_FRANCHISE_REWARD_WEIGHTS,
} from "../src/engine/learning/reward";
import { evaluateAgainstBaseline } from "../src/engine/learning/evaluation";

const sampleExperience: AgentExperience = {
  schemaVersion: 1,
  observationId: "obs-001",
  experimentId: "experiment-001",
  scenarioId: "holdout-001",
  scenarioSplit: "holdout",
  sourceKind: "simulated",
  rulesetId: "ipl-men-2026",
  engineVersion: "0.1.0",
  seed: 12345,
  franchiseId: "harbour",
  agentId: "harbour-agent",
  policyVersion: "baseline-v1",
  action: { type: "bid", playerId: "player-1", amountLakhs: 250 },
  actionAccepted: true,
  rewardBps: 7200,
  rewardMetrics: {
    squadQualityBps: 7000,
    roleCoverageBps: 8000,
    budgetEfficiencyBps: 7500,
    playerDevelopmentBps: 6000,
    seasonPerformanceBps: 7000,
    ruleViolations: 0,
  },
};

const samplePolicy: AgentPolicyState = {
  schemaVersion: 1,
  agentId: "harbour-agent",
  policyId: "balanced-auction-policy",
  policyVersion: "1.0.0",
  algorithm: "deterministic-baseline",
  parameters: { aggressionBps: 4500, purseReserveBps: 1200 },
  frozen: true,
  updatedThroughObservationId: null,
};

describe("trainable agent contracts", () => {
  it("captures reproducibility and provenance metadata", () => {
    expect(sampleExperience).toMatchObject({
      sourceKind: "simulated",
      scenarioSplit: "holdout",
      rulesetId: "ipl-men-2026",
      seed: 12345,
      policyVersion: "baseline-v1",
    });
    expect(samplePolicy.frozen).toBe(true);
  });

  it("keeps real-world player evidence out of policy-training ingestion", () => {
    expect(isAgentTrainingExperience(sampleExperience)).toBe(true);
    expect(isAgentTrainingExperience({ sourceKind: "real-world" })).toBe(false);
  });
});

describe("franchise reward", () => {
  const metrics = {
    squadQualityBps: 8000,
    roleCoverageBps: 7000,
    budgetEfficiencyBps: 9000,
    playerDevelopmentBps: 6000,
    seasonPerformanceBps: 7500,
    ruleViolations: 0,
  };

  it("combines transparent weighted objectives into bounded reward", () => {
    const result = calculateFranchiseReward(metrics);
    expect(result.eligibleForLearning).toBe(true);
    expect(result.rewardBps).toBeGreaterThan(0);
    expect(result.rewardBps).toBeLessThanOrEqual(10_000);
    expect(Object.values(DEFAULT_FRANCHISE_REWARD_WEIGHTS).reduce((sum, value) => sum + value, 0)).toBe(10_000);
  });

  it("rejects missing metric fields and missing/extra reward weights", () => {
    const { squadQualityBps: _omitted, ...missingMetric } = metrics;
    expect(() => calculateFranchiseReward(missingMetric as never)).toThrow(/Missing reward metric/);
    expect(() => calculateFranchiseReward(metrics, {
      roleCoverageBps: 2000,
      budgetEfficiencyBps: 1500,
      playerDevelopmentBps: 1000,
      seasonPerformanceBps: 3000,
    } as never)).toThrow(/exactly the five supported objectives/);
    expect(() => calculateFranchiseReward(metrics, {
      ...DEFAULT_FRANCHISE_REWARD_WEIGHTS,
      extraObjective: 1000,
    } as never)).toThrow(/exactly the five supported objectives/);
  });

  it("disqualifies a run with any rule violation", () => {
    expect(calculateFranchiseReward({ ...metrics, ruleViolations: 1 })).toEqual({
      rewardBps: 0,
      eligibleForLearning: false,
      disqualificationReason: "rule-violation",
    });
  });

  it("rejects invalid metrics and malformed reward weights", () => {
    expect(() => calculateFranchiseReward({ ...metrics, squadQualityBps: 10_001 })).toThrow();
    expect(() => calculateFranchiseReward(metrics, {
      squadQualityBps: 1,
      roleCoverageBps: 1,
      budgetEfficiencyBps: 1,
      playerDevelopmentBps: 1,
      seasonPerformanceBps: 1,
    })).toThrow(/sum to 10000/);
  });
});

describe("held-out policy evaluation", () => {
  it("compares candidate and frozen baseline on identical scenarios", () => {
    const result = evaluateAgainstBaseline(
      [{ scenarioId: "s1", rewardBps: 5000 }, { scenarioId: "s2", rewardBps: 6000 }, { scenarioId: "s3", rewardBps: 7000 }],
      [{ scenarioId: "s1", rewardBps: 6000 }, { scenarioId: "s2", rewardBps: 5500 }, { scenarioId: "s3", rewardBps: 7000 }],
    );
    expect(result).toMatchObject({
      scenarioCount: 3,
      candidateWins: 1,
      baselineWins: 1,
      ties: 1,
      meanDeltaBps: 166.66666666666697,
    });
  });

  it("rejects mismatched or duplicate scenario sets", () => {
    expect(() => evaluateAgainstBaseline(
      [{ scenarioId: "s1", rewardBps: 5000 }],
      [{ scenarioId: "s2", rewardBps: 5000 }],
    )).toThrow(/missing held-out scenario/);
    expect(() => evaluateAgainstBaseline(
      [{ scenarioId: "s1", rewardBps: 5000 }, { scenarioId: "s1", rewardBps: 6000 }],
      [{ scenarioId: "s1", rewardBps: 5000 }],
    )).toThrow(/duplicate scenarioId/);
    expect(() => evaluateAgainstBaseline(
      [{ scenarioId: "s1", rewardBps: 5000 }],
      [{ scenarioId: "s1", rewardBps: 10_001 }],
    )).toThrow(/rewardBps must be an integer from 0 to 10000/);
  });
});
