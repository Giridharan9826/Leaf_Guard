"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";

const ScanScene = dynamic(() => import("./three/ScanScene"), { ssr: false });

const MESSAGES = ["Securely sending your image…", "AI is examining the leaf…", "Looking for visible symptoms…", "Preparing recommendations…"];

export default function LoadingOverlay({ onCancel }: { onCancel: () => void }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setI((n) => Math.min(n + 1, MESSAGES.length - 1)), 3500);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearInterval(id);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onCancel]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] grid place-items-center bg-forest-950/85 p-5 backdrop-blur-md"
      role="alertdialog"
      aria-live="polite"
      aria-label="Analyzing leaf"
    >
      <div className="glass-strong w-full max-w-md rounded-3xl p-6 text-center">
        <div className="mx-auto h-64 w-full sm:h-72">
          <ScanScene />
        </div>
        <h3 className="mt-2 font-display text-xl font-semibold text-white">Analyzing your leaf</h3>
        <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-2 min-h-6 text-sm text-emerald-200/80">
          {MESSAGES[i]}
        </motion.p>
        <div className="relative mx-auto mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
          <div className="absolute inset-y-0 w-1/2 animate-[shimmer_1.6s_infinite] rounded-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent" style={{ left: "-50%" }} />
        </div>
        <button onClick={onCancel} className="btn-ghost mt-6 !px-5 !py-2 text-sm">
          Cancel
        </button>
      </div>
    </motion.div>
  );
}
