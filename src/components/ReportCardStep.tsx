"use client";

import { useState } from "react";
import { formatCityDisplay } from "@/lib/airQuality";
import {
  CATEGORY_META,
  getCommuteLabel,
  getCookingFuelLabel,
  getVulnerabilityLabel,
} from "@/lib/constants";
import type {
  AirQualityReading,
  HouseholdProfile,
  ImpactSummary,
  PersonalizedPlan,
  PlanCategory,
} from "@/lib/types";
import { HealthDisclaimer } from "./HealthDisclaimer";
import { ImpactChart } from "./ImpactChart";

const ORDERED_CATEGORIES: PlanCategory[] = [
  "dailyRoutine",
  "indoorHacks",
  "sustainableAlternatives",
];

interface ReportCardStepProps {
  airQuality: AirQualityReading;
  household: HouseholdProfile;
  plan: PersonalizedPlan;
  selectedIds: Set<string>;
  impact: ImpactSummary;
  onBack: () => void;
  onStartOver: () => void;
}

export function ReportCardStep({
  airQuality,
  household,
  plan,
  selectedIds,
  impact,
  onBack,
  onStartOver,
}: ReportCardStepProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const adoptedActions = plan.actions.filter((a) => selectedIds.has(a.id));

  function buildShareText(): string {
    const cityLabel = formatCityDisplay(airQuality.city);
    const lines = [
      `SMOG SHIELD REPORT CARD — ${cityLabel}`,
      `Live Air Quality: US AQI ${airQuality.usAqi} (${airQuality.severity.label}) | PM2.5: ${airQuality.pm25} µg/m³`,
      `Household: ${
        household.vulnerabilities.length > 0
          ? household.vulnerabilities.map(getVulnerabilityLabel).join(", ")
          : "General household"
      } | Commute: ${getCommuteLabel(household.commuteMode)} | Cooking: ${getCookingFuelLabel(
        household.cookingFuel
      )}`,
      ``,
      `Estimated Impact (${impact.adoptedCount}/${impact.totalCount} actions adopted):`,
      `- Personal Exposure Reduction: -${impact.exposureReductionPct}% (Est. PM2.5 ${impact.baselinePm25} -> ${impact.projectedPm25} µg/m³)`,
      `- Household Emission Reduction: -${impact.emissionReductionPct}%`,
      ``,
      `Adopted Actions:`,
      ...(adoptedActions.length > 0
        ? adoptedActions.map((a) => `• [${CATEGORY_META[a.category].title}] ${a.title}`)
        : ["• No actions ticked yet"]),
      ``,
      `Disclaimer: Informational guidance only, not medical advice.`,
    ];

    return lines.join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setStatusMessage("Report card summary copied to clipboard.");
    } catch {
      setStatusMessage("Could not access clipboard. You can print or save as PDF instead.");
    }
  }

  async function handleNativeShare() {
    const text = buildShareText();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `Smog Shield Plan — ${airQuality.city.name}`,
          text,
        });
        setStatusMessage("Plan shared.");
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }
    await handleCopy();
  }

  return (
    <section className="space-y-5">
      <div className="print-card rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Smog Shield · Family Report Card
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
              {formatCityDisplay(airQuality.city)}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Observed {airQuality.observedAt.replace("T", " ")} · Open-Meteo Air Quality
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${airQuality.severity.badgeClass}`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: airQuality.severity.accentHex }}
                aria-hidden="true"
              />
              {airQuality.severity.label}
            </span>
            <p className="mt-1.5 text-sm font-bold text-slate-900 tabular-nums">
              US AQI {airQuality.usAqi} · PM2.5 {airQuality.pm25} µg/m³
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {household.vulnerabilities.map((v) => (
            <span
              key={v}
              className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 font-medium text-slate-800"
            >
              {getVulnerabilityLabel(v)}
            </span>
          ))}
          <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 font-medium text-slate-800">
            Commute: {getCommuteLabel(household.commuteMode)}
          </span>
          <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 font-medium text-slate-800">
            Cooking: {getCookingFuelLabel(household.cookingFuel)}
          </span>
        </div>

        <div className="mt-5">
          <ImpactChart impact={impact} compact />
        </div>

        <div className="mt-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            Committed Family Actions ({adoptedActions.length})
          </h3>

          {adoptedActions.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              No actions selected yet. Go back to Step 4 to tick the habits your family wants to
              adopt.
            </p>
          ) : (
            <div className="grid gap-3">
              {ORDERED_CATEGORIES.map((category) => {
                const items = adoptedActions.filter((a) => a.category === category);
                if (items.length === 0) return null;
                return (
                  <div
                    key={category}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                  >
                    <p className="text-xs font-bold uppercase tracking-wide text-teal-800">
                      {CATEGORY_META[category].title}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {items.map((item) => (
                        <li key={item.id} className="text-sm text-slate-800 flex items-start gap-2">
                          <span className="text-teal-700 font-bold" aria-hidden="true">
                            ✓
                          </span>
                          <span>{item.title}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-5">
          <HealthDisclaimer compact />
        </div>
      </div>

      <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 transition-colors"
          >
            Share My Plan
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            Copy Summary
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
          >
            Print / Save PDF
          </button>
        </div>

        {statusMessage && (
          <p role="status" className="text-center text-xs font-medium text-teal-800">
            {statusMessage}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            ← Adjust Ticked Actions
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="text-sm font-semibold text-teal-700 hover:text-teal-900"
          >
            Check Another City
          </button>
        </div>
      </div>
    </section>
  );
}
