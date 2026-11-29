"use client";

import { CATEGORY_META } from "@/lib/constants";
import { usePlanLoadingText } from "@/lib/usePlanLoadingText";
import type {
  AirQualityReading,
  PersonalizedPlan,
  PlanCategory,
} from "@/lib/types";

const ORDERED_CATEGORIES: PlanCategory[] = [
  "dailyRoutine",
  "indoorHacks",
  "sustainableAlternatives",
];

interface PersonalizedPlanStepProps {
  airQuality: AirQualityReading;
  plan: PersonalizedPlan;
  onBack: () => void;
  onContinue: () => void;
  onRegenerate: () => void;
  isRegenerating: boolean;
}

export function PersonalizedPlanStep({
  airQuality,
  plan,
  onBack,
  onContinue,
  onRegenerate,
  isRegenerating,
}: PersonalizedPlanStepProps) {
  const regenerateButtonLabel = usePlanLoadingText(isRegenerating, "Regenerate");

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-block rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
            Step 3 of 5 · Personalized Plan
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
              plan.generatedBy === "gemini"
                ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {plan.generatedBy === "gemini"
              ? `Gemini AI (${plan.modelUsed ?? "gemini"})`
              : "Offline Preview Mode"}
          </span>
        </div>

        {plan.geminiBusy && (
          <p
            role="status"
            className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
          >
            Gemini is busy right now, showing a ready-made plan.
          </p>
        )}

        <h2 className="mt-2 text-xl font-bold text-slate-900">
          Your Smog Shield plan for {airQuality.city.name}
        </h2>
        <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{plan.summary}</p>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:text-sm text-slate-800">
          <span className="font-bold">Priority focus: </span>
          {plan.urgencyNote}
        </div>
      </div>

      {ORDERED_CATEGORIES.map((category) => {
        const meta = CATEGORY_META[category];
        const items = plan.actions.filter((a) => a.category === category);
        if (items.length === 0) return null;

        return (
          <div
            key={category}
            className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span
                  className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                >
                  {meta.title}
                </span>
                <p className="mt-1 text-xs text-slate-600">{meta.subtitle}</p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {items.map((action) => (
                <article
                  key={action.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {action.title}
                    </h3>
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      {action.exposureReductionPct > 0 && (
                        <span className="rounded-md bg-teal-100 px-2 py-0.5 text-teal-900">
                          -{action.exposureReductionPct}% exposure
                        </span>
                      )}
                      {action.emissionReductionPct > 0 && (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-900">
                          -{action.emissionReductionPct}% emissions
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    {action.description}
                  </p>
                  <p className="mt-2 rounded-lg bg-white border border-slate-200/80 px-3 py-2 text-xs text-slate-700">
                    <span className="font-bold text-teal-800">Direct impact: </span>
                    {action.directImpact}
                  </p>
                </article>
              ))}
            </div>
          </div>
        );
      })}

      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          ← Edit Household
        </button>
        <button
          type="button"
          disabled={isRegenerating}
          onClick={onRegenerate}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
        >
          {regenerateButtonLabel}
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="flex-1 rounded-xl bg-teal-700 px-5 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-teal-800 transition-colors"
        >
          Tick Actions &amp; See Impact →
        </button>
      </div>
    </section>
  );
}
