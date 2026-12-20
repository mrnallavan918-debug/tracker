# Fresh Tracker AI — Python / Flask / OpenCV / TensorFlow Backend

This directory contains the standalone academic backend matching the **Review 2 PPT** technology stack for local execution in **VS Code**.

## 1. Project Folder Structure

```text
python_backend/
├── app.py                  # Flask REST API server
├── database.py             # SQLite ER schema (USER, FOOD_ITEM, PREDICTION)
├── preprocess.py           # OpenCV resize, denoise, normalize, HSV/edge metrics
├── train_model.py          # MobileNetV2 CNN training & Scikit-learn metrics
├── requirements.txt        # Python dependencies
├── models/
│   └── fresh_tracker_cnn.h5  # Generated after running train_model.py
├── uploads/                # Uploaded inspection images
└── dataset/
    ├── train/
    │   ├── Fresh/
    │   ├── Moderately Fresh/
    │   └── Spoiled/
    └── val/
        ├── Fresh/
        ├── Moderately Fresh/
        └── Spoiled/
```

## 2. Dataset Organization

1. Gather labeled fruit and vegetable photos from public datasets (e.g., Fruits-360, Fresh and Stale Fruits/Vegetables) combined with self-collected camera photographs.
2. Split approximately **80%** into `dataset/train/` and **20%** into `dataset/val/`.
3. Place images strictly inside the three class folders:
   - `Fresh/` — vibrant color, firm texture, no mold or decay.
   - `Moderately Fresh/` — minor spots, overripe peel, softening.
   - `Spoiled/` — bruising, visible mold, dark decay, shriveled skin.

## 3. Setup in VS Code

```bash
cd python_backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate

pip install -r requirements.txt
python database.py
```

## 4. Train the CNN Model

```bash
python train_model.py --dataset dataset --output models/fresh_tracker_cnn.h5 --epochs 15 --batch-size 32
```

This outputs:
- `models/fresh_tracker_cnn.h5` (trained Keras CNN weights)
- `models/fresh_tracker_cnn.metrics.json` (precision, recall, F1-score, confusion matrix)
- `training_history.csv` (epoch accuracy & loss log via Pandas)

## 5. Run the Flask API Server

```bash
python app.py
```

The API runs at `http://127.0.0.1:5000` with endpoints:
- `GET  /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/predict` (multipart form field `image`, plus optional `item_name`, `category`, `user_id`)
- `GET  /api/history/<user_id>`
