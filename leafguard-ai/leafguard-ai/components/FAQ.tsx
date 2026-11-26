"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

const ITEMS = [
  { q: "What kinds of images work best?", a: "A sharp, well-lit photo of a single leaf that fills most of the frame and clearly shows the affected area. Natural daylight works best. Avoid heavy filters, blur and strong shadows." },
  { q: "Which file types and sizes are supported?", a: "JPG, JPEG, PNG and WEBP up to 8 MB. Large photos are automatically resized in your browser before upload to keep analysis fast." },
  { q: "How accurate is the diagnosis?", a: "The AI gives a confidence score with each result, but it is an estimate. Many diseases look alike and lighting or photo quality can affect results. Treat the output as guidance, and confirm serious or widespread problems with a local agricultural extension service." },
  { q: "What if my photo isn't a leaf?", a: "The system is instructed to say so rather than invent a diagnosis. You will see a clear message explaining that no plant leaf was detected or that the condition couldn't be identified reliably." },
  { q: "Are my images stored?", a: "This app does not save uploaded images on its server. Images are forwarded to the Gemini API for analysis. Your analysis history is stored only in your own browser and you can delete it any time." },
  { q: "Can I trust the treatment advice?", a: "Recommendations are general. Always follow product labels and local regulations, and check which treatments are approved where you live before applying any chemical." },
  { q: "Can I download my results?", a: "Yes. Every result and every history entry has a Download PDF report button." },
];

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="section">
      <div className="mx-auto max-w-3xl text-center">
        <span className="eyebrow">FAQ</span>
        <h2 className="h2">Frequently asked questions</h2>
      </div>
      <div className="mx-auto mt-12 max-w-3xl space-y-3">
        {ITEMS.map((item, i) => {
          const isOpen = open === i;
          return (
            <div key={item.q} className="glass overflow-hidden rounded-2xl">
              <h3>
                <button onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} aria-controls={`faq-${i}`} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-medium text-white">
                  {item.q}
                  <ChevronDown className={`h-5 w-5 shrink-0 text-emerald-300 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div id={`faq-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <p className="px-6 pb-5 text-sm leading-relaxed text-white/65">{item.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
