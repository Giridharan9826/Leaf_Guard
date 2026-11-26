"use client";

import { motion } from "framer-motion";
import type { Severity } from "@/lib/types";

const LABELS: Record<Severity, string> = {
  none: "None",
  low: "Low",
  moderate: "Moderate",
  high: "High",
  severe: "Severe",
  unknown: "Unknown",
};

export default function SeverityMeter({ severity, score }: { severity: Severity; score: number }) {
  const pos = Math.min(100, Math.max(0, score));
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-white/60">Disease severity</span>
        <span className="font-semibold text-white">
          {LABELS[severity]} {severity !== "unknown" && <span className="text-white/50">· {pos}/100</span>}
        </span>
      </div>
      <div className="relative h-3 rounded-full bg-gradient-to-r from-emerald-500 via-yellow-400 via-60% to-red-500">
        {severity !== "unknown" && (
          <motion.div
            initial={{ left: "0%" }}
            animate={{ left: `${pos}%` }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-forest-950 bg-white shadow-[0_0_14px_rgba(255,255,255,0.7)]"
          />
        )}
      </div>
      <div className="mt-2 flex justify-between text-[11px] uppercase tracking-wider text-white/40">
        <span>Healthy</span>
        <span>Moderate</span>
        <span>Severe</span>
      </div>
    </div>
  );
}
