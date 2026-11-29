export interface CityLocation {
  id: number;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export type AqiLevelKey =
  | "good"
  | "moderate"
  | "sensitive"
  | "unhealthy"
  | "very-unhealthy"
  | "hazardous";

export interface AqiSeverity {
  key: AqiLevelKey;
  label: string;
  shortLabel: string;
  guidance: string;
  badgeClass: string;
  ringClass: string;
  accentHex: string;
}

export interface AirQualityReading {
  city: CityLocation;
  usAqi: number;
  pm25: number;
  pm10: number | null;
  observedAt: string;
  severity: AqiSeverity;
}

export type VulnerabilityGroup = "kids" | "elderly" | "asthma";

export type CommuteMode =
  | "car"
  | "two-wheeler"
  | "public-transit"
  | "walk-cycle"
  | "remote";

export type CookingFuel = "lpg" | "electric" | "biomass" | "mixed";

export interface HouseholdProfile {
  vulnerabilities: VulnerabilityGroup[];
  commuteMode: CommuteMode;
  cookingFuel: CookingFuel;
}

export type PlanCategory = "dailyRoutine" | "indoorHacks" | "sustainableAlternatives";

export interface PlanAction {
  id: string;
  category: PlanCategory;
  title: string;
  description: string;
  directImpact: string;
  exposureReductionPct: number;
  emissionReductionPct: number;
}

export interface PersonalizedPlan {
  summary: string;
  urgencyNote: string;
  actions: PlanAction[];
  generatedBy: "gemini" | "fallback";
  modelUsed?: string;
  geminiBusy?: boolean;
}

export interface ImpactSummary {
  adoptedCount: number;
  totalCount: number;
  exposureReductionPct: number;
  emissionReductionPct: number;
  baselinePm25: number;
  projectedPm25: number;
  beforeExposureIndex: number;
  afterExposureIndex: number;
  beforeEmissionIndex: number;
  afterEmissionIndex: number;
}
