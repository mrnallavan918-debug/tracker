import { CheckCircle2, AlertTriangle, XCircle, X, Trash2 } from "lucide-react";
import { FreshnessStatus, getFreshnessColor } from "./FreshnessBadge.tsx";
import { ProduceImage } from "./ProduceImage.tsx";
import { formatShortDate, parsePreprocessing, parseVisualCues } from "../lib/preprocess.ts";
import type { PredictionRecord, VisualCue } from "../types.ts";

interface PredictionDetailModalProps {
  record: PredictionRecord;
  onClose: () => void;
  onDelete?: (id: number) => void;
  deleting?: boolean;
}

export function PredictionDetailModal({
  record,
  onClose,
  onDelete,
  deleting = false,
}: PredictionDetailModalProps) {
  const cues: VisualCue[] = parseVisualCues(record.visual_cues_json);
  const prep = parsePreprocessing(record.preprocessing_json);
  const palette = getFreshnessColor(record.result);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#122119]/45 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border border-[#dce6e0] rounded-xl shadow-xl my-8 overflow-hidden animate-fade-in">
        <div className="flex items-start justify-between gap-4 p-6 border-b border-[#dce6e0]">
          <div>
            <div className="text-xs text-[#64786d] font-mono tabular-nums mb-1">
              Record #{record.prediction_id} · Item #{record.item_id} · {formatShortDate(record.date_time)}
            </div>
            <h2 id="detail-modal-title" className="text-xl font-bold text-[#122119]">
              {record.item_name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#64786d] hover:text-[#122119] hover:bg-[#f7faf8] shrink-0"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
            <div className="rounded-lg overflow-hidden border border-[#dce6e0] bg-[#f7faf8] aspect-[4/3]">
              <ProduceImage
                src={record.image_path}
                alt={record.item_name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className={`rounded-lg border p-5 flex flex-col justify-between ${palette.surface} ${palette.border}`}>
              <div>
                <div className="text-xs text-[#64786d] mb-1">Predicted Freshness</div>
                <FreshnessStatus status={record.result} size="lg" />
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-[#43574c] mb-1.5">
                    <span>Model Confidence</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {record.confidence.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/80 overflow-hidden border border-[#dce6e0]/70">
                    <div
                      className={`h-full rounded-full ${palette.bar}`}
                      style={{ width: `${Math.min(100, Math.max(0, record.confidence))}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="pt-4 mt-4 border-t border-black/5 space-y-1 text-xs text-[#43574c]">
                <div>Category: <span className="font-semibold text-[#122119]">{record.category}</span></div>
                <div>Estimated Shelf Life: <span className="font-semibold text-[#122119]">{record.shelf_life_estimate}</span></div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#122119]">Inspection Summary</h3>
            <p className="text-sm text-[#43574c] leading-relaxed">{record.summary}</p>
          </div>

          <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#dce6e0]">
            <div>
              <div className="text-xs text-[#64786d]">Color Vibrancy</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#122119] mt-0.5">
                {Math.round(record.color_score)}/100
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64786d]">Surface Texture</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#122119] mt-0.5">
                {Math.round(record.texture_score)}/100
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64786d]">Surface Cleanliness</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#122119] mt-0.5">
                {Math.round(record.defect_score)}/100
              </div>
            </div>
          </div>

          {cues.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-[#122119]">Observed Visual Features</h3>
              <ul className="space-y-2">
                {cues.map((cue, idx) => (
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

          <div className="p-4 rounded-lg bg-[#f7faf8] border border-[#dce6e0] space-y-1">
            <div className="text-xs font-semibold text-[#122119]">Storage & Handling Guidance</div>
            <p className="text-sm text-[#43574c] leading-relaxed">{record.storage_guidance}</p>
          </div>

          {typeof prep.meanR === "number" && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#122119]">Saved Preprocessing Metrics (224 × 224 px)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums text-[#43574c]">
                <div>Mean RGB: <span className="text-[#122119]">{prep.meanR} / {prep.meanG} / {prep.meanB}</span></div>
                <div>Brightness: <span className="text-[#122119]">{prep.meanBrightness}</span></div>
                <div>Edge Density: <span className="text-[#122119]">{prep.edgeDensity}</span></div>
                <div>Dark Spots: <span className="text-[#122119]">{prep.darkSpotRatio}</span></div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 px-6 py-4 border-t border-[#dce6e0] bg-[#f7faf8]">
          {onDelete ? (
            <button
              type="button"
              disabled={deleting}
              onClick={() => onDelete(record.prediction_id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              {deleting ? "Deleting..." : "Delete Record"}
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
