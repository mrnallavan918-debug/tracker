import type {
  BlueprintFileDetail,
  BlueprintFileMeta,
  DashboardStats,
  FreshnessAnalysis,
  PredictionRecord,
  PreprocessingResult,
  UserProfile,
} from "../types.ts";

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers ?? {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (inMemoryToken) {
    headers.set("Authorization", `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(path, { ...options, headers });
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return payload as T;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role?: string;
  organization?: string;
}): Promise<{ token: string; user: UserProfile }> {
  return request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: UserProfile }> {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateProfile(input: {
  name: string;
  role: string;
  organization: string;
}): Promise<{ user: UserProfile }> {
  return request("/api/auth/profile", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export async function analyzeImage(input: {
  imageDataUrl?: string;
  sampleKey?: string;
  preprocessing?: Partial<PreprocessingResult>;
}): Promise<{
  analysis: FreshnessAnalysis;
  saved: boolean;
  record: PredictionRecord | null;
  imagePath: string | null;
}> {
  return request("/api/analyze", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  return request("/api/dashboard/stats");
}

export async function fetchPredictions(
  filter?: string,
  search?: string
): Promise<{ predictions: PredictionRecord[] }> {
  const params = new URLSearchParams();
  if (filter && filter !== "All") params.set("filter", filter);
  if (search && search.trim()) params.set("search", search.trim());
  const qs = params.toString();
  return request(`/api/predictions${qs ? `?${qs}` : ""}`);
}

export async function removePrediction(id: number): Promise<{ deleted: boolean }> {
  return request(`/api/predictions/${id}`, {
    method: "DELETE",
  });
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ saved: boolean; messageId: number; confirmation: string }> {
  return request("/api/contact", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function fetchBlueprintFiles(): Promise<{ files: BlueprintFileMeta[] }> {
  return request("/api/blueprint/files");
}

export async function fetchBlueprintFile(key: string): Promise<BlueprintFileDetail> {
  return request(`/api/blueprint/file/${encodeURIComponent(key)}`);
}
