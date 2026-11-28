import type {
  AirQualityReading,
  HouseholdProfile,
  PersonalizedPlan,
  PlanAction,
} from "./types";

/**
 * Generates a deterministic offline preview plan when GEMINI_API_KEY is not configured.
 * Clearly marked generatedBy: "fallback" so the user knows it is a local preview.
 */
export function buildFallbackPlan(
  airQuality: AirQualityReading,
  household: HouseholdProfile
): PersonalizedPlan {
  const hasAsthma = household.vulnerabilities.includes("asthma");
  const hasKidsOrElderly =
    household.vulnerabilities.includes("kids") ||
    household.vulnerabilities.includes("elderly");

  const actions: PlanAction[] = [
    {
      id: "routine-timing",
      category: "dailyRoutine",
      title: "Shift outdoor errands to midday warmth (12 PM - 3 PM)",
      description:
        "Winter temperature inversions trap smog near ground level in early morning and late evening. Schedule school runs, walks, and groceries during peak afternoon mixing.",
      directImpact:
        "Avoids peak ground-level PM2.5 spikes, cutting inhaled particulate load during essential outdoor trips.",
      exposureReductionPct: 18,
      emissionReductionPct: 0,
    },
    {
      id: "routine-mask",
      category: "dailyRoutine",
      title: hasAsthma
        ? "Wear well-fitted N95/FFP2 masks and keep rescue inhaler ready"
        : "Wear snug N95/FFP2 masks for all roadside or high-AQI trips",
      description:
        household.commuteMode === "two-wheeler" || household.commuteMode === "walk-cycle"
          ? "Cloth and surgical masks leak fine particles. Use a nose-pin N95/FFP2 mask whenever commuting on exposed roads."
          : "Keep fitted N95/FFP2 masks (and kid-sized respirators if applicable) by the front door whenever AQI exceeds 100.",
      directImpact:
        "Properly sealed N95/FFP2 media filters >94% of fine PM2.5 particles before they reach sensitive airways.",
      exposureReductionPct:
        household.commuteMode === "two-wheeler" || household.commuteMode === "walk-cycle"
          ? 28
          : 20,
      emissionReductionPct: 0,
    },
    {
      id: "routine-hygiene",
      category: "dailyRoutine",
      title: hasKidsOrElderly
        ? "Post-return face wash, saline rinse, and indoor low-effort play"
        : "Change outer layers and wash face/hands immediately upon return",
      description:
        "Swap outdoor jackets at the entryway and avoid vigorous outdoor exercise that increases breathing volume.",
      directImpact:
        "Lowers minute ventilation intake of smog and prevents settled soot from resuspending indoors.",
      exposureReductionPct: 12,
      emissionReductionPct: 0,
    },
    {
      id: "indoor-filtration",
      category: "indoorHacks",
      title: "Run a HEPA purifier (or DIY box-fan MERV-13 filter) in main bedroom",
      description:
        "Create one 'clean-air room' where children, elderly family members, or asthma sufferers sleep 8+ hours with doors and windows shut.",
      directImpact:
        "Continuously scrubs indoor PM2.5 down by 50-80% in the sleeping zone where overnight lung recovery happens.",
      exposureReductionPct: 30,
      emissionReductionPct: 0,
    },
    {
      id: "indoor-wet-mop",
      category: "indoorHacks",
      title: "Switch from dry sweeping to damp mopping and wet dusting",
      description:
        "Dry brooms kick settled fine dust back into breathing height. Wipe floors and sills with a damp cloth daily.",
      directImpact:
        "Prevents indoor particle resuspension without using aerosol sprays that worsen respiratory irritation.",
      exposureReductionPct: 10,
      emissionReductionPct: 2,
    },
    {
      id: "indoor-sealing",
      category: "indoorHacks",
      title: "Seal window gaps with weatherstripping and skip incense/candles",
      description:
        "Place draft stoppers under exterior doors and pause indoor combustion (candles, incense, mosquito coils) during winter smog episodes.",
      directImpact:
        "Slows outdoor smog infiltration and removes preventable indoor ultrafine particle spikes.",
      exposureReductionPct: 16,
      emissionReductionPct: 5,
    },
    {
      id: "sustain-commute",
      category: "sustainableAlternatives",
      title:
        household.commuteMode === "car" || household.commuteMode === "two-wheeler"
          ? "Combine errands into one trip and carpool or use metro/bus twice a week"
          : "Maintain low-emission transit and set car cabin AC to recirculate",
      description:
        household.commuteMode === "car" || household.commuteMode === "two-wheeler"
          ? "Cold winter engine starts emit disproportionate soot and NOx. Batch short trips or switch 2+ days/week to metro/bus."
          : "Keep using low-emission transit and avoid idling vehicles near schools or home entrances.",
      directImpact:
        "Cuts tailpipe NOx and primary PM2.5 near your neighborhood while reducing time spent in traffic corridors.",
      exposureReductionPct: 8,
      emissionReductionPct:
        household.commuteMode === "car" || household.commuteMode === "two-wheeler" ? 26 : 12,
    },
    {
      id: "sustain-cooking",
      category: "sustainableAlternatives",
      title:
        household.cookingFuel === "biomass"
          ? "Transition cooking to LPG/induction and never burn wood or trash indoors"
          : "Use pressure cookers, lids, and exhaust fans (or electric kettle/induction)",
      description:
        household.cookingFuel === "biomass"
          ? "Solid fuel smoke can push indoor PM2.5 far above outdoor smog levels. Prioritize clean-fuel cooking or ventilated outdoor prep."
          : "Covering pots and using an induction burner or electric kettle for boiling water shortens gas burn time and fumes.",
      directImpact:
        "Eliminates acute kitchen PM2.5/NO2 peaks and lowers household fossil or biomass combustion emissions.",
      exposureReductionPct: household.cookingFuel === "biomass" ? 28 : 14,
      emissionReductionPct: household.cookingFuel === "biomass" ? 32 : 15,
    },
    {
      id: "sustain-heating",
      category: "sustainableAlternatives",
      title: "Insulate rooms with heavy curtains and use efficient spot heating",
      description:
        "Draw thick curtains after sunset and wear thermal layers instead of overheating rooms or burning fuel for warmth.",
      directImpact:
        "Reduces winter energy demand and neighborhood heating emissions while keeping indoor air draft-free.",
      exposureReductionPct: 6,
      emissionReductionPct: 14,
    },
  ];

  return {
    summary: `Offline preview plan for ${airQuality.city.name} (US AQI ${airQuality.usAqi}, PM2.5 ${airQuality.pm25} µg/m³). Add GEMINI_API_KEY in .env.local for live Gemini AI personalization.`,
    urgencyNote:
      airQuality.usAqi >= 151 || hasAsthma
        ? "High priority: protect sensitive lungs indoors, keep rescue medications accessible, and avoid unmasked outdoor exertion."
        : "Focus on keeping indoor air clean during evening inversions and cutting avoidable local emissions.",
    actions,
    generatedBy: "fallback",
    modelUsed: "offline-preview",
  };
}
