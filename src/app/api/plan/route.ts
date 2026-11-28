import { NextResponse } from "next/server";
import {
  getCommuteLabel,
  getCookingFuelLabel,
  getVulnerabilityLabel,
} from "@/lib/constants";
import type {
  AirQualityReading,
  HouseholdProfile,
  PersonalizedPlan,
  PlanAction,
  PlanCategory,
} from "@/lib/types";

interface PlanRequestBody {
  airQuality?: AirQualityReading;
  household?: HouseholdProfile;
}

const VALID_CATEGORIES = new Set<PlanCategory>([
  "dailyRoutine",
  "indoorHacks",
  "sustainableAlternatives",
]);

function clampPct(value: unknown, max: number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return 10;
  return Math.max(0, Math.min(max, Math.round(num)));
}

function sanitizePlan(raw: unknown, modelUsed: string): PersonalizedPlan {
  const data = raw as {
    summary?: string;
    urgencyNote?: string;
    actions?: Array<Partial<PlanAction>>;
  };

  if (!data || !Array.isArray(data.actions) || data.actions.length === 0) {
    throw new Error("Gemini returned an incomplete plan structure.");
  }

  const actions: PlanAction[] = data.actions
    .filter((item) => item && typeof item.title === "string" && typeof item.description === "string")
    .map((item, idx) => {
      const category: PlanCategory = VALID_CATEGORIES.has(item.category as PlanCategory)
        ? (item.category as PlanCategory)
        : "dailyRoutine";

      return {
        id:
          typeof item.id === "string" && item.id.trim().length > 0
            ? item.id.trim()
            : `${category}-${idx + 1}`,
        category,
        title: item.title!.trim(),
        description: item.description!.trim(),
        directImpact:
          typeof item.directImpact === "string" && item.directImpact.trim().length > 0
            ? item.directImpact.trim()
            : "Reduces everyday winter smog exposure for your household.",
        exposureReductionPct: clampPct(item.exposureReductionPct, 40),
        emissionReductionPct: clampPct(item.emissionReductionPct, 40),
      };
    });

  if (actions.length < 3) {
    throw new Error("Gemini returned too few actionable items.");
  }

  return {
    summary:
      typeof data.summary === "string" && data.summary.trim()
        ? data.summary.trim()
        : "Personalized winter smog action plan tailored to your city and household.",
    urgencyNote:
      typeof data.urgencyNote === "string" && data.urgencyNote.trim()
        ? data.urgencyNote.trim()
        : "Monitor local AQI throughout the day and prioritize clean indoor air.",
    actions,
    generatedBy: "gemini",
    modelUsed,
  };
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      {
        code: "MISSING_API_KEY",
        error:
          "GEMINI_API_KEY is not configured on the server. Add it to .env.local and restart the server.",
      },
      { status: 503 }
    );
  }

  let body: PlanRequestBody;
  try {
    body = (await request.json()) as PlanRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const { airQuality, household } = body;
  if (!airQuality?.city?.name || !household?.commuteMode || !household?.cookingFuel) {
    return NextResponse.json(
      { error: "City air quality reading and household profile are required." },
      { status: 400 }
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
  const vulnerabilityText =
    household.vulnerabilities.length > 0
      ? household.vulnerabilities.map(getVulnerabilityLabel).join(", ")
      : "No specific high-risk sensitivities reported";

  const prompt = `You are a practical, empathetic environmental health assistant helping a family protect themselves during severe winter smog.

Context:
- City: ${airQuality.city.name}${airQuality.city.admin1 ? `, ${airQuality.city.admin1}` : ""}${airQuality.city.country ? `, ${airQuality.city.country}` : ""}
- Live US AQI: ${airQuality.usAqi} (${airQuality.severity.label})
- Live PM2.5: ${airQuality.pm25} µg/m³
- Household vulnerabilities: ${vulnerabilityText}
- Primary commute mode: ${getCommuteLabel(household.commuteMode)}
- Cooking fuel: ${getCookingFuelLabel(household.cookingFuel)}

Generate a practical, non-alarmist, budget-conscious personalized action plan with EXACTLY 9 actions:
- 3 actions in category "dailyRoutine"
- 3 actions in category "indoorHacks"
- 3 actions in category "sustainableAlternatives"

Requirements:
- Tailor every action directly to the city's current AQI/PM2.5 level, the household vulnerabilities, commute mode, and cooking fuel.
- For each action, provide a concise "title" (max 10 words), a clear "description" (1-2 sentences, practical steps), and a "directImpact" (1 concise sentence explaining the direct mechanism/benefit on personal exposure or emissions).
- Provide realistic integer estimates:
  - "exposureReductionPct": 0 to 35 (how much adopting this single action reduces personal smog/PM2.5 inhalation exposure)
  - "emissionReductionPct": 0 to 35 (how much this action reduces household/local winter smog emissions; 0 if purely protective like wearing a mask or running a filter)
- Do not prescribe medical dosages or replace emergency medical advice.`;

  const responseSchema = {
    type: "OBJECT",
    properties: {
      summary: { type: "STRING" },
      urgencyNote: { type: "STRING" },
      actions: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            id: { type: "STRING" },
            category: {
              type: "STRING",
              enum: ["dailyRoutine", "indoorHacks", "sustainableAlternatives"],
            },
            title: { type: "STRING" },
            description: { type: "STRING" },
            directImpact: { type: "STRING" },
            exposureReductionPct: { type: "INTEGER" },
            emissionReductionPct: { type: "INTEGER" },
          },
          required: [
            "id",
            "category",
            "title",
            "description",
            "directImpact",
            "exposureReductionPct",
            "emissionReductionPct",
          ],
        },
      },
    },
    required: ["summary", "urgencyNote", "actions"],
  };

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
          responseSchema,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error("Gemini API error:", geminiRes.status, errText);
      return NextResponse.json(
        {
          error: `Gemini API request failed (${geminiRes.status}). Check your GEMINI_API_KEY and model access.`,
        },
        { status: 502 }
      );
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini API returned an empty response." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as unknown;
    const plan = sanitizePlan(parsed, model);
    return NextResponse.json(plan);
  } catch (error) {
    console.error("Failed to generate plan:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unexpected error while generating your personalized plan.",
      },
      { status: 500 }
    );
  }
}
