"use client";

import { motion } from "framer-motion";
import { Eye, HeartHandshake, ShieldCheck, Sprout } from "lucide-react";

const VALUES = [
  { icon: Sprout, title: "Built for growers", text: "From balcony gardens to farms, quick feedback helps you act before a problem spreads." },
  { icon: Eye, title: "Honest AI", text: "If a photo isn't a leaf or can't be assessed reliably, we say so instead of guessing." },
  { icon: ShieldCheck, title: "Privacy first", text: "Images are sent only for analysis and are not stored by this app. History stays in your browser." },
  { icon: HeartHandshake, title: "A helper, not a replacement", text: "Use results as guidance and confirm serious cases with a local plant health expert." },
];

export default function About() {
  return (
    <section id="about" className="section">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <span className="eyebrow">About us</span>
          <h2 className="h2">Healthier plants through accessible AI</h2>
          <p className="mt-5 leading-relaxed text-white/65">
            LeafGuard AI brings modern computer-vision models to plant care. Our goal is simple: help anyone spot leaf problems early, understand what they are looking at, and know what to do next.
          </p>
          <p className="mt-4 leading-relaxed text-white/65">
            The analysis is powered by Google&apos;s Gemini multimodal models, called securely from our server so that credentials are never exposed in your browser.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {VALUES.map(({ icon: Icon, title, text }, i) => (
            <motion.div key={title} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="glass rounded-2xl p-5">
              <Icon className="mb-3 h-6 w-6 text-emerald-300" />
              <h3 className="font-display font-semibold text-white">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/60">{text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
