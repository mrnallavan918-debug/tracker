"""
Fresh Tracker AI - CNN Model Training & Evaluation Script
Supports Transfer Learning (MobileNetV2) or a custom sequential CNN.
Expects dataset directory structure:
  dataset/
    train/
      Fresh/
      Moderately Fresh/
      Spoiled/
    val/
      Fresh/
      Moderately Fresh/
      Spoiled/
"""

import argparse
import json
from pathlib import Path
import numpy as np
import pandas as pd
import tensorflow as tf
from sklearn.metrics import classification_report, confusion_matrix
from tensorflow.keras import layers, models
from tensorflow.keras.preprocessing.image import ImageDataGenerator

CLASS_NAMES = ["Fresh", "Moderately Fresh", "Spoiled"]
IMG_SIZE = (224, 224)


def build_mobilenet_model(num_classes: int = 3) -> tf.keras.Model:
    base = tf.keras.applications.MobileNetV2(
        input_shape=(*IMG_SIZE, 3),
        include_top=False,
        weights="imagenet",
    )
    base.trainable = False

    model = models.Sequential(
        [
            base,
            layers.GlobalAveragePooling2D(),
            layers.Dropout(0.3),
            layers.Dense(128, activation="relu"),
            layers.Dropout(0.2),
            layers.Dense(num_classes, activation="softmax"),
        ]
    )
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-4),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )
    return model


def train(dataset_dir: str, output_model: str, epochs: int, batch_size: int) -> None:
    train_dir = Path(dataset_dir) / "train"
    val_dir = Path(dataset_dir) / "val"

    if not train_dir.exists() or not val_dir.exists():
        raise FileNotFoundError(
            "Expected dataset/train and dataset/val folders with subfolders: "
            "'Fresh', 'Moderately Fresh', and 'Spoiled'."
        )

    train_gen = ImageDataGenerator(
        rescale=1.0 / 255.0,
        rotation_range=18,
        width_shift_range=0.1,
        height_shift_range=0.1,
        zoom_range=0.15,
        horizontal_flip=True,
        brightness_range=[0.85, 1.15],
    ).flow_from_directory(
        str(train_dir),
        target_size=IMG_SIZE,
        batch_size=batch_size,
        classes=CLASS_NAMES,
        class_mode="categorical",
    )

    val_gen = ImageDataGenerator(rescale=1.0 / 255.0).flow_from_directory(
        str(val_dir),
        target_size=IMG_SIZE,
        batch_size=batch_size,
        classes=CLASS_NAMES,
        class_mode="categorical",
        shuffle=False,
    )

    model = build_mobilenet_model(num_classes=len(CLASS_NAMES))
    callbacks = [
        tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=4, restore_best_weights=True),
        tf.keras.callbacks.ModelCheckpoint(output_model, monitor="val_accuracy", save_best_only=True),
    ]

    history = model.fit(train_gen, validation_data=val_gen, epochs=epochs, callbacks=callbacks)

    # Save training history CSV using Pandas
    pd.DataFrame(history.history).to_csv("training_history.csv", index=False)

    # Evaluation using Scikit-learn
    val_gen.reset()
    probs = model.predict(val_gen)
    y_pred = np.argmax(probs, axis=1)
    y_true = val_gen.classes

    report = classification_report(y_true, y_pred, target_names=CLASS_NAMES, output_dict=True)
    cm = confusion_matrix(y_true, y_pred).tolist()

    metrics_path = Path(output_model).with_suffix(".metrics.json")
    metrics_path.write_text(
        json.dumps({"classes": CLASS_NAMES, "report": report, "confusion_matrix": cm}, indent=2)
    )
    print(f"Saved trained model to {output_model}")
    print(f"Saved evaluation metrics to {metrics_path}")
    print(classification_report(y_true, y_pred, target_names=CLASS_NAMES))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train Fresh Tracker AI CNN model")
    parser.add_argument("--dataset", default="dataset", help="Path to dataset root folder")
    parser.add_argument("--output", default="models/fresh_tracker_cnn.h5", help="Output .h5 model path")
    parser.add_argument("--epochs", type=int, default=15, help="Number of training epochs")
    parser.add_argument("--batch-size", type=int, default=32, help="Training batch size")
    args = parser.parse_args()

    Path(args.output).parent.mkdir(parents=True, exist_ok=True)
    train(args.dataset, args.output, args.epochs, args.batch_size)
