import type { ImpactSummary, PlanAction } from "./types";

const MAX_COMBINED_REDUCTION_PCT = 85;

/**
 * Combines individual percentage reductions using diminishing returns
 * so multiple complementary habits compound realistically without exceeding 100%.
 */
function combineReductions(percentages: number[]): number {
  const remainingFraction = percentages.reduce((acc, pct) => {
    const clamped = Math.max(0, Math.min(60, pct));
    return acc * (1 - clamped / 100);
  }, 1);

  const combined = Math.round((1 - remainingFraction) * 100);
  return Math.min(MAX_COMBINED_REDUCTION_PCT, Math.max(0, combined));
}

export function calculateImpactSummary(
  actions: PlanAction[],
  selectedIds: Set<string>,
  baselinePm25: number
): ImpactSummary {
  const adopted = actions.filter((action) => selectedIds.has(action.id));

  const exposureReductionPct = combineReductions(
    adopted.map((action) => action.exposureReductionPct)
  );
  const emissionReductionPct = combineReductions(
    adopted.map((action) => action.emissionReductionPct)
  );

  const projectedPm25 = Number(
    (baselinePm25 * (1 - exposureReductionPct / 100)).toFixed(1)
  );

  return {
    adoptedCount: adopted.length,
    totalCount: actions.length,
    exposureReductionPct,
    emissionReductionPct,
    baselinePm25,
    projectedPm25,
    beforeExposureIndex: 100,
    afterExposureIndex: Math.max(0, 100 - exposureReductionPct),
    beforeEmissionIndex: 100,
    afterEmissionIndex: Math.max(0, 100 - emissionReductionPct),
  };
}
