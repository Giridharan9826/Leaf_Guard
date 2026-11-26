"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Cpu, FileText, Zap } from "lucide-react";

const HeroScene = dynamic(() => import("./three/HeroScene"), { ssr: false });

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section id="home" ref={ref} className="relative isolate min-h-[100svh] overflow-hidden">
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_70%_30%,rgba(16,185,129,0.22),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgba(6,78,59,0.5),transparent_50%)]" />
      <div className="bg-grid absolute inset-0 -z-10" />
      <HeroScene scroll={scrollYProgress} />

      <motion.div
        style={{ y: textY, opacity: textOpacity }}
        className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-center px-5 pb-16 pt-28 sm:px-8"
      >
        <motion.span initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="eyebrow w-fit">
          <Zap className="h-3.5 w-3.5" /> Gemini-powered leaf diagnostics
        </motion.span>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="max-w-3xl font-display text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl"
        >
          AI-Powered <span className="gradient-text">Plant Disease</span> Detection
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.25 }}
          className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg"
        >
          Protect Your Plants with Artificial Intelligence. Detect leaf diseases instantly and get intelligent treatment recommendations.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-9 flex flex-wrap gap-4"
        >
          <a href="#analyze" className="btn-primary">
            Analyze Your Leaf <ArrowRight className="h-4 w-4" />
          </a>
          <a href="#technology" className="btn-ghost">
            Explore Technology
          </a>
        </motion.div>
        <motion.ul
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-12 flex flex-wrap gap-3 text-sm text-white/70"
        >
          {[
            { icon: Cpu, t: "Vision AI analysis" },
            { icon: Zap, t: "Results in seconds" },
            { icon: FileText, t: "Downloadable PDF reports" },
          ].map(({ icon: Icon, t }) => (
            <li key={t} className="glass flex items-center gap-2 rounded-full px-4 py-2">
              <Icon className="h-4 w-4 text-emerald-300" /> {t}
            </li>
          ))}
        </motion.ul>
      </motion.div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-forest-950 to-transparent" />
    </section>
  );
}
