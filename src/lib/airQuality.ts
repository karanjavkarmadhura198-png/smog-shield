import type { AirQualityReading, AqiSeverity, CityLocation } from "./types";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";

export function getAqiSeverity(usAqi: number): AqiSeverity {
  if (usAqi <= 50) {
    return {
      key: "good",
      label: "Good",
      shortLabel: "Good",
      guidance: "Air quality is satisfactory. Keep indoor ventilation fresh when outdoor air is clear.",
      badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-300",
      ringClass: "ring-emerald-500/20",
      accentHex: "#10b981",
    };
  }
  if (usAqi <= 100) {
    return {
      key: "moderate",
      label: "Moderate",
      shortLabel: "Moderate",
      guidance: "Acceptable air, though sensitive children or people with asthma should watch symptoms.",
      badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
      ringClass: "ring-amber-500/20",
      accentHex: "#f59e0b",
    };
  }
  if (usAqi <= 150) {
    return {
      key: "sensitive",
      label: "Unhealthy for Sensitive Groups",
      shortLabel: "Sensitive Groups",
      guidance: "Kids, elderly adults, and anyone with asthma should limit prolonged outdoor exertion.",
      badgeClass: "bg-orange-100 text-orange-900 border-orange-300",
      ringClass: "ring-orange-500/20",
      accentHex: "#f97316",
    };
  }
  if (usAqi <= 200) {
    return {
      key: "unhealthy",
      label: "Unhealthy",
      shortLabel: "Unhealthy",
      guidance: "Everyone may feel effects. Shift exercise indoors, mask up outdoors, and seal drafts.",
      badgeClass: "bg-red-100 text-red-900 border-red-300",
      ringClass: "ring-red-500/20",
      accentHex: "#ef4444",
    };
  }
  if (usAqi <= 300) {
    return {
      key: "very-unhealthy",
      label: "Very Unhealthy",
      shortLabel: "Very Unhealthy",
      guidance: "Health alert: keep windows closed, run HEPA/clean air filtration, and avoid outdoor trips.",
      badgeClass: "bg-purple-100 text-purple-900 border-purple-300",
      ringClass: "ring-purple-500/20",
      accentHex: "#9333ea",
    };
  }
  return {
    key: "hazardous",
    label: "Hazardous",
    shortLabel: "Hazardous",
    guidance: "Emergency smog conditions. Stay indoors with filtered air and wear N95/FFP2 if going out.",
    badgeClass: "bg-rose-950 text-rose-50 border-rose-800",
    ringClass: "ring-rose-700/30",
    accentHex: "#9f1239",
  };
}

interface GeocodingResponse {
  results?: Array<{
    id: number;
    name: string;
    country?: string;
    admin1?: string;
    latitude: number;
    longitude: number;
    timezone?: string;
  }>;
}

export async function searchCities(query: string): Promise<CityLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `${GEOCODING_URL}?name=${encodeURIComponent(trimmed)}&count=6&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`City lookup failed (${res.status}). Please try again.`);
  }

  const data = (await res.json()) as GeocodingResponse;
  if (!data.results?.length) return [];

  return data.results.map((item) => ({
    id: item.id,
    name: item.name,
    country: item.country ?? "",
    admin1: item.admin1,
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone,
  }));
}

interface OpenMeteoAirResponse {
  current?: {
    time?: string;
    us_aqi?: number | null;
    pm2_5?: number | null;
    pm10?: number | null;
  };
}

export async function fetchAirQuality(city: CityLocation): Promise<AirQualityReading> {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    current: "us_aqi,pm2_5,pm10",
    timezone: "auto",
  });

  const res = await fetch(`${AIR_QUALITY_URL}?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Air quality request failed (${res.status}). Please try again.`);
  }

  const data = (await res.json()) as OpenMeteoAirResponse;
  const current = data.current;

  if (!current || current.us_aqi == null || current.pm2_5 == null) {
    throw new Error("Live AQI and PM2.5 readings are currently unavailable for this location.");
  }

  const usAqi = Math.round(current.us_aqi);
  const pm25 = Number(current.pm2_5.toFixed(1));
  const pm10 = current.pm10 != null ? Number(current.pm10.toFixed(1)) : null;

  return {
    city,
    usAqi,
    pm25,
    pm10,
    observedAt: current.time ?? new Date().toISOString(),
    severity: getAqiSeverity(usAqi),
  };
}

export function formatCityDisplay(city: CityLocation): string {
  return [city.name, city.admin1, city.country].filter(Boolean).join(", ");
}
