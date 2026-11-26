"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Search, SearchX } from "lucide-react";
import { ALL_CATEGORIES, ALL_PLANTS, DISEASES } from "@/lib/diseases";
import type { DiseaseEntry } from "@/lib/types";
import Modal from "./Modal";

const SEV_STYLE: Record<DiseaseEntry["severity"], string> = {
  low: "bg-emerald-400/15 text-emerald-300",
  moderate: "bg-yellow-400/15 text-yellow-300",
  high: "bg-orange-400/15 text-orange-300",
  severe: "bg-red-400/15 text-red-300",
};

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-5">
      <h4 className="mb-3 font-display font-semibold text-emerald-300">{title}</h4>
      <ul className="space-y-2 text-sm text-white/75">
        {items.map((t, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Library() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("All");
  const [plant, setPlant] = useState<string>("All");
  const [open, setOpen] = useState<DiseaseEntry | null>(null);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    return DISEASES.filter((d) => {
      if (cat !== "All" && d.category !== cat) return false;
      if (plant !== "All" && !d.plants.includes(plant)) return false;
      if (!term) return true;
      return [d.name, d.pathogen, d.summary, ...d.plants, ...d.symptoms].join(" ").toLowerCase().includes(term);
    });
  }, [q, cat, plant]);

  const reset = () => {
    setQ("");
    setCat("All");
    setPlant("All");
  };

  return (
    <section id="library" className="section">
      <div className="mx-auto max-w-3xl text-center">
        <span className="eyebrow">
          <BookOpen className="h-3.5 w-3.5" /> Disease library
        </span>
        <h2 className="h2">Common plant diseases</h2>
        <p className="mt-4 text-white/65">Browse reference guides to frequent leaf diseases, their symptoms and how to manage them.</p>
      </div>

      <div className="glass mx-auto mt-10 flex max-w-4xl flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by disease, plant or symptom…" className="input !pl-11" aria-label="Search diseases" />
        </div>
        <select value={plant} onChange={(e) => setPlant(e.target.value)} className="input sm:w-44" aria-label="Filter by plant">
          <option value="All">All plants</option>
          {ALL_PLANTS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {["All", ...ALL_CATEGORIES].map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
            className={`rounded-full border px-4 py-1.5 text-sm transition ${cat === c ? "border-emerald-400 bg-emerald-400 text-forest-950" : "border-white/15 text-white/70 hover:border-emerald-300/50"}`}
          >
            {c}
          </button>
        ))}
      </div>

      <p className="mt-6 text-center text-sm text-white/45" aria-live="polite">
        {results.length} {results.length === 1 ? "result" : "results"}
      </p>

      {results.length === 0 ? (
        <div className="mx-auto mt-6 max-w-md text-center">
          <SearchX className="mx-auto h-10 w-10 text-white/30" />
          <p className="mt-3 text-white/60">No diseases match your filters.</p>
          <button onClick={reset} className="btn-ghost mt-4 !py-2 text-sm">
            Reset filters
          </button>
        </div>
      ) : (
        <motion.div layout className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {results.map((d) => (
              <motion.button
                layout
                key={d.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                whileHover={{ y: -5 }}
                onClick={() => setOpen(d)}
                className="glass group flex flex-col rounded-2xl p-6 text-left transition hover:border-emerald-300/40"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/70">{d.category}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${SEV_STYLE[d.severity]}`}>{d.severity}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-white group-hover:text-emerald-300">{d.name}</h3>
                <p className="text-xs italic text-white/45">{d.pathogen}</p>
                <p className="mt-3 line-clamp-3 flex-1 text-sm text-white/60">{d.summary}</p>
                <p className="mt-4 text-xs text-emerald-300/80">{d.plants.join(" · ")}</p>
              </motion.button>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <AnimatePresence>
        {open && (
          <Modal onClose={() => setOpen(null)} title={open.name}>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/70">{open.category}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${SEV_STYLE[open.severity]}`}>{open.severity} severity</span>
            </div>
            <h3 className="font-display text-3xl font-semibold text-white">{open.name}</h3>
            <p className="text-sm italic text-white/50">{open.pathogen}</p>
            <p className="mt-1 text-sm text-emerald-300/80">Affects: {open.plants.join(", ")}</p>
            <p className="mt-4 text-white/70">{open.summary}</p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Section title="Symptoms" items={open.symptoms} />
              <Section title="Causes" items={open.causes} />
              <Section title="Treatment" items={open.treatment} />
              <Section title="Prevention" items={open.prevention} />
            </div>
            <p className="mt-5 text-xs text-white/40">General educational information. Follow product labels and local regulations, and consult your regional agricultural extension service.</p>
          </Modal>
        )}
      </AnimatePresence>
    </section>
  );
}
