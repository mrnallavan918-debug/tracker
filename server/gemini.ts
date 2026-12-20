import { GoogleGenAI } from "@google/genai";

export interface VisualCue {
  feature: string;
  observation: string;
  impact: "positive" | "caution" | "negative";
}

export interface FreshnessAnalysisResult {
  is_produce: boolean;
  item_name: string;
  category: "Fruit" | "Vegetable" | "Not Produce";
  freshness: "Fresh" | "Moderately Fresh" | "Spoiled" | "Unknown";
  confidence: number;
  summary: string;
  visual_cues: VisualCue[];
  storage_guidance: string;
  shelf_life_estimate: string;
  color_score: number;
  texture_score: number;
  defect_score: number;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    is_produce: {
      type: "boolean",
      description: "True if the image clearly contains one or more fruits or vegetables.",
    },
    item_name: {
      type: "string",
      description: "Specific fruit or vegetable name detected (e.g., Honeycrisp Apple, Yellow Banana, Strawberry, Heirloom Tomato). If not produce, briefly name what is visible.",
    },
    category: {
      type: "string",
      enum: ["Fruit", "Vegetable", "Not Produce"],
    },
    freshness: {
      type: "string",
      enum: ["Fresh", "Moderately Fresh", "Spoiled", "Unknown"],
      description: "Classify strictly as Fresh (vibrant, firm, unblemished), Moderately Fresh (overripe, minor spots, softening, consume soon), Spoiled (mold, heavy bruising, rot, shriveled/decaying), or Unknown if not produce.",
    },
    confidence: {
      type: "number",
      description: "Model confidence percentage between 0 and 100.",
    },
    summary: {
      type: "string",
      description: "2-sentence concise, factual visual inspection summary explaining the classification.",
    },
    visual_cues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          feature: { type: "string", description: "Surface feature inspected (e.g., Skin Color, Firmness, Blemishes, Mold Presence, Stem Condition)." },
          observation: { type: "string", description: "Concise observation from the image." },
          impact: { type: "string", enum: ["positive", "caution", "negative"] },
        },
        required: ["feature", "observation", "impact"],
      },
      description: "3 to 5 concrete visual cues observed directly in the image.",
    },
    storage_guidance: {
      type: "string",
      description: "Practical, food-safe advice on storage or consumption (e.g., refrigerate at 4C, use within 1-2 days, discard safely if moldy).",
    },
    shelf_life_estimate: {
      type: "string",
      description: "Short estimated remaining shelf life (e.g., '5–7 days refrigerated', '1–2 days room temp', 'Not safe to consume').",
    },
    color_score: {
      type: "number",
      description: "Color vibrancy & ripeness alignment score from 0 to 100.",
    },
    texture_score: {
      type: "number",
      description: "Observed surface smoothness/turgor score from 0 to 100.",
    },
    defect_score: {
      type: "number",
      description: "Surface cleanliness score from 0 to 100 (100 = zero defects/mold, 0 = severe rot/mold).",
    },
  },
  required: [
    "is_produce",
    "item_name",
    "category",
    "freshness",
    "confidence",
    "summary",
    "visual_cues",
    "storage_guidance",
    "shelf_life_estimate",
    "color_score",
    "texture_score",
    "defect_score",
  ],
};

export async function analyzeProduceImage(
  base64Data: string,
  mimeType: string
): Promise<FreshnessAnalysisResult> {
  const ai = getGeminiClient();

  const interaction = await ai.interactions.create({
    model: "gemini-helium",
    store: false,
    system_instruction:
      "You are Fresh Tracker AI, a computer-vision food quality inspection engine for fruits and vegetables. " +
      "Examine the uploaded photograph carefully and classify the visible produce strictly into one of three freshness classes: " +
      "'Fresh' (vibrant natural color, taut skin, clean stem, free of mold/rot), " +
      "'Moderately Fresh' (ripe to overripe, scattered brown sugar speckles, minor dulling or slight bruising, safe to eat soon), or " +
      "'Spoiled' (visible mold, dark mushy decay, heavy rot, severe shriveling, or unsafe spots). " +
      "If the image does not show a fruit or vegetable, set is_produce to false, category to 'Not Produce', and freshness to 'Unknown'. " +
      "Base all scores and observations strictly on visual evidence present in the image.",
    input: [
      {
        type: "image",
        mime_type: mimeType,
        data: base64Data,
      },
      {
        type: "text",
        text: "Inspect this image carefully and return the structured freshness classification JSON.",
      },
    ],
    generation_config: {
      thinking_level: "low",
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: RESPONSE_SCHEMA,
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error("The AI model returned an empty response. Please try another clear photo.");
  }

  const parsed = JSON.parse(rawText) as FreshnessAnalysisResult;
  return {
    ...parsed,
    confidence: Math.max(0, Math.min(100, Number(parsed.confidence ?? 0))),
    color_score: Math.max(0, Math.min(100, Number(parsed.color_score ?? 0))),
    texture_score: Math.max(0, Math.min(100, Number(parsed.texture_score ?? 0))),
    defect_score: Math.max(0, Math.min(100, Number(parsed.defect_score ?? 0))),
  };
}
