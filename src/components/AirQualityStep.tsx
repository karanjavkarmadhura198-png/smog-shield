"use client";

import { useState, type FormEvent } from "react";
import {
  fetchAirQuality,
  formatCityDisplay,
  searchCities,
} from "@/lib/airQuality";
import type { AirQualityReading, CityLocation } from "@/lib/types";

const QUICK_CITIES = ["New Delhi", "Lahore", "Beijing", "Milan", "Salt Lake City"];

interface AirQualityStepProps {
  reading: AirQualityReading | null;
  onReadingLoaded: (reading: AirQualityReading) => void;
  onContinue: () => void;
}

export function AirQualityStep({
  reading,
  onReadingLoaded,
  onContinue,
}: AirQualityStepProps) {
  const [query, setQuery] = useState(reading?.city.name ?? "");
  const [candidates, setCandidates] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingAqi, setIsLoadingAqi] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function selectCity(city: CityLocation) {
    setError(null);
    setIsLoadingAqi(true);
    try {
      const result = await fetchAirQuality(city);
      onReadingLoaded(result);
      setCandidates([]);
      setQuery(city.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load air quality data.");
    } finally {
      setIsLoadingAqi(false);
    }
  }

  async function handleCitySearch(searchTerm: string) {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 2) {
      setError("Please enter at least 2 characters for your city name.");
      return;
    }

    setError(null);
    setIsSearching(true);
    setCandidates([]);

    try {
      const results = await searchCities(trimmed);
      if (results.length === 0) {
        setError(`No matching cities found for "${trimmed}". Try another spelling.`);
        return;
      }

      if (results.length === 1) {
        await selectCity(results[0]);
      } else {
        setCandidates(results);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to look up city.");
    } finally {
      setIsSearching(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void handleCitySearch(query);
  }

  const busy = isSearching || isLoadingAqi;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
        <span className="inline-block rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
          Step 1 of 5 · Live Air Check
        </span>
        <h2 className="mt-2 text-xl font-bold text-slate-900">
          Check your city&apos;s current winter smog
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          We fetch live US AQI and PM2.5 directly from the Open-Meteo Air Quality API (no API key
          needed).
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <label htmlFor="city-input" className="sr-only">
            City name
          </label>
          <input
            id="city-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter city (e.g., Delhi, Lahore, Milan)"
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            disabled={busy}
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60 transition-colors"
          >
            {isSearching ? "Finding city..." : isLoadingAqi ? "Fetching AQI..." : "Check Air"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-500 mr-1">Try:</span>
          {QUICK_CITIES.map((city) => (
            <button
              key={city}
              type="button"
              disabled={busy}
              onClick={() => {
                setQuery(city);
                void handleCitySearch(city);
              }}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-900 transition-colors"
            >
              {city}
            </button>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {candidates.length > 1 && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Select your exact city
            </p>
            <ul className="mt-2 divide-y divide-slate-200">
              {candidates.map((city) => (
                <li key={city.id}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void selectCity(city)}
                    className="w-full py-2.5 px-2 text-left text-sm font-medium text-slate-800 hover:bg-white rounded-lg flex items-center justify-between transition-colors"
                  >
                    <span>{formatCityDisplay(city)}</span>
                    <span className="text-xs text-teal-700 font-semibold">Select →</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {reading && (
        <div
          className={`rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm ring-4 ${reading.severity.ringClass}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Current Conditions
              </p>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                {formatCityDisplay(reading.city)}
              </h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs sm:text-sm font-bold ${reading.severity.badgeClass}`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: reading.severity.accentHex }}
                aria-hidden="true"
              />
              {reading.severity.label}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
              <p className="text-xs font-medium text-slate-500">US AQI</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900 tabular-nums">
                {reading.usAqi}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">0–500+ scale</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
              <p className="text-xs font-medium text-slate-500">Fine Particles (PM2.5)</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900 tabular-nums">
                {reading.pm25}
                <span className="ml-1 text-sm font-semibold text-slate-500">µg/m³</span>
              </p>
              {reading.pm10 != null && (
                <p className="mt-0.5 text-[11px] text-slate-500">PM10: {reading.pm10} µg/m³</p>
              )}
            </div>
          </div>

          <p className="mt-4 rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-sm text-slate-700 leading-relaxed">
            {reading.severity.guidance}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Source: Open-Meteo Air Quality API</span>
            <span>Updated: {reading.observedAt.replace("T", " ")}</span>
          </div>

          <button
            type="button"
            onClick={onContinue}
            className="mt-5 w-full rounded-xl bg-teal-700 px-5 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-teal-800 transition-colors"
          >
            Continue to Household Profile →
          </button>
        </div>
      )}
    </section>
  );
}
