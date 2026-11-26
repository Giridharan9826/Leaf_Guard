"use client";

import { useEffect, useState } from "react";
import { animate, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Download, FlaskConical, HelpCircle, ListChecks, RotateCcw, ShieldCheck, Stethoscope, Bug } from "lucide-react";
import type { AnalysisResult } from "@/lib/types";
import SeverityMeter from "./SeverityMeter";

interface Props {
  result: AnalysisResult;
  image?: string;
  onDownload?: () => Promise<void> | void;
  onReset?: () => void;
  resetLabel?: string;
}

function Gauge({ value }: { value: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const c = animate(0, value, { duration: 1.4, ease: "easeOut", onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [value]);
  const tone = value >= 75 ? "#34d399" : value >= 50 ? "#facc15" : "#fb923c";
  return (
    <div className="relative h-32 w-32 shrink-0" role="img" aria-label={`AI confidence ${value} percent`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
        <motion.circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke={tone}
          strokeWidth="10"
          strokeLinecap="round"
          initial={{ pathLength: 0 } as any}
          animate={{ pathLength: value / 100 } as any}
          transition={{ duration: 1.4, ease: "easeOut" }}
          style={{ filter: `drop-shadow(0 0 6px ${tone})` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-display text-3xl font-semibold text-white">{n}%</div>
          <div className="text-[10px] uppercase tracking-widest text-white/50">confidence</div>
        </div>
      </div>
    </div>
  );
}

function ListCard({ title, icon: Icon, items, delay }: { title: string; icon: typeof ListChecks; items: string[]; delay: number }) {
  if (!items.length) return null;
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay, duration: 0.5 }} className="glass rounded-2xl p-6">
      <h4 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-white">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
          <Icon className="h-4 w-4" />
        </span>
        {title}
      </h4>
      <ul className="space-y-2.5 text-sm leading-relaxed text-white/75">
        {items.map((t, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

export default function ResultsDashboard({ result, image, onDownload, onReset, resetLabel = "Analyze another leaf" }: Props) {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    if (!onDownload) return;
    setBusy(true);
    try {
      await onDownload();
    } finally {
      setBusy(false);
    }
  };

  const actions = (
    <div className="flex flex-wrap gap-3">
      {onDownload && (
        <button onClick={download} disabled={busy} className="btn-primary !py-2.5 text-sm">
          <Download className="h-4 w-4" /> {busy ? "Preparing PDF…" : "Download PDF report"}
        </button>
      )}
      {onReset && (
        <button onClick={onReset} className="btn-ghost !py-2.5 text-sm">
          <RotateCcw className="h-4 w-4" /> {resetLabel}
        </button>
      )}
    </div>
  );

  /* Not a leaf / not reliably identifiable: say so honestly. */
  if (!result.identifiable) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-strong rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row">
          {image && <img src={image} alt="Analyzed upload" className="h-48 w-full rounded-2xl object-cover sm:w-56" />}
          <div className="flex-1">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <HelpCircle className="h-3.5 w-3.5" /> {result.isPlantLeaf ? "Unable to diagnose reliably" : "No plant leaf detected"}
            </div>
            <h3 className="font-display text-2xl font-semibold text-white">
              {result.isPlantLeaf ? "We couldn't identify a condition with confidence" : "This doesn't look like a plant leaf"}
            </h3>
            <p className="mt-3 text-white/70">{result.notes || result.description || "The AI could not make a reliable assessment from this image."}</p>
            <ul className="mt-4 space-y-1.5 text-sm text-white/60">
              <li>• Use natural daylight and keep the leaf in sharp focus.</li>
              <li>• Fill the frame with a single leaf, ideally showing the affected area.</li>
              <li>• Avoid heavy filters, shadows and glare.</li>
            </ul>
            <div className="mt-6">{actions}</div>
          </div>
        </div>
      </motion.div>
    );
  }

  const healthy = result.status === "healthy";

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-strong overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[auto_1fr_auto] lg:items-center">
          {image && <img src={image} alt="Analyzed leaf" className="h-56 w-full rounded-2xl object-cover shadow-glow lg:h-52 lg:w-64" />}
          <div>
            <div
              className={`mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
                healthy ? "bg-emerald-400/15 text-emerald-300" : "bg-red-400/15 text-red-300"
              }`}
            >
              {healthy ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              {healthy ? "Healthy" : "Infected"}
            </div>
            <p className="text-sm text-white/50">Plant</p>
            <h3 className="font-display text-3xl font-semibold text-white">{result.plantName}</h3>
            <p className="mt-3 text-sm text-white/50">Condition</p>
            <p className={`font-display text-xl font-medium ${healthy ? "text-emerald-300" : "text-red-300"}`}>{result.diseaseName}</p>
            {result.description && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/70">{result.description}</p>}
          </div>
          <Gauge value={result.confidence} />
        </div>
        <div className="mt-8 border-t border-white/10 pt-6">
          <SeverityMeter severity={result.severity} score={result.severityScore} />
        </div>
        {result.confidence < 60 && (
          <p className="mt-5 flex items-start gap-2 rounded-xl bg-amber-400/10 p-3 text-sm text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Confidence is low. Treat this as a possibility and consider a clearer photo or a local expert opinion.
          </p>
        )}
        {result.notes && <p className="mt-5 rounded-xl bg-white/5 p-3 text-sm text-white/70">{result.notes}</p>}
        <div className="mt-6">{actions}</div>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-2">
        <ListCard title="Visible symptoms" icon={ListChecks} items={result.symptoms} delay={0} />
        <ListCard title="Possible causes" icon={Bug} items={result.causes} delay={0.08} />
        <ListCard title="Recommended treatment" icon={Stethoscope} items={result.treatment} delay={0.16} />
        <ListCard title="Prevention methods" icon={ShieldCheck} items={result.prevention} delay={0.24} />
      </div>
      <p className="flex items-start gap-2 text-xs text-white/40">
        <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        AI-generated guidance for information only. Confirm serious or widespread problems with a local agricultural extension service, and always follow product labels and local regulations.
      </p>
    </div>
  );
}
