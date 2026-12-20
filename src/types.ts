export type PageRoute =
  | "home"
  | "scanner"
  | "dashboard"
  | "history"
  | "about"
  | "contact"
  | "profile";

export type FreshnessLabel = "Fresh" | "Moderately Fresh" | "Spoiled";

export interface UserProfile {
  user_id: number;
  name: string;
  email: string;
  role: string;
  organization: string;
  created_at: string;
}

export interface VisualCue {
  feature: string;
  observation: string;
  impact: "positive" | "caution" | "negative";
}

export interface FreshnessAnalysis {
  is_produce: boolean;
  item_name: string;
  category: "Fruit" | "Vegetable" | "Not Produce";
  freshness: FreshnessLabel | "Unknown";
  confidence: number;
  summary: string;
  visual_cues: VisualCue[];
  storage_guidance: string;
  shelf_life_estimate: string;
  color_score: number;
  texture_score: number;
  defect_score: number;
}

export interface PreprocessingResult {
  resizedDataUrl: string;
  edgeMapDataUrl: string;
  originalWidth: number;
  originalHeight: number;
  targetSize: string;
  meanR: number;
  meanG: number;
  meanB: number;
  meanBrightness: number;
  meanSaturation: number;
  edgeDensity: number;
  darkSpotRatio: number;
}

export interface PredictionRecord {
  prediction_id: number;
  user_id: number;
  item_id: number;
  item_name: string;
  category: string;
  image_path: string;
  result: FreshnessLabel;
  confidence: number;
  summary: string;
  storage_guidance: string;
  shelf_life_estimate: string;
  visual_cues_json: string;
  color_score: number;
  texture_score: number;
  defect_score: number;
  preprocessing_json: string;
  date_time: string;
}

export interface DashboardStats {
  total: number;
  fresh: number;
  moderatelyFresh: number;
  spoiled: number;
  avgConfidence: number;
  byCategory: Array<{ category: string; count: number }>;
  daily: Array<{
    day: string;
    fresh: number;
    moderate: number;
    spoiled: number;
  }>;
  recent: PredictionRecord[];
}

export interface BlueprintFileMeta {
  key: string;
  filename: string;
  title: string;
  language: string;
  description: string;
}

export interface BlueprintFileDetail extends BlueprintFileMeta {
  content: string;
}

export interface SampleProduceItem {
  key: "sample_apple" | "sample_banana" | "sample_strawberry";
  name: string;
  expectedNote: string;
  category: string;
  imagePath: string;
}

export const SAMPLE_PRODUCE: SampleProduceItem[] = [
  {
    key: "sample_apple",
    name: "Crisp Honeycrisp Apples",
    expectedNote: "Reference · Vibrant & Firm",
    category: "Fruit",
    imagePath: "/src/assets/images/sample_fresh_apple_1797776873686.jpg",
  },
  {
    key: "sample_banana",
    name: "Speckled Ripe Bananas",
    expectedNote: "Reference · Overripe Peel",
    category: "Fruit",
    imagePath: "/src/assets/images/sample_moderate_banana_1797776873685.jpg",
  },
  {
    key: "sample_strawberry",
    name: "Aging Strawberries",
    expectedNote: "Reference · Bruising & Mold",
    category: "Fruit",
    imagePath: "/src/assets/images/sample_spoiled_strawberry_1797776871717.jpg",
  },
];

export const HERO_IMAGE_PATH = "/src/assets/images/hero_fresh_produce_1797776873246.jpg";
export const ABOUT_LAB_IMAGE_PATH = "/src/assets/images/about_produce_lab_1797776874926.jpg";
