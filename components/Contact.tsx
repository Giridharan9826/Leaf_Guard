"use client";

import { useState } from "react";
import { Mail, Send } from "lucide-react";

const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = "Please enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "Please enter a valid email address.";
    if (form.message.trim().length < 10) errs.message = "Please write at least 10 characters.";
    setErrors(errs);
    setNotice(null);
    if (Object.keys(errs).length) return;
    if (!EMAIL) {
      setNotice("Contact email isn't configured yet. The site owner must set NEXT_PUBLIC_CONTACT_EMAIL.");
      return;
    }
    const subject = encodeURIComponent(`LeafGuard AI message from ${form.name.trim()}`);
    const body = encodeURIComponent(`${form.message.trim()}\n\n— ${form.name.trim()} (${form.email.trim()})`);
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
    setNotice("Opening your email app. If nothing happens, please email us directly" + (EMAIL ? ` at ${EMAIL}.` : "."));
  };

  return (
    <section id="contact" className="section">
      <div className="mx-auto max-w-3xl text-center">
        <span className="eyebrow">Contact</span>
        <h2 className="h2">Get in touch</h2>
        <p className="mt-4 text-white/65">Questions, feedback or partnership ideas? We&apos;d love to hear from you.</p>
      </div>
      <form onSubmit={submit} noValidate className="glass-strong mx-auto mt-12 max-w-2xl space-y-5 rounded-3xl p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="c-name" className="mb-1.5 block text-sm text-white/70">Name</label>
            <input id="c-name" value={form.name} onChange={set("name")} className="input" placeholder="Your name" autoComplete="name" aria-invalid={!!errors.name} />
            {errors.name && <p className="mt-1 text-xs text-red-300">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="c-email" className="mb-1.5 block text-sm text-white/70">Email</label>
            <input id="c-email" type="email" value={form.email} onChange={set("email")} className="input" placeholder="you@example.com" autoComplete="email" aria-invalid={!!errors.email} />
            {errors.email && <p className="mt-1 text-xs text-red-300">{errors.email}</p>}
          </div>
        </div>
        <div>
          <label htmlFor="c-msg" className="mb-1.5 block text-sm text-white/70">Message</label>
          <textarea id="c-msg" rows={5} value={form.message} onChange={set("message")} className="input resize-none" placeholder="How can we help?" aria-invalid={!!errors.message} />
          {errors.message && <p className="mt-1 text-xs text-red-300">{errors.message}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button type="submit" className="btn-primary">
            <Send className="h-4 w-4" /> Send message
          </button>
          {EMAIL && (
            <a href={`mailto:${EMAIL}`} className="flex items-center gap-2 text-sm text-white/60 hover:text-emerald-300">
              <Mail className="h-4 w-4" /> {EMAIL}
            </a>
          )}
        </div>
        {notice && <p role="status" className="rounded-xl bg-emerald-400/10 p-3 text-sm text-emerald-200">{notice}</p>}
      </form>
    </section>
  );
}
