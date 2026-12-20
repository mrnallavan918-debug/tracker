import { useEffect, useState } from "react";
import { Loader2, Search, Trash2 } from "lucide-react";
import { FreshnessStatus } from "../components/FreshnessBadge.tsx";
import { PredictionDetailModal } from "../components/PredictionDetailModal.tsx";
import { ProduceImage } from "../components/ProduceImage.tsx";
import { fetchPredictions, removePrediction } from "../lib/api.ts";
import { formatShortDate } from "../lib/preprocess.ts";
import type { PageRoute, PredictionRecord, UserProfile } from "../types.ts";

interface HistoryPageProps {
  user: UserProfile | null;
  onOpenAuth: (mode: "login" | "register") => void;
  onNavigate: (page: PageRoute) => void;
}

const FILTER_OPTIONS = ["All", "Fresh", "Moderately Fresh", "Spoiled"] as const;

export function HistoryPage({ user, onOpenAuth, onNavigate }: HistoryPageProps) {
  const [filter, setFilter] = useState<(typeof FILTER_OPTIONS)[number]>("All");
  const [search, setSearch] = useState("");
  const [records, setRecords] = useState<PredictionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<PredictionRecord | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadRecords = async (activeFilter: string, activeSearch: string) => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPredictions(activeFilter, activeSearch);
      setRecords(data.predictions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load prediction history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    const handle = window.setTimeout(() => {
      void loadRecords(filter, search);
    }, 180);
    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.user_id, filter, search]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await removePrediction(id);
      setRecords((prev) => prev.filter((r) => r.prediction_id !== id));
      if (selectedRecord?.prediction_id === id) {
        setSelectedRecord(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete record.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!user) {
    return (
      <div className="max-w-[1200px] mx-auto px-6 py-16 animate-fade-in">
        <div className="max-w-xl mx-auto bg-[#f7faf8] border border-[#dce6e0] rounded-xl p-10 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#122119]">Prediction History</h1>
          <p className="text-sm text-[#43574c] leading-relaxed">
            Sign in to view, filter, inspect, and manage your saved fruit and vegetable
            predictions from the SQLite database.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth("register")}
              className="px-5 py-2.5 text-sm font-medium text-[#122119] border border-[#dce6e0] bg-white rounded-lg hover:border-[#c4d4cb] transition-colors"
            >
              Register
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-[#122119] tracking-tight">
            Prediction History
          </h1>
          <p className="text-sm text-[#43574c]">
            Browse all previously inspected fruits and vegetables saved under your account.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("scanner")}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Scan New Item
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#f7faf8] border border-[#dce6e0] rounded-lg w-fit">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === option
                  ? "bg-white text-[#122119] shadow-xs"
                  : "text-[#43574c] hover:text-[#122119]"
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#64786d] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search food item or category..."
            className="w-full h-10 pl-10 pr-4 text-sm text-[#122119] bg-white border border-[#dce6e0] rounded-lg focus:border-[#15803d] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#43574c]">
          <Loader2 className="w-4 h-4 animate-spin text-[#15803d]" />
          Loading prediction records...
        </div>
      ) : records.length === 0 ? (
        <div className="bg-[#f7faf8] border border-[#dce6e0] rounded-xl p-12 text-center space-y-3">
          <h2 className="text-base font-semibold text-[#122119]">No matching records found</h2>
          <p className="text-sm text-[#43574c]">
            {search || filter !== "All"
              ? "Try clearing your search or switching the freshness filter."
              : "Scan a fruit or vegetable to add your first prediction record."}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#dce6e0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f7faf8] border-b border-[#dce6e0] text-xs font-medium text-[#64786d]">
                  <th className="py-3.5 px-6">Food Item</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Result</th>
                  <th className="py-3.5 px-4 text-right">Confidence</th>
                  <th className="py-3.5 px-4 text-right">Date & Time</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dce6e0] text-sm">
                {records.map((record) => (
                  <tr
                    key={record.prediction_id}
                    className="hover:bg-[#f7faf8] transition-colors"
                  >
                    <td
                      onClick={() => setSelectedRecord(record)}
                      className="py-3.5 px-6 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#dce6e0] shrink-0 bg-[#eff5f1]">
                          <ProduceImage
                            src={record.image_path}
                            alt={record.item_name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-medium text-[#122119]">{record.item_name}</div>
                          <div className="text-xs text-[#64786d] font-mono tabular-nums">
                            #{record.prediction_id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td
                      onClick={() => setSelectedRecord(record)}
                      className="py-3.5 px-4 text-[#43574c] cursor-pointer"
                    >
                      {record.category}
                    </td>
                    <td
                      onClick={() => setSelectedRecord(record)}
                      className="py-3.5 px-4 cursor-pointer"
                    >
                      <FreshnessStatus status={record.result} />
                    </td>
                    <td
                      onClick={() => setSelectedRecord(record)}
                      className="py-3.5 px-4 text-right font-mono tabular-nums text-[#122119] cursor-pointer"
                    >
                      {record.confidence.toFixed(1)}%
                    </td>
                    <td
                      onClick={() => setSelectedRecord(record)}
                      className="py-3.5 px-4 text-right text-xs font-mono tabular-nums text-[#64786d] whitespace-nowrap cursor-pointer"
                    >
                      {formatShortDate(record.date_time)}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        disabled={deletingId === record.prediction_id}
                        onClick={() => void handleDelete(record.prediction_id)}
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#64786d] hover:text-red-700 hover:bg-red-50 transition-colors"
                        aria-label={`Delete prediction ${record.prediction_id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedRecord && (
        <PredictionDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
          onDelete={(id) => void handleDelete(id)}
          deleting={deletingId === selectedRecord.prediction_id}
        />
      )}
    </div>
  );
}
