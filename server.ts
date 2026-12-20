import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import dotenv from "dotenv";
import {
  UPLOADS_DIR,
  createContactMessage,
  createUser,
  deletePredictionForUser,
  findUserByEmail,
  getDashboardStatsForUser,
  getPublicDbSummary,
  listPredictionsForUser,
  savePrediction,
  updateUserProfile,
} from "./server/db.ts";
import {
  type AuthenticatedRequest,
  createSessionToken,
  hashPassword,
  requireAuth,
  resolveOptionalAuth,
  verifyPassword,
} from "./server/auth.ts";
import { analyzeProduceImage } from "./server/gemini.ts";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "12mb" }));

// Allowlisted sample images stored locally in src/assets/images
const SAMPLE_IMAGES: Record<string, { path: string; mime: string; label: string }> = {
  sample_apple: {
    path: path.resolve(process.cwd(), "src/assets/images/sample_fresh_apple_1797776873686.jpg"),
    mime: "image/jpeg",
    label: "Crisp Honeycrisp Apples",
  },
  sample_banana: {
    path: path.resolve(process.cwd(), "src/assets/images/sample_moderate_banana_1797776873685.jpg"),
    mime: "image/jpeg",
    label: "Speckled Ripe Bananas",
  },
  sample_strawberry: {
    path: path.resolve(process.cwd(), "src/assets/images/sample_spoiled_strawberry_1797776871717.jpg"),
    mime: "image/jpeg",
    label: "Aging Strawberries",
  },
};

// Allowlisted Python academic deliverable files
const BLUEPRINT_DIR = path.resolve(process.cwd(), "python_backend");
const BLUEPRINT_FILES: Array<{ key: string; filename: string; title: string; language: string; description: string }> = [
  {
    key: "app",
    filename: "app.py",
    title: "Flask Backend Server",
    language: "python",
    description: "REST API routes for authentication, image upload, OpenCV preprocessing, CNN inference, and SQLite records.",
  },
  {
    key: "preprocess",
    filename: "preprocess.py",
    title: "OpenCV Preprocessing",
    language: "python",
    description: "Resizes images to 224×224, applies Gaussian denoising, normalizes pixels to [0, 1], and computes HSV/edge features.",
  },
  {
    key: "train",
    filename: "train_model.py",
    title: "CNN Model Training",
    language: "python",
    description: "TensorFlow/Keras MobileNetV2 transfer learning & custom CNN pipeline with Scikit-learn evaluation metrics.",
  },
  {
    key: "database",
    filename: "database.py",
    title: "SQLite Schema & CRUD",
    language: "python",
    description: "Creates USER, FOOD_ITEM, and PREDICTION tables matching the Review 2 ER diagram with foreign keys.",
  },
  {
    key: "requirements",
    filename: "requirements.txt",
    title: "Python Dependencies",
    language: "text",
    description: "Exact pip packages required to run the Flask, OpenCV, TensorFlow, NumPy, Pandas, and Scikit-learn backend.",
  },
  {
    key: "readme",
    filename: "README.md",
    title: "Setup & VS Code Guide",
    language: "markdown",
    description: "Dataset folder structure, virtual environment setup, model training commands, and VS Code run steps.",
  },
];

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", summary: getPublicDbSummary() });
});

// Serve uploaded user images safely
app.get("/api/uploads/:filename", (req, res) => {
  const filename = String(req.params.filename || "");
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(filename)) {
    res.status(400).json({ error: "Invalid image filename." });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: "Image not found." });
    return;
  }
  res.sendFile(resolved);
});

// Auth routes
app.post("/api/auth/register", async (req, res) => {
  try {
    const name = String(req.body?.name ?? "").trim();
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");
    const role = String(req.body?.role ?? "Student / Researcher").trim();
    const organization = String(req.body?.organization ?? "").trim();

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: "Please enter your full name (2–80 characters)." });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: "Please provide a valid email address." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters long." });
      return;
    }
    if (findUserByEmail(email)) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const passwordHash = await hashPassword(password);
    const user = createUser(name, email, passwordHash, role || "Student / Researcher", organization);
    const token = createSessionToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ error: "Unable to create account right now." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: "Please enter both email and password." });
      return;
    }

    const existing = findUserByEmail(email);
    if (!existing) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const ok = await verifyPassword(password, existing.password_hash);
    if (!ok) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const { password_hash: _omit, ...safeUser } = existing;
    const token = createSessionToken(safeUser);
    res.json({ token, user: safeUser });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Unable to sign in right now." });
  }
});

app.get("/api/auth/me", requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.authUser });
});

app.put("/api/auth/profile", requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.authUser!.user_id;
  const name = String(req.body?.name ?? "").trim();
  const role = String(req.body?.role ?? "").trim();
  const organization = String(req.body?.organization ?? "").trim();

  if (name.length < 2 || name.length > 80) {
    res.status(400).json({ error: "Name must be between 2 and 80 characters." });
    return;
  }

  const updated = updateUserProfile(
    userId,
    name,
    role || "Student / Researcher",
    organization.slice(0, 120)
  );
  if (!updated) {
    res.status(404).json({ error: "Account not found." });
    return;
  }
  res.json({ user: updated });
});

