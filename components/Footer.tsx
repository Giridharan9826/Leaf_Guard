import { Leaf } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-forest-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-10 text-sm text-white/50 sm:flex-row sm:px-8">
        <div className="flex items-center gap-2 font-display text-white">
          <Leaf className="h-5 w-5 text-emerald-400" /> LeafGuard AI
        </div>
        <p className="text-center">AI guidance is informational and not a substitute for professional agronomic advice.</p>
        <p>© {new Date().getFullYear()} LeafGuard AI</p>
      </div>
    </footer>
  );
}
