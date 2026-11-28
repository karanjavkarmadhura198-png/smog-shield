"use client";

import { CATEGORY_META } from "@/lib/constants";
import type {
  ImpactSummary,
  PersonalizedPlan,
  PlanCategory,
} from "@/lib/types";
import { ImpactChart } from "./ImpactChart";

const ORDERED_CATEGORIES: PlanCategory[] = [
  "dailyRoutine",
  "indoorHacks",
  "sustainableAlternatives",
];

interface AdoptAndImpactStepProps {
  plan: PersonalizedPlan;
  selectedIds: Set<string>;
  impact: ImpactSummary;
  onToggleAction: (id: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onBack: () => void;
  onContinue: () => void;
}

export function AdoptAndImpactStep({
  plan,
  selectedIds,
  impact,
  onToggleAction,
  onSelectAll,
  onClearAll,
  onBack,
  onContinue,
}: AdoptAndImpactStepProps) {
  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-block rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
            Step 4 of 5 · Commit &amp; Measure Impact
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onSelectAll}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Select all
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Clear
            </button>
          </div>
        </div>

        <h2 className="mt-2 text-xl font-bold text-slate-900">
          Tick the actions your family will adopt
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Watch your estimated personal exposure and household emissions drop below as you choose
          commitments.
        </p>

        <div className="mt-4">
          <ImpactChart impact={impact} />
        </div>
      </div>

      <div className="space-y-4">
        {ORDERED_CATEGORIES.map((category) => {
          const meta = CATEGORY_META[category];
          const items = plan.actions.filter((a) => a.category === category);
          if (items.length === 0) return null;

          return (
            <div
              key={category}
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm"
            >
              <h3 className="text-sm font-bold text-slate-900">{meta.title}</h3>
              <div className="mt-3 space-y-2.5">
                {items.map((action) => {
                  const checked = selectedIds.has(action.id);
                  return (
                    <label
                      key={action.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                        checked
                          ? "border-teal-600 bg-teal-50/70"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleAction(action.id)}
                        className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-sm font-semibold text-slate-900">
                            {action.title}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                            {action.exposureReductionPct > 0
                              ? `-${action.exposureReductionPct}% exp`
                              : ""}
                            {action.exposureReductionPct > 0 && action.emissionReductionPct > 0
                              ? " · "
                              : ""}
                            {action.emissionReductionPct > 0
                              ? `-${action.emissionReductionPct}% em`
                              : ""}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                          {action.directImpact}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col-reverse sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          ← Back to Plan
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="flex-1 rounded-xl bg-teal-700 px-5 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-teal-800 transition-colors"
        >
          View &amp; Share Report Card →
        </button>
      </div>
    </section>
  );
}