// Core freshness analysis endpoint
app.post("/api/analyze", async (req: AuthenticatedRequest, res) => {
  try {
    resolveOptionalAuth(req);

    const sampleKey = typeof req.body?.sampleKey === "string" ? req.body.sampleKey : "";
    const imageDataUrl = typeof req.body?.imageDataUrl === "string" ? req.body.imageDataUrl : "";
    const preprocessing =
      req.body?.preprocessing && typeof req.body.preprocessing === "object"
        ? req.body.preprocessing
        : {};

    let base64Data = "";
    let mimeType = "image/jpeg";
    let storedImagePath = "";

    if (sampleKey && Object.prototype.hasOwnProperty.call(SAMPLE_IMAGES, sampleKey)) {
      const sample = SAMPLE_IMAGES[sampleKey];
      if (!fs.existsSync(sample.path)) {
        res.status(404).json({ error: "Sample image file is unavailable." });
        return;
      }
      const buffer = fs.readFileSync(sample.path);
      base64Data = buffer.toString("base64");
      mimeType = sample.mime;
      storedImagePath = `/src/assets/images/${path.basename(sample.path)}`;
    } else if (imageDataUrl) {
      const match = imageDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({ error: "Unsupported image format. Please upload JPG, JPEG, PNG, or WEBP." });
        return;
      }
      mimeType = match[1];
      base64Data = match[2];
      const buffer = Buffer.from(base64Data, "base64");
      if (buffer.byteLength === 0 || buffer.byteLength > 6 * 1024 * 1024) {
        res.status(400).json({ error: "Image must be smaller than 6 MB." });
        return;
      }

      if (req.authUser) {
        const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
        const filename = `${crypto.randomUUID()}.${ext}`;
        const destPath = path.resolve(UPLOADS_DIR, filename);
        if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: "Invalid destination path." });
          return;
        }
        fs.writeFileSync(destPath, buffer);
        storedImagePath = `/api/uploads/${filename}`;
      } else {
        storedImagePath = "";
      }
    } else {
      res.status(400).json({ error: "Please upload an image, capture from camera, or choose a sample image." });
      return;
    }

    const analysis = await analyzeProduceImage(base64Data, mimeType);

    let savedRecord = null;
    if (
      req.authUser &&
      analysis.is_produce &&
      (analysis.freshness === "Fresh" ||
        analysis.freshness === "Moderately Fresh" ||
        analysis.freshness === "Spoiled")
    ) {
      const safePath = storedImagePath || "/src/assets/images/sample_fresh_apple_1797776873686.jpg";
      savedRecord = savePrediction({
        userId: req.authUser.user_id,
        itemName: analysis.item_name.slice(0, 120),
        category: analysis.category,
        imagePath: safePath,
        result: analysis.freshness,
        confidence: analysis.confidence,
        summary: analysis.summary,
        storageGuidance: analysis.storage_guidance,
        shelfLifeEstimate: analysis.shelf_life_estimate,
        visualCuesJson: JSON.stringify(analysis.visual_cues ?? []),
        colorScore: analysis.color_score,
        textureScore: analysis.texture_score,
        defectScore: analysis.defect_score,
        preprocessingJson: JSON.stringify(preprocessing),
      });
    }

    res.json({
      analysis,
      saved: Boolean(savedRecord),
      record: savedRecord,
      imagePath: storedImagePath || null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Freshness analysis failed.";
    console.error("Analyze error:", err);
    if (message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED")) {
      res.status(502).json({
        error: "AI analysis key rejected. Please verify GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }
    if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
      res.status(429).json({
        error: "AI quota reached temporarily. Please wait a moment and try again.",
      });
      return;
    }
    res.status(500).json({ error: message });
  }
});

// Dashboard stats
app.get("/api/dashboard/stats", requireAuth, (req: AuthenticatedRequest, res) => {
  const stats = getDashboardStatsForUser(req.authUser!.user_id);
  res.json(stats);
});

// Prediction history CRUD
app.get("/api/predictions", requireAuth, (req: AuthenticatedRequest, res) => {
  const filter = typeof req.query.filter === "string" ? req.query.filter : "";
  const search = typeof req.query.search === "string" ? req.query.search : "";
  const items = listPredictionsForUser(req.authUser!.user_id, filter, search);
  res.json({ predictions: items });
});

app.delete("/api/predictions/:id", requireAuth, (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid prediction ID." });
    return;
  }
  const deleted = deletePredictionForUser(id, req.authUser!.user_id);
  if (!deleted) {
    res.status(404).json({ error: "Prediction record not found." });
    return;
  }
  res.json({ deleted: true, prediction_id: id });
});

// Contact form
app.post("/api/contact", (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const subject = String(req.body?.subject ?? "").trim();
  const message = String(req.body?.message ?? "").trim();

  if (name.length < 2) {
    res.status(400).json({ error: "Please enter your name." });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }
  if (subject.length < 3) {
    res.status(400).json({ error: "Please provide a brief subject." });
    return;
  }
  if (message.length < 10) {
    res.status(400).json({ error: "Please enter a message of at least 10 characters." });
    return;
  }

  const messageId = createContactMessage(name, email, subject, message);
  res.status(201).json({
    saved: true,
    messageId,
    confirmation: "Thank you for reaching out. Your inquiry has been logged for the project team.",
  });
});

// Academic Python / Flask / OpenCV / TensorFlow blueprint endpoints
app.get("/api/blueprint/files", (_req, res) => {
  res.json({ files: BLUEPRINT_FILES });
});

app.get("/api/blueprint/file/:key", (req, res) => {
  const key = String(req.params.key ?? "");
  const meta = BLUEPRINT_FILES.find((f) => f.key === key);
  if (!meta) {
    res.status(404).json({ error: "Blueprint file not found." });
    return;
  }
  const resolved = path.resolve(BLUEPRINT_DIR, meta.filename);
  if (!resolved.startsWith(BLUEPRINT_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: "Source file is missing on disk." });
    return;
  }
  const content = fs.readFileSync(resolved, "utf8");
  res.json({ ...meta, content });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Fresh Tracker AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
