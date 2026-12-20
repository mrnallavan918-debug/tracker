import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = path.resolve(process.cwd(), "data");
export const UPLOADS_DIR = path.resolve(DATA_DIR, "uploads");
const DB_PATH = path.resolve(DATA_DIR, "fresh_tracker.db");

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec("PRAGMA foreign_keys = ON;");
db.exec("PRAGMA journal_mode = WAL;");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Student / Researcher',
    organization TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS food_items (
    item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name TEXT NOT NULL,
    category TEXT NOT NULL,
    image_path TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS predictions (
    prediction_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    item_id INTEGER NOT NULL,
    result TEXT NOT NULL CHECK(result IN ('Fresh', 'Moderately Fresh', 'Spoiled')),
    confidence REAL NOT NULL,
    summary TEXT NOT NULL,
    storage_guidance TEXT NOT NULL,
    shelf_life_estimate TEXT NOT NULL,
    visual_cues_json TEXT NOT NULL,
    color_score REAL NOT NULL DEFAULT 0,
    texture_score REAL NOT NULL DEFAULT 0,
    defect_score REAL NOT NULL DEFAULT 0,
    preprocessing_json TEXT NOT NULL DEFAULT '{}',
    date_time TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES food_items(item_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS contact_messages (
    message_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export interface UserRow {
  user_id: number;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  organization: string;
  created_at: string;
}

export interface PredictionRecord {
  prediction_id: number;
  user_id: number;
  item_id: number;
  item_name: string;
  category: string;
  image_path: string;
  result: "Fresh" | "Moderately Fresh" | "Spoiled";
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

export function createUser(
  name: string,
  email: string,
  passwordHash: string,
  role = "Student / Researcher",
  organization = ""
): Omit<UserRow, "password_hash"> {
  const stmt = db.prepare(
    `INSERT INTO users (name, email, password_hash, role, organization)
     VALUES (?, ?, ?, ?, ?)`
  );
  const info = stmt.run(name.trim(), email.trim().toLowerCase(), passwordHash, role.trim(), organization.trim());
  const row = findUserById(Number(info.lastInsertRowid));
  if (!row) {
    throw new Error("Failed to load newly created user.");
  }
  const { password_hash: _omit, ...safeUser } = row;
  return safeUser;
}

export function findUserByEmail(email: string): UserRow | undefined {
  const stmt = db.prepare(`SELECT * FROM users WHERE email = ? LIMIT 1`);
  return stmt.get(email.trim().toLowerCase()) as unknown as UserRow | undefined;
}

export function findUserById(userId: number): UserRow | undefined {
  const stmt = db.prepare(`SELECT * FROM users WHERE user_id = ? LIMIT 1`);
  return stmt.get(userId) as unknown as UserRow | undefined;
}

export function updateUserProfile(
  userId: number,
  name: string,
  role: string,
  organization: string
): Omit<UserRow, "password_hash"> | undefined {
  const stmt = db.prepare(
    `UPDATE users SET name = ?, role = ?, organization = ? WHERE user_id = ?`
  );
  stmt.run(name.trim(), role.trim(), organization.trim(), userId);
  const row = findUserById(userId);
  if (!row) return undefined;
  const { password_hash: _omit, ...safeUser } = row;
  return safeUser;
}

export function savePrediction(params: {
  userId: number;
  itemName: string;
  category: string;
  imagePath: string;
  result: "Fresh" | "Moderately Fresh" | "Spoiled";
  confidence: number;
  summary: string;
  storageGuidance: string;
  shelfLifeEstimate: string;
  visualCuesJson: string;
  colorScore: number;
  textureScore: number;
  defectScore: number;
  preprocessingJson: string;
}): PredictionRecord {
  const insertItem = db.prepare(
    `INSERT INTO food_items (item_name, category, image_path) VALUES (?, ?, ?)`
  );
  const itemInfo = insertItem.run(params.itemName, params.category, params.imagePath);
  const itemId = Number(itemInfo.lastInsertRowid);

  const insertPrediction = db.prepare(
    `INSERT INTO predictions (
      user_id, item_id, result, confidence, summary,
      storage_guidance, shelf_life_estimate, visual_cues_json,
      color_score, texture_score, defect_score, preprocessing_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const predInfo = insertPrediction.run(
    params.userId,
    itemId,
    params.result,
    params.confidence,
    params.summary,
    params.storageGuidance,
    params.shelfLifeEstimate,
    params.visualCuesJson,
    params.colorScore,
    params.textureScore,
    params.defectScore,
    params.preprocessingJson
  );

  const record = getPredictionByIdForUser(Number(predInfo.lastInsertRowid), params.userId);
  if (!record) {
    throw new Error("Failed to read saved prediction.");
  }
  return record;
}

export function getPredictionByIdForUser(
  predictionId: number,
  userId: number
): PredictionRecord | undefined {
  const stmt = db.prepare(`
    SELECT
      p.prediction_id, p.user_id, p.item_id, f.item_name, f.category, f.image_path,
      p.result, p.confidence, p.summary, p.storage_guidance, p.shelf_life_estimate,
      p.visual_cues_json, p.color_score, p.texture_score, p.defect_score,
      p.preprocessing_json, p.date_time
    FROM predictions p
    INNER JOIN food_items f ON p.item_id = f.item_id
    WHERE p.prediction_id = ? AND p.user_id = ?
    LIMIT 1
  `);
  return stmt.get(predictionId, userId) as unknown as PredictionRecord | undefined;
}

export function listPredictionsForUser(userId: number, filter?: string, search?: string): PredictionRecord[] {
  const conditions = ["p.user_id = ?"];
  const args: Array<string | number> = [userId];

  if (filter && ["Fresh", "Moderately Fresh", "Spoiled"].includes(filter)) {
    conditions.push("p.result = ?");
    args.push(filter);
  }

  if (search && search.trim().length > 0) {
    conditions.push("(LOWER(f.item_name) LIKE ? OR LOWER(f.category) LIKE ? OR LOWER(p.result) LIKE ?)");
    const pattern = `%${search.trim().toLowerCase()}%`;
    args.push(pattern, pattern, pattern);
  }

  const sql = `
    SELECT
      p.prediction_id, p.user_id, p.item_id, f.item_name, f.category, f.image_path,
      p.result, p.confidence, p.summary, p.storage_guidance, p.shelf_life_estimate,
      p.visual_cues_json, p.color_score, p.texture_score, p.defect_score,
      p.preprocessing_json, p.date_time
    FROM predictions p
    INNER JOIN food_items f ON p.item_id = f.item_id
    WHERE ${conditions.join(" AND ")}
    ORDER BY p.prediction_id DESC
    LIMIT 200
  `;
  const stmt = db.prepare(sql);
  return stmt.all(...args) as unknown as PredictionRecord[];
}

export function deletePredictionForUser(predictionId: number, userId: number): boolean {
  const existing = getPredictionByIdForUser(predictionId, userId);
  if (!existing) return false;
  const delPred = db.prepare(`DELETE FROM predictions WHERE prediction_id = ? AND user_id = ?`);
  const info = delPred.run(predictionId, userId);
  if (info.changes > 0) {
    const delItem = db.prepare(`DELETE FROM food_items WHERE item_id = ?`);
    delItem.run(existing.item_id);
    if (existing.image_path.startsWith("/api/uploads/")) {
      const fileName = existing.image_path.replace("/api/uploads/", "");
      if (/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(fileName)) {
        const resolved = path.resolve(UPLOADS_DIR, fileName);
        if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
          fs.unlinkSync(resolved);
        }
      }
    }
    return true;
  }
  return false;
}

export function getDashboardStatsForUser(userId: number) {
  const totalsStmt = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN result = 'Fresh' THEN 1 ELSE 0 END) AS fresh_count,
      SUM(CASE WHEN result = 'Moderately Fresh' THEN 1 ELSE 0 END) AS moderate_count,
      SUM(CASE WHEN result = 'Spoiled' THEN 1 ELSE 0 END) AS spoiled_count,
      AVG(confidence) AS avg_confidence
    FROM predictions
    WHERE user_id = ?
  `);
  const totals = totalsStmt.get(userId) as unknown as {
    total: number;
    fresh_count: number | null;
    moderate_count: number | null;
    spoiled_count: number | null;
    avg_confidence: number | null;
  };

  const byCategoryStmt = db.prepare(`
    SELECT f.category, COUNT(*) AS count
    FROM predictions p
    INNER JOIN food_items f ON p.item_id = f.item_id
    WHERE p.user_id = ?
    GROUP BY f.category
    ORDER BY count DESC
  `);
  const byCategory = byCategoryStmt.all(userId) as unknown as Array<{ category: string; count: number }>;

  const dailyStmt = db.prepare(`
    SELECT
      substr(date_time, 1, 10) AS day,
      SUM(CASE WHEN result = 'Fresh' THEN 1 ELSE 0 END) AS fresh,
      SUM(CASE WHEN result = 'Moderately Fresh' THEN 1 ELSE 0 END) AS moderate,
      SUM(CASE WHEN result = 'Spoiled' THEN 1 ELSE 0 END) AS spoiled
    FROM predictions
    WHERE user_id = ?
    GROUP BY substr(date_time, 1, 10)
    ORDER BY day DESC
    LIMIT 7
  `);
  const daily = (dailyStmt.all(userId) as unknown as Array<{
    day: string;
    fresh: number;
    moderate: number;
    spoiled: number;
  }>).reverse();

  const recent = listPredictionsForUser(userId).slice(0, 6);

  return {
    total: Number(totals?.total ?? 0),
    fresh: Number(totals?.fresh_count ?? 0),
    moderatelyFresh: Number(totals?.moderate_count ?? 0),
    spoiled: Number(totals?.spoiled_count ?? 0),
    avgConfidence: totals?.avg_confidence ? Number(totals.avg_confidence.toFixed(1)) : 0,
    byCategory,
    daily,
    recent,
  };
}

export function createContactMessage(name: string, email: string, subject: string, message: string): number {
  const stmt = db.prepare(
    `INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)`
  );
  const info = stmt.run(name.trim(), email.trim().toLowerCase(), subject.trim(), message.trim());
  return Number(info.lastInsertRowid);
}

export function getPublicDbSummary() {
  const usersRow = db.prepare(`SELECT COUNT(*) AS count FROM users`).get() as unknown as { count: number };
  const itemsRow = db.prepare(`SELECT COUNT(*) AS count FROM food_items`).get() as unknown as { count: number };
  const predsRow = db.prepare(`SELECT COUNT(*) AS count FROM predictions`).get() as unknown as { count: number };
  return {
    usersCount: Number(usersRow?.count ?? 0),
    foodItemsCount: Number(itemsRow?.count ?? 0),
    predictionsCount: Number(predsRow?.count ?? 0),
  };
}
