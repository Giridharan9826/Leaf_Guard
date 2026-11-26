"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ImagePlus, RefreshCw, ScanLine, UploadCloud, X } from "lucide-react";
import { ACCEPT_ATTR, validateImageFile } from "@/lib/validate";
import { makeThumbnail, prepareForUpload, uid } from "@/lib/image";
import { addHistory } from "@/lib/history";
import { downloadReport } from "@/lib/pdf";
import type { AnalysisResult } from "@/lib/types";
import ResultsDashboard from "./ResultsDashboard";
import LoadingOverlay from "./LoadingOverlay";

type Phase = "idle" | "analyzing" | "done" | "error";

export default function Analyzer() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [thumb, setThumb] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [createdAt, setCreatedAt] = useState<string>("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Manage the preview object URL lifecycle.
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const selectFile = useCallback(async (f: File | undefined | null) => {
    if (!f) return;
    const problem = validateImageFile(f);
    if (problem) {
      setError(problem);
      return;
    }
    try {
      const t = await makeThumbnail(f); // also proves the image is decodable
      setThumb(t);
    } catch {
      setError("This file could not be read as an image. Please try a different photo.");
      return;
    }
    setFile(f);
    setResult(null);
    setError(null);
    setPhase("idle");
  }, []);

  const clearAll = () => {
    setFile(null);
    setThumb("");
    setResult(null);
    setError(null);
    setPhase("idle");
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 1) setError("Please drop one image at a time. Using the first file.");
    selectFile(files[0]);
  };

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const analyze = async () => {
    if (!file) return;
    setPhase("analyzing");
    setError(null);
    setResult(null);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const upload = await prepareForUpload(file);
      const fd = new FormData();
      fd.append("image", upload);
      const res = await fetch("/api/analyze-leaf", { method: "POST", body: fd, signal: ctrl.signal });
      let data: { ok?: boolean; error?: string; result?: AnalysisResult } | null = null;
      try {
        data = await res.json();
      } catch {
        /* non-JSON error page */
      }
      if (!res.ok || !data?.ok || !data.result) {
        throw new Error(data?.error ?? `The server returned an error (${res.status}). Please try again.`);
      }
      const when = new Date().toISOString();
      setResult(data.result);
      setCreatedAt(when);
      setPhase("done");
      addHistory({ id: uid(), createdAt: when, fileName: file.name, thumbnail: thumb, result: data.result });
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    } catch (e) {
      if (ctrl.signal.aborted) {
        setPhase("idle");
        return;
      }
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setPhase("error");
    }
  };

  return (
    <section id="analyze" className="section">
      <div className="mx-auto max-w-3xl text-center">
        <span className="eyebrow">AI Leaf Analysis</span>
        <h2 className="h2">Upload a leaf, get a diagnosis</h2>
        <p className="mt-4 text-white/65">Drop a clear photo of a single leaf. JPG, JPEG, PNG or WEBP, up to 8 MB.</p>
      </div>

      <div className="mx-auto mt-12 max-w-3xl">
        <div className="glass-strong rounded-3xl p-5 sm:p-8">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT_ATTR}
            className="hidden"
            onChange={(e) => {
              selectFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          {!file ? (
            <div
              role="button"
              tabIndex={0}
              aria-label="Upload a leaf image. Drag and drop or press Enter to browse."
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), inputRef.current?.click())}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`group relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-6 py-16 text-center transition duration-300 ${
                dragging ? "scale-[1.01] border-emerald-300 bg-emerald-400/10" : "border-emerald-400/30 bg-black/20 hover:border-emerald-300/70 hover:bg-emerald-400/5"
              }`}
            >
              <span className="grid h-16 w-16 animate-floaty place-items-center rounded-2xl bg-emerald-400/15 text-emerald-300 shadow-glow">
                <UploadCloud className="h-8 w-8" />
              </span>
              <div>
                <p className="font-display text-lg font-medium text-white">{dragging ? "Drop your image here" : "Drag & drop your leaf photo"}</p>
                <p className="mt-1 text-sm text-white/50">or</p>
              </div>
              <span className="btn-primary !py-2.5 text-sm">
                <ImagePlus className="h-4 w-4" /> Browse files
              </span>
              <p className="text-xs text-white/40">JPG · JPEG · PNG · WEBP — max 8 MB</p>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {preview && <img src={preview} alt="Selected leaf preview" className="mx-auto max-h-[420px] w-full object-contain" />}
              {phase === "analyzing" && <div className="pointer-events-none absolute inset-x-0 h-16 animate-scan bg-gradient-to-b from-transparent via-emerald-400/30 to-transparent" />}
              <div className="absolute right-3 top-3 flex gap-2">
                <button onClick={() => inputRef.current?.click()} className="grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-emerald-500 hover:text-forest-950" aria-label="Replace image" title="Replace image">
                  <RefreshCw className="h-4 w-4" />
                </button>
                <button onClick={clearAll} className="grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-red-500" aria-label="Remove image" title="Remove image">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-black/40 px-4 py-2 text-xs text-white/60">
                <span className="truncate">{file.name}</span>
                <span className="shrink-0">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
              </div>
            </div>
          )}

          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} role="alert" className="overflow-hidden">
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="flex-1">{error}</span>
                  <button onClick={() => setError(null)} aria-label="Dismiss error" className="text-red-200/70 hover:text-white">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button onClick={analyze} disabled={!file || phase === "analyzing"} className="btn-primary min-w-48">
              <ScanLine className="h-5 w-5" /> {phase === "error" ? "Try again" : "Analyze Leaf"}
            </button>
            {file && (
              <button onClick={clearAll} className="btn-ghost">
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>{phase === "analyzing" && <LoadingOverlay onCancel={cancel} />}</AnimatePresence>

      <div ref={resultRef} className="mx-auto mt-14 max-w-6xl">
        {phase === "done" && result && (
          <ResultsDashboard
            result={result}
            image={thumb || preview || undefined}
            onDownload={() => downloadReport({ result, image: thumb, createdAt, fileName: file?.name })}
            onReset={clearAll}
          />
        )}
      </div>
    </section>
  );
}
