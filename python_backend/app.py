"""
Fresh Tracker AI - Flask REST API Server
Connects the web frontend to OpenCV preprocessing, a trained TensorFlow CNN
freshness classifier, and the SQLite database.
"""

import os
import uuid
from pathlib import Path
from typing import Dict

import numpy as np
import tensorflow as tf
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

from database import create_user, get_user_by_email, get_user_predictions, init_db, insert_prediction
from preprocess import preprocess_image

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
MODEL_PATH = BASE_DIR / "models" / "fresh_tracker_cnn.h5"
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
CLASS_NAMES = ["Fresh", "Moderately Fresh", "Spoiled"]

GUIDANCE_MAP: Dict[str, str] = {
    "Fresh": "Store in a cool, dry place or crisp drawer at 4°C to preserve peak freshness.",
    "Moderately Fresh": "Quality is declining. Plan to consume, cook, or blend within 1–2 days.",
    "Spoiled": "Visible decay detected. Discard safely and inspect adjacent produce for moisture or mold.",
}

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
init_db()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 6 * 1024 * 1024  # 6 MB upload cap
CORS(app, resources={r"/api/*": {"origins": os.environ.get("ALLOWED_ORIGIN", "http://localhost:3000")}})

_model = None


def load_cnn_model():
    global _model
    if _model is None:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"Trained model not found at {MODEL_PATH}. Run train_model.py first."
            )
        _model = tf.keras.models.load_model(str(MODEL_PATH))
    return _model


def allowed_file(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model_loaded": MODEL_PATH.exists()})


@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if len(name) < 2 or "@" not in email or len(password) < 8:
        return jsonify({"error": "Provide a valid name, email, and password (8+ chars)."}), 400
    if get_user_by_email(email):
        return jsonify({"error": "Email already registered."}), 409

    user = create_user(name, email, generate_password_hash(password))
    return jsonify({"user": user}), 201


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    user = get_user_by_email(email)
    if not user or not check_password_hash(user["Password_Hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    user.pop("Password_Hash", None)
    return jsonify({"user": user})


@app.route("/api/predict", methods=["POST"])
def predict():
    if "image" not in request.files:
        return jsonify({"error": "No image file provided."}), 400

    file = request.files["image"]
    if not file.filename or not allowed_file(file.filename):
        return jsonify({"error": "Only PNG, JPG, JPEG, or WEBP images are accepted."}), 400

    item_name = str(request.form.get("item_name", "Produce Item")).strip() or "Produce Item"
    category = str(request.form.get("category", "Fruit")).strip() or "Fruit"
    user_id = request.form.get("user_id", type=int)

    ext = secure_filename(file.filename).rsplit(".", 1)[1].lower()
    saved_name = f"{uuid.uuid4().hex}.{ext}"
    saved_path = UPLOAD_DIR / saved_name
    file.save(str(saved_path))

    try:
        tensor, features = preprocess_image(str(saved_path))
        model = load_cnn_model()
        probabilities = model.predict(tensor, verbose=0)[0]
        pred_idx = int(np.argmax(probabilities))
        label = CLASS_NAMES[pred_idx]
        confidence = round(float(probabilities[pred_idx]) * 100.0, 2)
        guidance = GUIDANCE_MAP[label]

        record = None
        if user_id:
            record = insert_prediction(
                user_id=user_id,
                item_name=item_name,
                category=category,
                image_path=str(saved_path.relative_to(BASE_DIR)),
                result=label,
                confidence=confidence,
                guidance=guidance,
            )

        return jsonify(
            {
                "result": label,
                "confidence": confidence,
                "probabilities": {
                    CLASS_NAMES[i]: round(float(probabilities[i]) * 100.0, 2)
                    for i in range(len(CLASS_NAMES))
                },
                "guidance": guidance,
                "features": features,
                "record": record,
            }
        )
    except FileNotFoundError as exc:
        return jsonify({"error": str(exc)}), 503
    except Exception as exc:
        return jsonify({"error": f"Prediction failed: {exc}"}), 500


@app.route("/api/history/<int:user_id>", methods=["GET"])
def history(user_id: int):
    return jsonify({"predictions": get_user_predictions(user_id)})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
