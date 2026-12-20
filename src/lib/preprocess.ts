import type { PreprocessingResult } from "../types.ts";

/**
 * Runs real client-side image preprocessing mirroring OpenCV's preprocess.py:
 * 1. Resizes the input image to 224x224 pixels
 * 2. Computes normalized RGB averages, HSV brightness & saturation
 * 3. Runs a Sobel gradient edge detector to highlight surface textures and blemishes
 * 4. Measures dark-spot pixel ratio for visual defect awareness
 */
export function runImagePreprocessing(imageSrc: string): Promise<PreprocessingResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      const size = 224;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2D context unavailable."));
        return;
      }

      // Draw resized 224x224 RGB image
      ctx.drawImage(img, 0, 0, size, size);
      const resizedDataUrl = canvas.toDataURL("image/jpeg", 0.92);
      const imageData = ctx.getImageData(0, 0, size, size);
      const data = imageData.data;

      const totalPixels = size * size;
      const gray = new Float32Array(totalPixels);

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumSat = 0;
      let sumVal = 0;
      let darkPixels = 0;

      for (let i = 0; i < totalPixels; i++) {
        const idx = i * 4;
        const r = data[idx] / 255;
        const g = data[idx + 1] / 255;
        const b = data[idx + 2] / 255;

        sumR += r;
        sumG += g;
        sumB += b;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const delta = max - min;
        const sat = max === 0 ? 0 : delta / max;

        sumSat += sat;
        sumVal += max;

        if (max < 0.25) {
          darkPixels++;
        }

        gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      }

      // Sobel edge detection
      const edgeCanvas = document.createElement("canvas");
      edgeCanvas.width = size;
      edgeCanvas.height = size;
      const edgeCtx = edgeCanvas.getContext("2d");
      if (!edgeCtx) {
        reject(new Error("Edge canvas context unavailable."));
        return;
      }
      const edgeImg = edgeCtx.createImageData(size, size);
      let edgeCount = 0;

      for (let y = 1; y < size - 1; y++) {
        for (let x = 1; x < size - 1; x++) {
          const i = y * size + x;
          const gx =
            -gray[i - size - 1] +
            gray[i - size + 1] -
            2 * gray[i - 1] +
            2 * gray[i + 1] -
            gray[i + size - 1] +
            gray[i + size + 1];
          const gy =
            -gray[i - size - 1] -
            2 * gray[i - size] -
            gray[i - size + 1] +
            gray[i + size - 1] +
            2 * gray[i + size] +
            gray[i + size + 1];

          const mag = Math.min(1, Math.sqrt(gx * gx + gy * gy));
          if (mag > 0.24) edgeCount++;

          const outIdx = i * 4;
          const intensity = Math.round(mag * 255);
          // Botanical green edge highlight on dark slate
          edgeImg.data[outIdx] = Math.round(intensity * 0.22);
          edgeImg.data[outIdx + 1] = Math.round(18 + intensity * 0.88);
          edgeImg.data[outIdx + 2] = Math.round(14 + intensity * 0.48);
          edgeImg.data[outIdx + 3] = 255;
        }
      }

      edgeCtx.putImageData(edgeImg, 0, 0);
      const edgeMapDataUrl = edgeCanvas.toDataURL("image/png");

      resolve({
        resizedDataUrl,
        edgeMapDataUrl,
        originalWidth: img.naturalWidth || img.width,
        originalHeight: img.naturalHeight || img.height,
        targetSize: "224 × 224 px",
        meanR: Number((sumR / totalPixels).toFixed(3)),
        meanG: Number((sumG / totalPixels).toFixed(3)),
        meanB: Number((sumB / totalPixels).toFixed(3)),
        meanBrightness: Number((sumVal / totalPixels).toFixed(3)),
        meanSaturation: Number((sumSat / totalPixels).toFixed(3)),
        edgeDensity: Number((edgeCount / totalPixels).toFixed(3)),
        darkSpotRatio: Number((darkPixels / totalPixels).toFixed(3)),
      });
    };

    img.onerror = () => {
      reject(new Error("Could not decode image for preprocessing."));
    };

    img.src = imageSrc;
  });
}

export function formatShortDate(isoOrSqliteDate: string): string {
  const normalized = isoOrSqliteDate.includes("T")
    ? isoOrSqliteDate
    : isoOrSqliteDate.replace(" ", "T") + "Z";
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return isoOrSqliteDate;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function parseVisualCues(jsonStr: string) {
  try {
    const parsed = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parsePreprocessing(jsonStr: string): Partial<PreprocessingResult> {
  try {
    const parsed = JSON.parse(jsonStr);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
