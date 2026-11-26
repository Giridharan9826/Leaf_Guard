"use client";

import { motion } from "framer-motion";
import { Brain, Lock, ScanSearch, Upload } from "lucide-react";

const STEPS = [
  { icon: Upload, title: "1. Upload", text: "Add a photo of a leaf. It is validated and optimised in your browser before upload." },
  { icon: Lock, title: "2. Secure analysis", text: "Our server sends the image to Google Gemini. The API key never reaches your browser." },
  { icon: Brain, title: "3. Vision AI", text: "A multimodal model examines colour, spots, texture and patterns and returns structured findings." },
  { icon: ScanSearch, title: "4. Actionable report", text: "See symptoms, causes, treatment and prevention, and export everything as a PDF." },
];

const STACK = ["Next.js 14", "React 18", "TypeScript", "Tailwind CSS", "Framer Motion", "Three.js / R3F", "Google Gemini API", "jsPDF"];

export default function Technology() {
  return (
    <section id="technology" className="section">
      <div className="mx-auto max-w-3xl text-center">
        <span className="eyebrow">Technology</span>
        <h2 className="h2">How LeafGuard AI works</h2>
        <p className="mt-4 text-white/65">A secure pipeline from your camera to an actionable plant-care plan.</p>
      </div>
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ delay: i * 0.1, duration: 0.5 }}
            whileHover={{ y: -6 }}
            className="glass rounded-2xl p-6"
          >
            <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-emerald-400/25 to-emerald-600/10 text-emerald-300">
              <Icon className="h-6 w-6" />
            </span>
            <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/60">{text}</p>
          </motion.div>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap justify-center gap-2.5">
        {STACK.map((s) => (
          <span key={s} className="rounded-full border border-emerald-400/20 bg-emerald-400/5 px-4 py-1.5 text-sm text-emerald-200">
            {s}
          </span>
        ))}
      </div>
    </section>
  );
}
