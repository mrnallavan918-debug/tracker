"""
Fresh Tracker AI - OpenCV Image Preprocessing & Visual Feature Extraction
Prepares uploaded fruit and vegetable photographs for CNN classification.
"""

from typing import Dict, Tuple
import cv2
import numpy as np

TARGET_SIZE = (224, 224)


def preprocess_image(image_path: str) -> Tuple[np.ndarray, Dict[str, float]]:
    """
    Loads an image from disk, resizes to 224x224, applies light Gaussian denoising,
    converts BGR -> RGB, normalizes pixels to [0.0, 1.0], and extracts interpretable
    HSV/edge summary metrics for diagnostics.
    """
    raw_bgr = cv2.imread(image_path)
    if raw_bgr is None:
        raise ValueError(f"Could not decode image at path: {image_path}")

    # 1. Resize to standard MobileNetV2 / CNN input resolution
    resized_bgr = cv2.resize(raw_bgr, TARGET_SIZE, interpolation=cv2.INTER_AREA)

    # 2. Gentle Gaussian blur to suppress sensor noise
    denoised_bgr = cv2.GaussianBlur(resized_bgr, (3, 3), 0)

    # 3. Convert to RGB and normalize to [0, 1]
    rgb = cv2.cvtColor(denoised_bgr, cv2.COLOR_BGR2RGB)
    normalized = rgb.astype(np.float32) / 255.0
    tensor = np.expand_dims(normalized, axis=0)  # Shape: (1, 224, 224, 3)

    # 4. Extract interpretable color & texture descriptors
    hsv = cv2.cvtColor(denoised_bgr, cv2.COLOR_BGR2HSV)
    gray = cv2.cvtColor(denoised_bgr, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, threshold1=80, threshold2=180)

    # Estimate dark/brown/mold spot ratio using simple HSV masking
    low_value_mask = hsv[:, :, 2] < 65
    low_sat_gray_mask = (hsv[:, :, 1] < 35) & (hsv[:, :, 2] > 175)

    features = {
        "mean_r": round(float(np.mean(normalized[:, :, 0])), 4),
        "mean_g": round(float(np.mean(normalized[:, :, 1])), 4),
        "mean_b": round(float(np.mean(normalized[:, :, 2])), 4),
        "mean_saturation": round(float(np.mean(hsv[:, :, 1]) / 255.0), 4),
        "mean_brightness": round(float(np.mean(hsv[:, :, 2]) / 255.0), 4),
        "edge_density": round(float(np.mean(edges > 0)), 4),
        "dark_spot_ratio": round(float(np.mean(low_value_mask)), 4),
        "gray_haze_ratio": round(float(np.mean(low_sat_gray_mask)), 4),
    }

    return tensor, features
