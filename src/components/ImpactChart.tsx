import type { ImpactSummary } from "@/lib/types";

interface ImpactChartProps {
  impact: ImpactSummary;
  compact?: boolean;
}

interface BarPairProps {
  label: string;
  subtitle: string;
  beforePct: number;
  afterPct: number;
  reductionPct: number;
  afterColorClass: string;
  badgeClass: string;
}

function BeforeAfterBarPair({
  label,
  subtitle,
  beforePct,
  afterPct,
  reductionPct,
  afterColorClass,
  badgeClass,
}: BarPairProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900">{label}</h4>
          <p className="text-xs text-slate-600">{subtitle}</p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${badgeClass}`}
        >
          -{reductionPct}%
        </span>
      </div>

      <div className="mt-3 space-y-2.5">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600">Before (Baseline)</span>
            <span className="font-semibold text-slate-800 tabular-nums">{beforePct}%</span>
          </div>
          <div className="h-5 w-full overflow-hidden rounded-lg bg-slate-200/80">
            <div
              className="h-full rounded-lg bg-slate-500 transition-all duration-500"
              style={{ width: `${beforePct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">After (With Smog Shield)</span>
            <span className="font-bold text-slate-900 tabular-nums">{afterPct}%</span>
          </div>
          <div className="h-5 w-full overflow-hidden rounded-lg bg-slate-200/80">
            <div
              className={`h-full rounded-lg transition-all duration-500 ${afterColorClass}`}
              style={{ width: `${Math.max(4, afterPct)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ImpactChart({ impact, compact = false }: ImpactChartProps) {
  return (
    <div className="space-y-3">
      <div className={`grid gap-3 ${compact ? "grid-cols-2" : "grid-cols-2"}`}>
        <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-3">
          <p className="text-xs font-medium text-teal-900">Exposure Reduction</p>
          <p className="mt-0.5 text-2xl sm:text-3xl font-extrabold text-teal-800 tabular-nums">
            -{impact.exposureReductionPct}%
          </p>
          <p className="mt-0.5 text-[11px] text-teal-900/80 tabular-nums">
            Est. PM2.5: {impact.baselinePm25} → {impact.projectedPm25} µg/m³
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3">
          <p className="text-xs font-medium text-emerald-900">Emission Reduction</p>
          <p className="mt-0.5 text-2xl sm:text-3xl font-extrabold text-emerald-800 tabular-nums">
            -{impact.emissionReductionPct}%
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-900/80 tabular-nums">
            {impact.adoptedCount} of {impact.totalCount} actions adopted
          </p>
        </div>
      </div>

      <div
        role="img"
        aria-label={`Before and after bar chart: personal exposure reduced by ${impact.exposureReductionPct}% to ${impact.afterExposureIndex}%, household emissions reduced by ${impact.emissionReductionPct}% to ${impact.afterEmissionIndex}%`}
        className="grid gap-3 sm:grid-cols-2"
      >
        <BeforeAfterBarPair
          label="Personal Exposure"
          subtitle={`Effective PM2.5: ${impact.projectedPm25} µg/m³`}
          beforePct={impact.beforeExposureIndex}
          afterPct={impact.afterExposureIndex}
          reductionPct={impact.exposureReductionPct}
          afterColorClass="bg-teal-600"
          badgeClass="border-teal-200 bg-teal-100 text-teal-900"
        />

        <BeforeAfterBarPair
          label="Household Emissions"
          subtitle="Commute, cooking & heating footprint"
          beforePct={impact.beforeEmissionIndex}
          afterPct={impact.afterEmissionIndex}
          reductionPct={impact.emissionReductionPct}
          afterColorClass="bg-emerald-600"
          badgeClass="border-emerald-200 bg-emerald-100 text-emerald-900"
        />
      </div>
    </div>
  );
}
