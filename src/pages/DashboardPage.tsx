import { useEffect, useState } from "react";
import { ArrowRight, Loader2, ScanLine } from "lucide-react";
import { FreshnessStatus } from "../components/FreshnessBadge.tsx";
import { PredictionDetailModal } from "../components/PredictionDetailModal.tsx";
import { ProduceImage } from "../components/ProduceImage.tsx";
import { fetchDashboardStats, removePrediction } from "../lib/api.ts";
import { formatShortDate } from "../lib/preprocess.ts";
import type { DashboardStats, PageRoute, PredictionRecord, UserProfile } from "../types.ts";

interface DashboardPageProps {
  user: UserProfile | null;
  onOpenAuth: (mode: "login" | "register") => void;
  onNavigate: (page: PageRoute) => void;
}

export function DashboardPage({ user, onOpenAuth, onNavigate }: DashboardPageProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<PredictionRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadStats = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load dashboard metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.user_id]);

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      await removePrediction(id);
      setSelectedRecord(null);
      await loadStats();
    } finally {
      setDeleting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-[1200px] mx-auto px-6 py-16 animate-fade-in">
        <div className="max-w-xl mx-auto bg-[#f7faf8] border border-[#dce6e0] rounded-xl p-10 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#122119]">Personal Freshness Dashboard</h1>
          <p className="text-sm text-[#43574c] leading-relaxed">
            Sign in or create an account to track total analyzed produce items, freshness
            distribution charts, and recent prediction records persisted in SQLite.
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

  const total = stats?.total ?? 0;
  const freshPct = total > 0 ? ((stats!.fresh / total) * 100) : 0;
  const modPct = total > 0 ? ((stats!.moderatelyFresh / total) * 100) : 0;
  const spoilPct = total > 0 ? ((stats!.spoiled / total) * 100) : 0;

  // Donut SVG geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const freshLen = (freshPct / 100) * circumference;
  const modLen = (modPct / 100) * circumference;
  const spoilLen = (spoilPct / 100) * circumference;

  const maxDailyTotal = Math.max(
    1,
    ...(stats?.daily ?? []).map((d) => d.fresh + d.moderate + d.spoiled)
  );

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 lg:py-14 space-y-10 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-[#122119] tracking-tight">
            Welcome back, {user.name.split(/\s+/)[0]}
          </h1>
          <p className="text-sm text-[#43574c]">
            {user.role}{user.organization ? ` · ${user.organization}` : ""} · Freshness analytics summary
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("scanner")}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <ScanLine className="w-4 h-4" />
          Scan New Item
        </button>
      </div>

      {loading && (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-[#43574c]">
          <Loader2 className="w-4 h-4 animate-spin text-[#15803d]" />
          Loading dashboard metrics...
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {!loading && stats && (
        <>
          {/* 4-Column KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#dce6e0] rounded-xl p-5">
              <div className="text-xs text-[#64786d]">Total Analyzed</div>
              <div className="text-3xl font-bold font-mono tabular-nums text-[#122119] mt-1.5">
                {stats.total}
              </div>
              <div className="text-xs text-[#64786d] mt-1 font-mono tabular-nums">
                Avg conf. {stats.avgConfidence.toFixed(1)}%
              </div>
            </div>
            <div className="bg-white border border-[#dce6e0] rounded-xl p-5">
              <div className="text-xs text-emerald-800">Fresh</div>
              <div className="text-3xl font-bold font-mono tabular-nums text-emerald-800 mt-1.5">
                {stats.fresh}
              </div>
              <div className="text-xs text-[#64786d] mt-1 font-mono tabular-nums">
                {freshPct.toFixed(0)}% of scans
              </div>
            </div>
            <div className="bg-white border border-[#dce6e0] rounded-xl p-5">
              <div className="text-xs text-amber-800">Moderately Fresh</div>
              <div className="text-3xl font-bold font-mono tabular-nums text-amber-800 mt-1.5">
                {stats.moderatelyFresh}
              </div>
              <div className="text-xs text-[#64786d] mt-1 font-mono tabular-nums">
                {modPct.toFixed(0)}% of scans
              </div>
            </div>
            <div className="bg-white border border-[#dce6e0] rounded-xl p-5">
              <div className="text-xs text-red-800">Spoiled</div>
              <div className="text-3xl font-bold font-mono tabular-nums text-red-800 mt-1.5">
                {stats.spoiled}
              </div>
              <div className="text-xs text-[#64786d] mt-1 font-mono tabular-nums">
                {spoilPct.toFixed(0)}% of scans
              </div>
            </div>
          </div>

          {stats.total === 0 ? (
            <div className="bg-[#f7faf8] border border-[#dce6e0] rounded-xl p-12 text-center space-y-4">
              <h2 className="text-lg font-semibold text-[#122119]">No scans recorded yet</h2>
              <p className="text-sm text-[#43574c] max-w-md mx-auto">
                Run your first fruit or vegetable inspection in the scanner. Every result
                will appear here with distribution charts and storage guidance.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("scanner")}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg transition-colors"
              >
                Scan First Item
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {/* Visual Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Donut Distribution */}
                <div className="lg:col-span-5 bg-white border border-[#dce6e0] rounded-xl p-6 space-y-5">
                  <h2 className="text-base font-semibold text-[#122119]">
                    Freshness Distribution
                  </h2>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="relative w-40 h-40 shrink-0">
                      <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                        <circle
                          cx="70"
                          cy="70"
                          r={radius}
                          fill="none"
                          stroke="#eff5f1"
                          strokeWidth="16"
                        />
                        {freshLen > 0 && (
                          <circle
                            cx="70"
                            cy="70"
                            r={radius}
                            fill="none"
                            stroke="#15803d"
                            strokeWidth="16"
                            strokeDasharray={`${freshLen} ${circumference}`}
                            strokeDashoffset={0}
                          />
                        )}
                        {modLen > 0 && (
                          <circle
                            cx="70"
                            cy="70"
                            r={radius}
                            fill="none"
                            stroke="#d97706"
                            strokeWidth="16"
                            strokeDasharray={`${modLen} ${circumference}`}
                            strokeDashoffset={-freshLen}
                          />
                        )}
                        {spoilLen > 0 && (
                          <circle
                            cx="70"
                            cy="70"
                            r={radius}
                            fill="none"
                            stroke="#b91c1c"
                            strokeWidth="16"
                            strokeDasharray={`${spoilLen} ${circumference}`}
                            strokeDashoffset={-(freshLen + modLen)}
                          />
                        )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold font-mono tabular-nums text-[#122119]">
                          {stats.total}
                        </span>
                        <span className="text-xs text-[#64786d]">Total</span>
                      </div>
                    </div>

                    <div className="space-y-3 w-full">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-[#122119]">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[#15803d]" />
                          Fresh
                        </span>
                        <span className="font-mono tabular-nums text-[#43574c]">
                          {stats.fresh} ({freshPct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-[#122119]">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[#d97706]" />
                          Moderately Fresh
                        </span>
                        <span className="font-mono tabular-nums text-[#43574c]">
                          {stats.moderatelyFresh} ({modPct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-[#122119]">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[#b91c1c]" />
                          Spoiled
                        </span>
                        <span className="font-mono tabular-nums text-[#43574c]">
                          {stats.spoiled} ({spoilPct.toFixed(0)}%)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Daily Activity Stacked Bars */}
                <div className="lg:col-span-7 bg-white border border-[#dce6e0] rounded-xl p-6 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-base font-semibold text-[#122119]">
                      Daily Inspection Volume
                    </h2>
                    <span className="text-xs text-[#64786d]">Recent active days</span>
                  </div>

                  <div className="h-44 flex items-end gap-4 pt-4 border-b border-[#dce6e0]">
                    {stats.daily.map((day) => {
                      const dayTotal = day.fresh + day.moderate + day.spoiled;
                      const heightPct = (dayTotal / maxDailyTotal) * 100;
                      const freshH = dayTotal > 0 ? (day.fresh / dayTotal) * 100 : 0;
                      const modH = dayTotal > 0 ? (day.moderate / dayTotal) * 100 : 0;
                      const spoilH = dayTotal > 0 ? (day.spoiled / dayTotal) * 100 : 0;
                      return (
                        <div key={day.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-xs font-mono tabular-nums text-[#64786d]">
                            {dayTotal}
                          </span>
                          <div
                            className="w-full max-w-[44px] rounded-t overflow-hidden flex flex-col-reverse bg-[#eff5f1]"
                            style={{ height: `${Math.max(12, heightPct)}%` }}
                          >
                            {freshH > 0 && (
                              <div className="bg-[#15803d]" style={{ height: `${freshH}%` }} />
                            )}
                            {modH > 0 && (
                              <div className="bg-[#d97706]" style={{ height: `${modH}%` }} />
                            )}
                            {spoilH > 0 && (
                              <div className="bg-[#b91c1c]" style={{ height: `${spoilH}%` }} />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-4">
                    {stats.daily.map((day) => (
                      <div key={day.day} className="flex-1 text-center text-xs font-mono tabular-nums text-[#64786d]">
                        {day.day.slice(5)}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Prediction History */}
              <div className="bg-white border border-[#dce6e0] rounded-xl overflow-hidden">
                <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#dce6e0]">
                  <h2 className="text-base font-semibold text-[#122119]">
                    Recent Predictions
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate("history")}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#15803d] hover:underline whitespace-nowrap shrink-0"
                  >
                    View all records
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f7faf8] border-b border-[#dce6e0] text-xs font-medium text-[#64786d]">
                        <th className="py-3 px-6">Food Item</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Classification</th>
                        <th className="py-3 px-4 text-right">Confidence</th>
                        <th className="py-3 px-6 text-right">Date & Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dce6e0] text-sm">
                      {stats.recent.map((item) => (
                        <tr
                          key={item.prediction_id}
                          onClick={() => setSelectedRecord(item)}
                          className="hover:bg-[#f7faf8] cursor-pointer transition-colors"
                        >
                          <td className="py-3 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#dce6e0] shrink-0 bg-[#eff5f1]">
                                <ProduceImage
                                  src={item.image_path}
                                  alt={item.item_name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <span className="font-medium text-[#122119]">
                                {item.item_name}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#43574c]">{item.category}</td>
                          <td className="py-3 px-4">
                            <FreshnessStatus status={item.result} />
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#122119]">
                            {item.confidence.toFixed(1)}%
                          </td>
                          <td className="py-3 px-6 text-right text-xs font-mono tabular-nums text-[#64786d] whitespace-nowrap">
                            {formatShortDate(item.date_time)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {selectedRecord && (
        <PredictionDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
          onDelete={(id) => void handleDelete(id)}
          deleting={deleting}
        />
      )}
    </div>
  );
}
