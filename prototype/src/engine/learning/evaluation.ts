export interface EvaluationSample {
  readonly scenarioId: string;
  readonly rewardBps: number;
}

export interface PairedPolicyEvaluation {
  readonly scenarioCount: number;
  readonly baselineMeanRewardBps: number;
  readonly candidateMeanRewardBps: number;
  readonly meanDeltaBps: number;
  readonly candidateWins: number;
  readonly baselineWins: number;
  readonly ties: number;
}

function validateSamples(samples: readonly EvaluationSample[], label: string): Map<string, number> {
  if (samples.length === 0) throw new Error(label + " samples must not be empty");
  const byScenario = new Map<string, number>();
  for (const sample of samples) {
    if (!sample.scenarioId.trim()) throw new Error(label + " scenarioId must be non-empty");
    if (!Number.isSafeInteger(sample.rewardBps) || sample.rewardBps < 0 || sample.rewardBps > 10_000) {
      throw new Error(label + " rewardBps must be an integer from 0 to 10000");
    }
    if (byScenario.has(sample.scenarioId)) throw new Error(label + " contains duplicate scenarioId: " + sample.scenarioId);
    byScenario.set(sample.scenarioId, sample.rewardBps);
  }
  return byScenario;
}

/**
 * Paired comparison: candidate and frozen baseline must face exactly the same
 * held-out scenarios. This prevents reporting an apparent gain from easier seeds.
 */
export function evaluateAgainstBaseline(
  baseline: readonly EvaluationSample[],
  candidate: readonly EvaluationSample[],
): PairedPolicyEvaluation {
  const baselineByScenario = validateSamples(baseline, "baseline");
  const candidateByScenario = validateSamples(candidate, "candidate");

  if (baselineByScenario.size !== candidateByScenario.size) {
    throw new Error("Baseline and candidate must contain the same held-out scenarios");
  }

  let baselineTotal = 0;
  let candidateTotal = 0;
  let candidateWins = 0;
  let baselineWins = 0;
  let ties = 0;

  for (const [scenarioId, baselineReward] of baselineByScenario) {
    const candidateReward = candidateByScenario.get(scenarioId);
    if (candidateReward === undefined) {
      throw new Error("Candidate is missing held-out scenario: " + scenarioId);
    }
    baselineTotal += baselineReward;
    candidateTotal += candidateReward;
    if (candidateReward > baselineReward) candidateWins += 1;
    else if (candidateReward < baselineReward) baselineWins += 1;
    else ties += 1;
  }

  const scenarioCount = baselineByScenario.size;
  const baselineMeanRewardBps = baselineTotal / scenarioCount;
  const candidateMeanRewardBps = candidateTotal / scenarioCount;

  return {
    scenarioCount,
    baselineMeanRewardBps,
    candidateMeanRewardBps,
    meanDeltaBps: candidateMeanRewardBps - baselineMeanRewardBps,
    candidateWins,
    baselineWins,
    ties,
  };
}
