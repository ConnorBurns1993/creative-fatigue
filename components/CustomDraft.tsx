"use client";

/**
 * Interactive "try it yourself" panel: describe a creative (platform, offer,
 * angle, tone, optional headline) and Claude drafts 3 EPC-optimized variants
 * modeled on the account's current top performers. Exercises the generation
 * half of the tool from the viewer's own input — no performance history needed,
 * which is honest about what fatigue detection can and can't do for a brand-new
 * ad.
 */

import { useState } from "react";
import type { Variant } from "@/lib/claude-client";
import VariantList from "./VariantList";

type Status = "idle" | "loading" | "done" | "error";
interface ModeledOn {
  id: string;
  headline: string;
}

const ANGLES = ["curiosity gap", "urgency", "social proof", "problem-agitate", "testimonial", "listicle", "authoritative", "fear-of-missing-out"];
const TONES = ["casual", "authoritative", "shocking", "empathetic", "urgent", "informative"];

const field =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";
const label = "mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400";

export default function CustomDraft() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [variants, setVariants] = useState<Variant[]>([]);
  const [modeledOn, setModeledOn] = useState<ModeledOn[]>([]);
  const [error, setError] = useState("");

  // Prefilled with an editable example so it works in one click.
  const [platform, setPlatform] = useState("taboola");
  const [offer, setOffer] = useState("GlucoTrust blood sugar support supplement");
  const [angle, setAngle] = useState("curiosity gap");
  const [tone, setTone] = useState("shocking");
  const [headline, setHeadline] = useState("");

  async function draft(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform, offer, angle, tone, headline }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || `Request failed (${res.status}).`);
      setVariants(data.variants ?? []);
      setModeledOn(data.modeledOn ?? []);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Draft failed.");
      setStatus("error");
    }
  }

  return (
    <section className="mb-10 rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <button
        onClick={() => setOpen((o) => !o)}
        className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-5 py-4 text-left transition-all duration-200 hover:bg-emerald-50/60 hover:shadow-[0_0_26px_-6px_rgba(16,185,129,0.6)] dark:hover:bg-emerald-500/[0.07]"
        aria-expanded={open}
      >
        <span>
          <span className="text-sm font-semibold text-zinc-900 transition-colors group-hover:text-emerald-700 dark:text-zinc-100 dark:group-hover:text-emerald-300">
            Try it — draft variants for your own creative
          </span>
          <span className="ml-2 hidden text-xs text-zinc-500 sm:inline">
            describe an ad and Claude drafts 3 EPC-optimized options, modeled on your top performers
          </span>
        </span>
        <span className="shrink-0 text-sm text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-emerald-500">
          {open ? "▾" : "▸"}
        </span>
      </button>

      {open && (
        <div className="border-t border-zinc-200 px-5 py-5 dark:border-zinc-800">
          <form onSubmit={draft} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="cd-platform">Platform</label>
              <select id="cd-platform" className={field} value={platform} onChange={(e) => setPlatform(e.target.value)}>
                <option value="taboola">Taboola</option>
                <option value="meta">Meta</option>
                <option value="tiktok">TikTok</option>
              </select>
            </div>
            <div>
              <label className={label} htmlFor="cd-offer">Offer / vertical</label>
              <input id="cd-offer" className={field} value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="e.g. Reverse mortgage eligibility guide" required />
            </div>
            <div>
              <label className={label} htmlFor="cd-angle">Angle</label>
              <input id="cd-angle" className={field} list="cd-angles" value={angle} onChange={(e) => setAngle(e.target.value)} placeholder="e.g. curiosity gap" required />
              <datalist id="cd-angles">{ANGLES.map((a) => <option key={a} value={a} />)}</datalist>
            </div>
            <div>
              <label className={label} htmlFor="cd-tone">Tone</label>
              <input id="cd-tone" className={field} list="cd-tones" value={tone} onChange={(e) => setTone(e.target.value)} placeholder="e.g. shocking" required />
              <datalist id="cd-tones">{TONES.map((t) => <option key={t} value={t} />)}</datalist>
            </div>
            <div className="sm:col-span-2">
              <label className={label} htmlFor="cd-headline">Working headline <span className="font-normal text-zinc-400">(optional)</span></label>
              <input id="cd-headline" className={field} value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Leave blank to let Claude propose one" />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={status === "loading"}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
              >
                {status === "loading" && (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                )}
                {status === "loading" ? "Drafting with Claude…" : status === "done" ? "Draft again" : "Draft variants"}
              </button>
            </div>
          </form>

          {status === "error" && (
            <p className="mt-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          )}

          {status === "loading" && (
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-40 animate-pulse rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900" />
              ))}
            </div>
          )}

          {status === "done" && variants.length > 0 && (
            <div className="mt-5">
              {modeledOn.length > 0 && (
                <p className="mb-3 text-xs text-zinc-500">
                  Modeled on top performers by EPC:{" "}
                  {modeledOn.map((m, i) => (
                    <span key={m.id}>
                      <span className="font-mono">{m.id}</span>
                      {i < modeledOn.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </p>
              )}
              <VariantList variants={variants} context="new" />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
