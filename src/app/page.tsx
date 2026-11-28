"use client";

import { useMemo, useState } from "react";
import { AdoptAndImpactStep } from "@/components/AdoptAndImpactStep";
import { AirQualityStep } from "@/components/AirQualityStep";
import { HealthDisclaimer } from "@/components/HealthDisclaimer";
import { HouseholdStep } from "@/components/HouseholdStep";
import { PersonalizedPlanStep } from "@/components/PersonalizedPlanStep";
import { ReportCardStep } from "@/components/ReportCardStep";
import { StepIndicator } from "@/components/StepIndicator";
import { calculateImpactSummary } from "@/lib/calculations";
import { buildFallbackPlan } from "@/lib/fallbackPlan";
import type {
  AirQualityReading,
  HouseholdProfile,
  PersonalizedPlan,
} from "@/lib/types";

const DEFAULT_HOUSEHOLD: HouseholdProfile = {
  vulnerabilities: ["kids"],
  commuteMode: "public-transit",
  cookingFuel: "lpg",
};

export default function HomePage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [maxReachedStep, setMaxReachedStep] = useState(1);

  const [airQuality, setAirQuality] = useState<AirQualityReading | null>(null);
  const [household, setHousehold] = useState<HouseholdProfile>(DEFAULT_HOUSEHOLD);
  const [plan, setPlan] = useState<PersonalizedPlan | null>(null);
  const [selectedActionIds, setSelectedActionIds] = useState<Set<string>>(new Set());

  const [isGenerating, setIsGenerating] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [missingApiKey, setMissingApiKey] = useState(false);

  const impact = useMemo(() => {
    if (!plan || !airQuality) {
      return calculateImpactSummary([], new Set(), 0);
    }
    return calculateImpactSummary(plan.actions, selectedActionIds, airQuality.pm25);
  }, [plan, selectedActionIds, airQuality]);

  function goToStep(step: number) {
    setCurrentStep(step);
    setMaxReachedStep((prev) => Math.max(prev, step));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function applyPlan(nextPlan: PersonalizedPlan) {
    setPlan(nextPlan);
    const starterIds = new Set(nextPlan.actions.slice(0, 3).map((a) => a.id));
    setSelectedActionIds(starterIds);
    setPlanError(null);
    setMissingApiKey(false);
    setMaxReachedStep((prev) => Math.max(prev, 4));
    goToStep(3);
  }

  async function generatePersonalizedPlan() {
    if (!airQuality) return;
    setIsGenerating(true);
    setPlanError(null);
    setMissingApiKey(false);

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ airQuality, household }),
      });

      const data = (await res.json()) as PersonalizedPlan & {
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        if (data.code === "MISSING_API_KEY") {
          setMissingApiKey(true);
        }
        throw new Error(data.error ?? "Failed to generate personalized plan.");
      }

      applyPlan(data);
    } catch (err) {
      setPlanError(
        err instanceof Error ? err.message : "Could not connect to the plan generator."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleUseFallbackPreview() {
    if (!airQuality) return;
    applyPlan(buildFallbackPlan(airQuality, household));
  }

  function toggleAction(id: string) {
    setSelectedActionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function selectAllActions() {
    if (!plan) return;
    setSelectedActionIds(new Set(plan.actions.map((a) => a.id)));
  }

  function clearAllActions() {
    setSelectedActionIds(new Set());
  }

  function handleStartOver() {
    setCurrentStep(1);
    setMaxReachedStep(1);
    setPlan(null);
    setSelectedActionIds(new Set());
    setPlanError(null);
    setMissingApiKey(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-lg text-white shadow-sm"
            >
              🛡️
            </span>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                Smog Shield
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Winter smog protection for families
              </p>
            </div>
          </div>

          {airQuality && (
            <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: airQuality.severity.accentHex }}
                aria-hidden="true"
              />
              <span>{airQuality.city.name}</span>
              <span className="text-slate-400">·</span>
              <span className="tabular-nums">AQI {airQuality.usAqi}</span>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 py-5 sm:py-7 space-y-5">
        <StepIndicator
          currentStep={currentStep}
          maxReachedStep={maxReachedStep}
          onSelectStep={goToStep}
        />

        {currentStep === 1 && (
          <AirQualityStep
            reading={airQuality}
            onReadingLoaded={(reading) => {
              setAirQuality(reading);
              setPlan(null);
              setMaxReachedStep((prev) => Math.max(prev, 2));
            }}
            onContinue={() => goToStep(2)}
          />
        )}

        {currentStep === 2 && airQuality && (
          <HouseholdStep
            airQuality={airQuality}
            profile={household}
            isGenerating={isGenerating}
            error={planError}
            missingApiKey={missingApiKey}
            onChange={(nextProfile) => setHousehold(nextProfile)}
            onBack={() => goToStep(1)}
            onGenerate={() => void generatePersonalizedPlan()}
            onUseFallbackPreview={handleUseFallbackPreview}
          />
        )}

        {currentStep === 3 && airQuality && plan && (
          <PersonalizedPlanStep
            airQuality={airQuality}
            plan={plan}
            onBack={() => goToStep(2)}
            onContinue={() => goToStep(4)}
            onRegenerate={() => void generatePersonalizedPlan()}
            isRegenerating={isGenerating}
          />
        )}

        {currentStep === 4 && airQuality && plan && (
          <AdoptAndImpactStep
            plan={plan}
            selectedIds={selectedActionIds}
            impact={impact}
            onToggleAction={toggleAction}
            onSelectAll={selectAllActions}
            onClearAll={clearAllActions}
            onBack={() => goToStep(3)}
            onContinue={() => goToStep(5)}
          />
        )}

        {currentStep === 5 && airQuality && plan && (
          <ReportCardStep
            airQuality={airQuality}
            household={household}
            plan={plan}
            selectedIds={selectedActionIds}
            impact={impact}
            onBack={() => goToStep(4)}
            onStartOver={handleStartOver}
          />
        )}

        {currentStep !== 5 && (
          <div className="no-print pt-1">
            <HealthDisclaimer />
          </div>
        )}
      </main>
    </div>
  );
}
