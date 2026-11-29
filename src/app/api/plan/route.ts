import { NextResponse } from "next/server";
import {
  getCommuteLabel,
  getCookingFuelLabel,
  getVulnerabilityLabel,
} from "@/lib/constants";
import { buildFallbackPlan } from "@/lib/fallbackPlan";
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

const MAX_GEMINI_ATTEMPTS = 3;
const INITIAL_RETRY_DELAY_MS = 1000;
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_OUTPUT_TOKENS = 2048;
const RETRYABLE_GEMINI_STATUSES = new Set([429, 503]);

type ThinkingConfig = { thinkingLevel: "minimal" | "low" } | { thinkingBudget: number };

function buildThinkingConfig(model: string): ThinkingConfig | undefined {
  if (/^gemini-(?:[3-9]|\d{2,})/i.test(model)) {
    return /pro/i.test(model) ? { thinkingLevel: "low" } : { thinkingLevel: "minimal" };
  }
  if (/^gemini-2\.5/i.test(model)) {
    return /pro/i.test(model) ? { thinkingBudget: 128 } : { thinkingBudget: 0 };
  }
  return undefined;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calls Gemini generateContent with a 12s per-attempt timeout and up to 3 attempts
 * (exponential backoff 1s, 2s) on 429, 503, timeouts, or network errors.
 * Returns null if all attempts fail with retryable errors.
 */
async function fetchGeminiWithRetry(
  endpoint: string,
  apiKey: string,
  payloadBody: string
): Promise<Response | null> {
  for (let attempt = 1; attempt <= MAX_GEMINI_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort(new Error(`Gemini API request timed out after ${REQUEST_TIMEOUT_MS}ms`));
    }, REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: payloadBody,
        signal: controller.signal,
      });

      if (!RETRYABLE_GEMINI_STATUSES.has(response.status)) {
        return response;
      }

      const errText = await response.text().catch(() => "");
      console.warn(
        `Gemini API transient error (attempt ${attempt}/${MAX_GEMINI_ATTEMPTS}, status ${response.status}):`,
        errText
      );
    } catch (error) {
      const reason = controller.signal.aborted ? "timeout" : "network error";
      console.warn(
        `Gemini API ${reason} (attempt ${attempt}/${MAX_GEMINI_ATTEMPTS}):`,
        error
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (attempt < MAX_GEMINI_ATTEMPTS) {
      await delay(INITIAL_RETRY_DELAY_MS * 2 ** (attempt - 1));
    }
  }

  return null;
}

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

  const cityLocation = [airQuality.city.name, airQuality.city.admin1, airQuality.city.country]
    .filter(Boolean)
    .join(", ");

  const prompt = `Create a practical, budget-conscious winter smog plan as JSON.

City: ${cityLocation} | US AQI: ${airQuality.usAqi} (${airQuality.severity.label}) | PM2.5: ${airQuality.pm25} µg/m³
Household: ${vulnerabilityText} | Commute: ${getCommuteLabel(household.commuteMode)} | Cooking: ${getCookingFuelLabel(household.cookingFuel)}

Requirements:
- Keep all text concise: "summary" and "urgencyNote" under 25 words each.
- Include about 3 actions per category ("dailyRoutine", "indoorHacks", "sustainableAlternatives"), tailored to the AQI and household.
- Each action: concise "title" (<=8 words), "description" (<25 words), "directImpact" (<25 words), integer "exposureReductionPct" (0-35), integer "emissionReductionPct" (0-35; 0 if protective only).
- Non-alarmist; no medical dosages.`;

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

    const thinkingConfig = buildThinkingConfig(model);
    const geminiRes = await fetchGeminiWithRetry(
      endpoint,
      apiKey,
      JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          responseMimeType: "application/json",
          responseSchema,
          ...(thinkingConfig ? { thinkingConfig } : {}),
        },
      })
    );

    if (!geminiRes) {
      return NextResponse.json({
        ...buildFallbackPlan(airQuality, household),
        geminiBusy: true,
      });
    }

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
