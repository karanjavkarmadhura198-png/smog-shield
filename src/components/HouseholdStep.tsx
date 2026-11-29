"use client";

import {
  COMMUTE_OPTIONS,
  COOKING_FUEL_OPTIONS,
  VULNERABILITY_OPTIONS,
} from "@/lib/constants";
import { usePlanLoadingText } from "@/lib/usePlanLoadingText";
import type {
  AirQualityReading,
  CommuteMode,
  CookingFuel,
  HouseholdProfile,
  VulnerabilityGroup,
} from "@/lib/types";

interface HouseholdStepProps {
  airQuality: AirQualityReading;
  profile: HouseholdProfile;
  isGenerating: boolean;
  error: string | null;
  missingApiKey: boolean;
  onChange: (profile: HouseholdProfile) => void;
  onBack: () => void;
  onGenerate: () => void;
  onUseFallbackPreview: () => void;
}

export function HouseholdStep({
  airQuality,
  profile,
  isGenerating,
  error,
  missingApiKey,
  onChange,
  onBack,
  onGenerate,
  onUseFallbackPreview,
}: HouseholdStepProps) {
  const generateButtonLabel = usePlanLoadingText(
    isGenerating,
    "Generate Personalized Plan →"
  );

  function toggleVulnerability(group: VulnerabilityGroup) {
    const exists = profile.vulnerabilities.includes(group);
    const next = exists
      ? profile.vulnerabilities.filter((v) => v !== group)
      : [...profile.vulnerabilities, group];
    onChange({ ...profile, vulnerabilities: next });
  }

  function setCommute(commuteMode: CommuteMode) {
    onChange({ ...profile, commuteMode });
  }

  function setCookingFuel(cookingFuel: CookingFuel) {
    onChange({ ...profile, cookingFuel });
  }

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-block rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
            Step 2 of 5 · Household Profile
          </span>
          <span className="text-xs font-medium text-slate-600">
            {airQuality.city.name} · AQI {airQuality.usAqi}
          </span>
        </div>

        <h2 className="mt-2 text-xl font-bold text-slate-900">
          Tell us about your household
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Gemini uses these details to tailor daily protection, indoor hacks, and cleaner swaps.
        </p>

        {/* Household Vulnerabilities */}
        <div className="mt-5">
          <h3 className="text-sm font-bold text-slate-900">
            Who lives in your home? <span className="font-normal text-slate-500">(select all that apply)</span>
          </h3>
          <div className="mt-2.5 grid gap-2.5">
            {VULNERABILITY_OPTIONS.map((option) => {
              const selected = profile.vulnerabilities.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => toggleVulnerability(option.value)}
                  aria-pressed={selected}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                    selected
                      ? "border-teal-600 bg-teal-50/70"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-bold ${
                      selected
                        ? "border-teal-700 bg-teal-700 text-white"
                        : "border-slate-300 bg-white text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{option.label}</p>
                    <p className="text-xs text-slate-600">{option.hint}</p>
                  </div>
                </button>
              );
            })}
          </div>
          {profile.vulnerabilities.length === 0 && (
            <p className="mt-2 text-xs text-slate-500">
              No sensitive groups selected — plan will focus on general adult protection.
            </p>
          )}
        </div>

        {/* Commute Mode */}
        <div className="mt-6">
          <h3 className="text-sm font-bold text-slate-900">Primary daily commute</h3>
          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {COMMUTE_OPTIONS.map((option) => {
              const selected = profile.commuteMode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCommute(option.value)}
                  aria-pressed={selected}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">{option.label}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{option.hint}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cooking Fuel */}
        <div className="mt-6">
          <h3 className="text-sm font-bold text-slate-900">Primary cooking fuel</h3>
          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {COOKING_FUEL_OPTIONS.map((option) => {
              const selected = profile.cookingFuel === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setCookingFuel(option.value)}
                  aria-pressed={selected}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">{option.label}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{option.hint}</p>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-900"
          >
            <p className="font-semibold">{error}</p>
            {missingApiKey && (
              <div className="mt-2 space-y-2 text-xs text-red-800">
                <p>
                  Create a <code className="rounded bg-red-100 px-1 py-0.5">.env.local</code> file
                  in the project root with{" "}
                  <code className="rounded bg-red-100 px-1 py-0.5">
                    GEMINI_API_KEY=your_key
                  </code>{" "}
                  and restart the server.
                </p>
                <button
                  type="button"
                  onClick={onUseFallbackPreview}
                  className="inline-flex items-center rounded-lg border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-900 hover:bg-red-100 transition-colors"
                >
                  Load Offline Preview Plan (Demo) →
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2.5">
          <button
            type="button"
            disabled={isGenerating}
            onClick={onBack}
            className="rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            ← Back
          </button>
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerate}
            className="flex-1 rounded-xl bg-teal-700 px-5 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60 transition-colors"
          >
            {generateButtonLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
