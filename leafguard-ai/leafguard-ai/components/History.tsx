"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Download, Eye, Search, Trash2 } from "lucide-react";
import { HISTORY_EVENT, clearHistory, loadHistory, removeHistory } from "@/lib/history";
import { downloadReport } from "@/lib/pdf";
import type { HistoryRecord } from "@/lib/types";
import ResultsDashboard from "./ResultsDashboard";
import Modal from "./Modal";

export default function History() {
  const [items, setItems] = useState<HistoryRecord[]>([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "healthy" | "infected" | "unknown">("all");
  const [selected, setSelected] = useState<HistoryRecord | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const refresh = useCallback(() => setItems(loadHistory()), []);
  useEffect(() => {
    refresh();
    setReady(true);
    window.addEventListener(HISTORY_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(HISTORY_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((r) => {
      if (filter !== "all" && r.result.status !== filter) return false;
      if (!term) return true;
      return [r.result.plantName, r.result.diseaseName, r.fileName].join(" ").toLowerCase().includes(term);
    });
  }, [items, q, filter]);

  return (
    <section id="history" className="section">
      <div className="mx-auto max-w-3xl text-center">
        <span className="eyebrow">
          <Clock className="h-3.5 w-3.5" /> History
        </span>
        <h2 className="h2">Your previous analyses</h2>
        <p className="mt-4 text-white/65">Saved privately in this browser only. Nothing is stored on our servers.</p>
      </div>

      {!ready ? null : items.length === 0 ? (
        <div className="glass mx-auto mt-10 max-w-xl rounded-2xl p-10 text-center">
          <Clock className="mx-auto h-10 w-10 text-white/30" />
          <p className="mt-3 text-white/60">No analyses yet. Your results will appear here after your first scan.</p>
          <a href="#analyze" className="btn-primary mt-5 !py-2.5 text-sm">
            Analyze a leaf
          </a>
        </div>
      ) : (
        <>
          <div className="glass mx-auto mt-10 flex max-w-4xl flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your history…" className="input !pl-11" aria-label="Search history" />
            </div>
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="input sm:w-44" aria-label="Filter by status">
              <option value="all">All statuses</option>
              <option value="healthy">Healthy</option>
              <option value="infected">Infected</option>
              <option value="unknown">Undetermined</option>
            </select>
            {confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    clearHistory();
                    setConfirmClear(false);
                  }}
                  className="rounded-full bg-red-500 px-4 py-2 text-sm font-medium text-white"
                >
                  Confirm
                </button>
                <button onClick={() => setConfirmClear(false)} className="btn-ghost !px-4 !py-2 text-sm">
                  Cancel
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmClear(true)} className="btn-ghost !px-4 !py-2.5 text-sm">
                <Trash2 className="h-4 w-4" /> Clear all
              </button>
            )}
          </div>

          {shown.length === 0 ? (
            <p className="mt-10 text-center text-white/50">No history entries match your search.</p>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {shown.map((r) => {
                  const st = r.result.status;
                  return (
                    <motion.article layout key={r.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="glass overflow-hidden rounded-2xl">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.thumbnail} alt={`Leaf: ${r.result.plantName}`} className="h-40 w-full object-cover" loading="lazy" />
                      <div className="p-5">
                        <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                          <span className={`rounded-full px-2.5 py-0.5 font-medium ${st === "healthy" ? "bg-emerald-400/15 text-emerald-300" : st === "infected" ? "bg-red-400/15 text-red-300" : "bg-amber-400/15 text-amber-300"}`}>
                            {st === "healthy" ? "Healthy" : st === "infected" ? "Infected" : "Undetermined"}
                          </span>
                          <time className="text-white/40" dateTime={r.createdAt}>
                            {new Date(r.createdAt).toLocaleDateString()}
                          </time>
                        </div>
                        <h3 className="truncate font-display font-semibold text-white">{r.result.plantName}</h3>
                        <p className="truncate text-sm text-white/55">{r.result.diseaseName}</p>
                        <div className="mt-4 flex gap-2">
                          <button onClick={() => setSelected(r)} className="btn-ghost flex-1 !px-3 !py-2 text-sm">
                            <Eye className="h-4 w-4" /> View
                          </button>
                          <button onClick={() => downloadReport({ result: r.result, image: r.thumbnail, createdAt: r.createdAt, fileName: r.fileName })} className="btn-ghost !px-3 !py-2" aria-label="Download PDF report" title="Download PDF">
                            <Download className="h-4 w-4" />
                          </button>
                          <button onClick={() => removeHistory(r.id)} className="btn-ghost !px-3 !py-2 hover:!border-red-400/60" aria-label="Delete this entry" title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </>
      )}

      <AnimatePresence>
        {selected && (
          <Modal onClose={() => setSelected(null)} title="Analysis details">
            <div className="clear-both pt-2">
              <ResultsDashboard
                result={selected.result}
                image={selected.thumbnail}
                onDownload={() => downloadReport({ result: selected.result, image: selected.thumbnail, createdAt: selected.createdAt, fileName: selected.fileName })}
                onReset={() => setSelected(null)}
                resetLabel="Close"
              />
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </section>
  );
}
