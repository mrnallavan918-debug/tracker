import { type ChangeEvent, type DragEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ScanLine,
  Upload,
  XCircle,
} from "lucide-react";
import { FreshnessStatus, getFreshnessColor } from "../components/FreshnessBadge.tsx";
import { ProduceImage } from "../components/ProduceImage.tsx";
import { analyzeImage } from "../lib/api.ts";
import { runImagePreprocessing } from "../lib/preprocess.ts";
import {
  SAMPLE_PRODUCE,
  type FreshnessAnalysis,
  type PageRoute,
  type PreprocessingResult,
  type SampleProduceItem,
  type UserProfile,
} from "../types.ts";

interface ScannerPageProps {
  user: UserProfile | null;
  initialSampleKey: SampleProduceItem["key"] | null;
  onConsumeInitialSample: () => void;
  onOpenAuth: (mode: "login" | "register") => void;
  onNavigate: (page: PageRoute) => void;
}

type InputTab = "upload" | "camera" | "samples";

export function ScannerPage({
  user,
  initialSampleKey,
  onConsumeInitialSample,
  onOpenAuth,
  onNavigate,
}: ScannerPageProps) {
  const [activeTab, setActiveTab] = useState<InputTab>("upload");
  const [dragActive, setDragActive] = useState(false);

  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [selectedSampleKey, setSelectedSampleKey] = useState<SampleProduceItem["key"] | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>("");

  const [preprocessing, setPreprocessing] = useState<PreprocessingResult | null>(null);
  const [preprocessView, setPreprocessView] = useState<"original" | "resized" | "edges">("original");
  const [preprocessingError, setPreprocessingError] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<FreshnessAnalysis | null>(null);
  const [savedToHistory, setSavedToHistory] = useState(false);

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const loadPreviewAndPreprocess = useCallback(
    async (src: string, label: string, sampleKey: SampleProduceItem["key"] | null) => {
      stopCamera();
      setPreviewSrc(src);
      setSourceLabel(label);
      setSelectedSampleKey(sampleKey);
      setAnalysis(null);
      setAnalysisError(null);
      setSavedToHistory(false);
      setPreprocessingError(null);
      setPreprocessView("original");

      try {
        const result = await runImagePreprocessing(src);
        setPreprocessing(result);
      } catch (err) {
        setPreprocessing(null);
        setPreprocessingError(
          err instanceof Error ? err.message : "Could not preprocess image."
        );
      }
    },
    [stopCamera]
  );

  // Launch initial sample if user clicked one from Home
  useEffect(() => {
    if (initialSampleKey) {
      const sample = SAMPLE_PRODUCE.find((s) => s.key === initialSampleKey);
      if (sample) {
        setActiveTab("samples");
        void loadPreviewAndPreprocess(sample.imagePath, sample.name, sample.key);
      }
      onConsumeInitialSample();
    }
  }, [initialSampleKey, loadPreviewAndPreprocess, onConsumeInitialSample]);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setAnalysisError("Please choose a JPG, JPEG, PNG, or WEBP image file.");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setAnalysisError("Image size must be under 6 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        void loadPreviewAndPreprocess(reader.result, file.name, null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const startCamera = async () => {
    setCameraError(null);
    setAnalysisError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError("Camera access is not supported by this browser. Please upload an image instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError(
        "Camera permission was denied or no camera device was found. You can still upload an image or pick a reference sample."
      );
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    void loadPreviewAndPreprocess(dataUrl, "Live Camera Capture", null);
  };

  const handleAnalyze = async () => {
    if (!previewSrc) return;
    setAnalyzing(true);
    setAnalysisError(null);
    setAnalysis(null);
    setSavedToHistory(false);

    try {
      const payload = selectedSampleKey
        ? {
            sampleKey: selectedSampleKey,
            preprocessing: preprocessing ?? undefined,
          }
        : {
            imageDataUrl: previewSrc,
            preprocessing: preprocessing ?? undefined,
          };
      const response = await analyzeImage(payload);
      setAnalysis(response.analysis);
      setSavedToHistory(response.saved);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : "Failed to analyze image. Please try again."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReset = () => {
    stopCamera();
    setPreviewSrc(null);
    setSelectedSampleKey(null);
    setSourceLabel("");
    setPreprocessing(null);
    setPreprocessingError(null);
    setAnalysis(null);
    setAnalysisError(null);
    setSavedToHistory(false);
    setPreprocessView("original");
  };

  const activePreviewImage =
    preprocessView === "resized" && preprocessing
      ? preprocessing.resizedDataUrl
      : preprocessView === "edges" && preprocessing
      ? preprocessing.edgeMapDataUrl
      : previewSrc;

  const resultPalette = analysis ? getFreshnessColor(analysis.freshness) : null;

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold text-[#122119] tracking-tight">
            Freshness Scanner
          </h1>
          <p className="text-sm sm:text-base text-[#43574c] max-w-2xl">
            Capture or upload a produce photo to inspect OpenCV-equivalent preprocessing
            and run real-time classification into Fresh, Moderately Fresh, or Spoiled.
          </p>
        </div>
        {previewSrc && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#43574c] hover:text-[#122119] border border-[#dce6e0] rounded-lg bg-white transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Clear Image
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Input & Preprocessing */}
        <div className="lg:col-span-6 space-y-6">
          {/* Input source selector */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#f7faf8] border border-[#dce6e0] rounded-lg">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setActiveTab("upload");
              }}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === "upload"
                  ? "bg-white text-[#122119] shadow-xs"
                  : "text-[#43574c] hover:text-[#122119]"
              }`}
            >
              Upload Image
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("camera")}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === "camera"
                  ? "bg-white text-[#122119] shadow-xs"
                  : "text-[#43574c] hover:text-[#122119]"
              }`}
            >
              Use Camera
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setActiveTab("samples");
              }}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === "samples"
                  ? "bg-white text-[#122119] shadow-xs"
                  : "text-[#43574c] hover:text-[#122119]"
              }`}
            >
              Sample Images
            </button>
          </div>

          {/* Upload Tab */}
          {activeTab === "upload" && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`border border-dashed rounded-xl p-8 text-center transition-colors ${
                dragActive
                  ? "border-[#15803d] bg-[#ecfdf3]"
                  : "border-[#c4d4cb] bg-[#f7faf8] hover:border-[#15803d]/60"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
              <Upload className="w-8 h-8 text-[#15803d] mx-auto mb-3" />
              <h2 className="text-base font-semibold text-[#122119]">
                Drop a fruit or vegetable photo here
              </h2>
              <p className="text-sm text-[#64786d] mt-1 mb-5">
                Supports JPG, JPEG, PNG, and WEBP up to 6 MB.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
              >
                Choose File
              </button>
            </div>
          )}

          {/* Camera Tab */}
          {activeTab === "camera" && (
            <div className="border border-[#dce6e0] rounded-xl bg-[#f7faf8] p-5 space-y-4">
              {cameraActive ? (
                <div className="space-y-4">
                  <div className="rounded-lg overflow-hidden bg-black aspect-[4/3] border border-[#dce6e0]">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={captureFrame}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
                    >
                      <Camera className="w-4 h-4" />
                      Capture Photo
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="py-2.5 px-4 text-sm font-medium text-[#43574c] bg-white border border-[#dce6e0] rounded-lg hover:text-[#122119] transition-colors"
                    >
                      Stop Camera
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 space-y-3">
                  <Camera className="w-8 h-8 text-[#15803d] mx-auto" />
                  <h2 className="text-base font-semibold text-[#122119]">
                    Live Camera Capture
                  </h2>
                  <p className="text-sm text-[#64786d] max-w-sm mx-auto">
                    Position the fruit or vegetable in bright, even light and capture a
                    single centered frame.
                  </p>
                  {cameraError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 text-left">
                      {cameraError}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
                  >
                    Enable Camera
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Samples Tab */}
          {activeTab === "samples" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {SAMPLE_PRODUCE.map((sample) => {
                const selected = selectedSampleKey === sample.key;
                return (
                  <button
                    key={sample.key}
                    type="button"
                    onClick={() =>
                      void loadPreviewAndPreprocess(sample.imagePath, sample.name, sample.key)
                    }
                    className={`text-left rounded-xl overflow-hidden border transition-colors bg-white ${
                      selected
                        ? "border-[#15803d] ring-2 ring-[#15803d]/20"
                        : "border-[#dce6e0] hover:border-[#15803d]/60"
                    }`}
                  >
                    <div className="aspect-[4/3] bg-[#eff5f1] overflow-hidden">
                      <ProduceImage
                        src={sample.imagePath}
                        alt={sample.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3">
                      <div className="text-sm font-semibold text-[#122119] leading-snug">
                        {sample.name}
                      </div>
                      <div className="text-xs text-[#64786d] mt-0.5">
                        {sample.expectedNote}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Image Preview + Preprocessing Module */}
          {previewSrc && (
            <div className="bg-white border border-[#dce6e0] rounded-xl overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#dce6e0]">
                <div className="text-sm font-semibold text-[#122119] truncate max-w-[240px]">
                  {sourceLabel || "Selected Image"}
                </div>
                <div className="flex items-center gap-1 p-0.5 bg-[#f7faf8] border border-[#dce6e0] rounded-md">
                  {(
                    [
                      { id: "original", label: "Original" },
                      { id: "resized", label: "224×224" },
                      { id: "edges", label: "Edge Map" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      disabled={mode.id !== "original" && !preprocessing}
                      onClick={() => setPreprocessView(mode.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        preprocessView === mode.id
                          ? "bg-white text-[#122119] shadow-xs"
                          : "text-[#43574c] hover:text-[#122119]"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="aspect-[4/3] bg-[#f7faf8] flex items-center justify-center overflow-hidden">
                {activePreviewImage && (
                  <img
                    src={activePreviewImage}
                    alt={`Preview (${preprocessView})`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>

              {preprocessingError && (
                <div className="px-5 py-3 text-xs text-red-700 bg-red-50 border-t border-red-200">
                  {preprocessingError}
                </div>
              )}

              {preprocessing && (
                <div className="px-5 py-4 border-t border-[#dce6e0] bg-[#f7faf8] space-y-3">
                  <div className="text-xs font-semibold text-[#122119]">
                    Preprocessing Diagnostics ({preprocessing.originalWidth}×{preprocessing.originalHeight} px → {preprocessing.targetSize})
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                    <div>
                      <div className="text-[#64786d] font-sans">Mean RGB</div>
                      <div className="text-[#122119] font-medium mt-0.5">
                        {preprocessing.meanR} / {preprocessing.meanG} / {preprocessing.meanB}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64786d] font-sans">Saturation</div>
                      <div className="text-[#122119] font-medium mt-0.5">
                        {(preprocessing.meanSaturation * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64786d] font-sans">Edge Density</div>
                      <div className="text-[#122119] font-medium mt-0.5">
                        {(preprocessing.edgeDensity * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64786d] font-sans">Dark Ratio</div>
                      <div className="text-[#122119] font-medium mt-0.5">
                        {(preprocessing.darkSpotRatio * 100).toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-5 border-t border-[#dce6e0]">
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => void handleAnalyze()}
                  className="w-full h-12 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] disabled:opacity-65 rounded-lg transition-colors"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing Freshness...
                    </>
                  ) : (
                    <>
                      <ScanLine className="w-4 h-4" />
                      Analyze Freshness
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Classification Results */}
        <div className="lg:col-span-6">
          {analysisError && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {analysisError}
            </div>
          )}

          {!analysis && !analyzing && (
            <div className="bg-[#f7faf8] border border-[#dce6e0] rounded-xl p-10 text-center space-y-3 min-h-[360px] flex flex-col items-center justify-center">
              <ScanLine className="w-9 h-9 text-[#15803d]/70" />
              <h2 className="text-lg font-semibold text-[#122119]">
                Ready for freshness inspection
              </h2>
              <p className="text-sm text-[#43574c] max-w-sm leading-relaxed">
                {previewSrc
                  ? "Review the preprocessed 224×224 frame and edge map on the left, then click Analyze Freshness."
                  : "Upload a photo, enable your camera, or pick one of the three reference produce samples to begin."}
              </p>
            </div>
          )}

          {analyzing && (
            <div className="bg-white border border-[#dce6e0] rounded-xl p-12 text-center space-y-4 min-h-[360px] flex flex-col items-center justify-center">
              <Loader2 className="w-9 h-9 text-[#15803d] animate-spin" />
              <h2 className="text-lg font-semibold text-[#122119]">
                Inspecting visual quality features
              </h2>
              <p className="text-sm text-[#43574c] max-w-xs">
                Evaluating color vibrancy, skin texture, bruising, and spoilage indicators.
              </p>
            </div>
          )}

          {analysis && resultPalette && (
            <div className="bg-white border border-[#dce6e0] rounded-xl overflow-hidden animate-fade-in">
              {/* Header outcome */}
              <div className={`p-6 border-b ${resultPalette.surface} ${resultPalette.border}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#43574c] mb-1">
                      {analysis.category} · Predicted Freshness
                    </div>
                    <FreshnessStatus status={analysis.freshness} size="lg" />
                    <h2 className="text-xl font-bold text-[#122119] mt-2">
                      {analysis.item_name}
                    </h2>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-[#43574c]">Confidence</div>
                    <div className="text-3xl font-bold font-mono tabular-nums text-[#122119]">
                      {analysis.confidence.toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="h-2.5 rounded-full bg-white/85 overflow-hidden border border-black/5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${resultPalette.bar}`}
                      style={{ width: `${Math.min(100, Math.max(0, analysis.confidence))}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[#122119]">Inspection Summary</h3>
                  <p className="text-sm text-[#43574c] leading-relaxed">{analysis.summary}</p>
                </div>

                {/* Feature Breakdown Metrics */}
                <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#dce6e0]">
                  <div>
                    <div className="text-xs text-[#64786d]">Color Vibrancy</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#122119] mt-0.5">
                      {Math.round(analysis.color_score)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64786d]">Surface Texture</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#122119] mt-0.5">
                      {Math.round(analysis.texture_score)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64786d]">Cleanliness</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#122119] mt-0.5">
                      {Math.round(analysis.defect_score)}%
                    </div>
                  </div>
                </div>

                {/* Observed Visual Cues */}
                {analysis.visual_cues && analysis.visual_cues.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-[#122119]">Observed Visual Features</h3>
                    <ul className="space-y-2.5">
                      {analysis.visual_cues.map((cue, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-[#43574c]">
                          {cue.impact === "positive" && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                          )}
                          {cue.impact === "caution" && (
                            <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
                          )}
                          {cue.impact === "negative" && (
                            <XCircle className="w-4 h-4 text-red-700 mt-0.5 shrink-0" />
                          )}
                          <span>
                            <strong className="font-semibold text-[#122119]">{cue.feature}:</strong>{" "}
                            {cue.observation}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Guidance */}
                <div className="p-4 rounded-lg bg-[#f7faf8] border border-[#dce6e0] space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#122119]">Storage & Handling Guidance</span>
                    <span className="text-[#43574c]">Shelf life: {analysis.shelf_life_estimate}</span>
                  </div>
                  <p className="text-sm text-[#43574c] leading-relaxed">
                    {analysis.storage_guidance}
                  </p>
                </div>

                {/* Persistence confirmation */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs border-t border-[#dce6e0]">
                  {savedToHistory ? (
                    <>
                      <span className="text-emerald-800 font-medium inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Saved to your SQLite prediction history
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate("history")}
                        className="font-semibold text-[#15803d] hover:underline"
                      >
                        View History
                      </button>
                    </>
                  ) : user ? (
                    <span className="text-[#64786d]">
                      Non-produce images are excluded from prediction statistics.
                    </span>
                  ) : (
                    <>
                      <span className="text-[#43574c]">
                        Sign in to automatically store predictions in your account.
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenAuth("login")}
                        className="font-semibold text-[#15803d] hover:underline"
                      >
                        Sign In to Save
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
