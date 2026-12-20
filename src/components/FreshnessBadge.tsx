import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import type { FreshnessLabel } from "../types.ts";

interface FreshnessStatusProps {
  status: FreshnessLabel | "Unknown";
  size?: "sm" | "lg";
}

export function FreshnessStatus({ status, size = "sm" }: FreshnessStatusProps) {
  const isLarge = size === "lg";

  if (status === "Fresh") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold text-emerald-800 whitespace-nowrap shrink-0 ${
          isLarge ? "text-2xl tracking-tight" : "text-xs"
        }`}
      >
        <CheckCircle2 className={isLarge ? "w-6 h-6 text-emerald-700" : "w-3.5 h-3.5 text-emerald-700"} />
        Fresh
      </span>
    );
  }

  if (status === "Moderately Fresh") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold text-amber-800 whitespace-nowrap shrink-0 ${
          isLarge ? "text-2xl tracking-tight" : "text-xs"
        }`}
      >
        <AlertTriangle className={isLarge ? "w-6 h-6 text-amber-700" : "w-3.5 h-3.5 text-amber-700"} />
        Moderately Fresh
      </span>
    );
  }

  if (status === "Spoiled") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold text-red-800 whitespace-nowrap shrink-0 ${
          isLarge ? "text-2xl tracking-tight" : "text-xs"
        }`}
      >
        <XCircle className={isLarge ? "w-6 h-6 text-red-700" : "w-3.5 h-3.5 text-red-700"} />
        Spoiled
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold text-[#43574c] whitespace-nowrap shrink-0 ${
        isLarge ? "text-2xl tracking-tight" : "text-xs"
      }`}
    >
      <HelpCircle className={isLarge ? "w-6 h-6 text-[#64786d]" : "w-3.5 h-3.5 text-[#64786d]"} />
      Not Produce
    </span>
  );
}

export function getFreshnessColor(status: FreshnessLabel | "Unknown"): {
  bar: string;
  surface: string;
  border: string;
  text: string;
} {
  switch (status) {
    case "Fresh":
      return {
        bar: "bg-emerald-700",
        surface: "bg-emerald-50/70",
        border: "border-emerald-200",
        text: "text-emerald-800",
      };
    case "Moderately Fresh":
      return {
        bar: "bg-amber-600",
        surface: "bg-amber-50/70",
        border: "border-amber-200",
        text: "text-amber-800",
      };
    case "Spoiled":
      return {
        bar: "bg-red-700",
        surface: "bg-red-50/70",
        border: "border-red-200",
        text: "text-red-800",
      };
    default:
      return {
        bar: "bg-[#64786d]",
        surface: "bg-[#f7faf8]",
        border: "border-[#dce6e0]",
        text: "text-[#43574c]",
      };
  }
}
