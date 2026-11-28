import type {
  CommuteMode,
  CookingFuel,
  PlanCategory,
  VulnerabilityGroup,
} from "./types";

export const VULNERABILITY_OPTIONS: Array<{
  value: VulnerabilityGroup;
  label: string;
  hint: string;
}> = [
  {
    value: "kids",
    label: "Children",
    hint: "Developing lungs breathe faster per kg of body weight",
  },
  {
    value: "elderly",
    label: "Elderly adults",
    hint: "Higher cardiovascular and respiratory sensitivity",
  },
  {
    value: "asthma",
    label: "Asthma / breathing condition",
    hint: "PM2.5 can trigger airway inflammation quickly",
  },
];

export const COMMUTE_OPTIONS: Array<{
  value: CommuteMode;
  label: string;
  hint: string;
}> = [
  { value: "car", label: "Private car", hint: "High emissions; cabin recirculation helps" },
  {
    value: "two-wheeler",
    label: "Motorbike / scooter",
    hint: "High direct roadside PM2.5 exposure",
  },
  {
    value: "public-transit",
    label: "Bus / metro / rail",
    hint: "Lower per-person emissions; station exposure",
  },
  {
    value: "walk-cycle",
    label: "Walk / cycle",
    hint: "Zero emissions, higher breathing rate outdoors",
  },
  {
    value: "remote",
    label: "Work / study from home",
    hint: "Minimal commute exposure; indoor air is key",
  },
];

export const COOKING_FUEL_OPTIONS: Array<{
  value: CookingFuel;
  label: string;
  hint: string;
}> = [
  { value: "lpg", label: "LPG / piped gas", hint: "Ventilation needed to clear NO2 & ultrafines" },
  { value: "electric", label: "Electric / induction", hint: "Lowest indoor combustion pollution" },
  {
    value: "biomass",
    label: "Wood / coal / kerosene",
    hint: "Major source of indoor PM2.5 and smoke",
  },
  { value: "mixed", label: "Mixed fuels", hint: "Combined gas, electric, or solid fuel" },
];

export const CATEGORY_META: Record<
  PlanCategory,
  { title: string; subtitle: string; badgeClass: string }
> = {
  dailyRoutine: {
    title: "Daily Routine",
    subtitle: "Timing, masks, and protective habits outside and at school/work",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
  },
  indoorHacks: {
    title: "Indoor Air Hacks",
    subtitle: "Low-cost ways to keep indoor PM2.5 cleaner than outside",
    badgeClass: "bg-teal-100 text-teal-900 border-teal-200",
  },
  sustainableAlternatives: {
    title: "Sustainable Alternatives",
    subtitle: "Practical swaps that cut both smog exposure and local emissions",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
};

export function getCommuteLabel(mode: CommuteMode): string {
  return COMMUTE_OPTIONS.find((o) => o.value === mode)?.label ?? mode;
}

export function getCookingFuelLabel(fuel: CookingFuel): string {
  return COOKING_FUEL_OPTIONS.find((o) => o.value === fuel)?.label ?? fuel;
}

export function getVulnerabilityLabel(group: VulnerabilityGroup): string {
  return VULNERABILITY_OPTIONS.find((o) => o.value === group)?.label ?? group;
}
