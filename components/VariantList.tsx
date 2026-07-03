"use client";

/**
 * Renders drafted variants with a per-variant Approve toggle. Shared by the
 * fatigued-creative flow (VariantGenerator) and the custom-brief flow
 * (CustomDraft) so the approve UX and honest-scope note live in one place.
 *
 * Approve only flips local state — nothing is pushed live.
 */

import { useState } from "react";
import type { Variant } from "@/lib/claude-client";

export default function VariantList({ variants }: { variants: Variant[] }) {
  const [approved, setApproved] = useState<Set<number>>(new Set());

  function toggle(i: number) {
    setApproved((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <div>
      <p className="mb-2 text-xs text-zinc-500">
        {approved.size} of {variants.length} approved for launch
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {variants.map((v, i) => {
          const isApproved = approved.has(i);
          return (
            <div
              key={i}
              className={`flex flex-col rounded-lg border p-4 transition-colors ${
                isApproved
                  ? "border-emerald-400 bg-emerald-50/70 dark:border-emerald-500/50 dark:bg-emerald-500/10"
                  : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
              }`}
            >
              <div className="mb-1 text-[11px] uppercase tracking-wide text-zinc-400">Variant {i + 1}</div>
              <h4 className="font-semibold leading-snug text-zinc-900 dark:text-zinc-100">{v.headline}</h4>
              <p className="mt-2 text-sm leading-6 text-zinc-700 dark:text-zinc-300">{v.body}</p>
              <p className="mt-3 text-xs italic leading-5 text-zinc-500">Why it should win on EPC: {v.rationale}</p>
              <button
                onClick={() => toggle(i)}
                className={`mt-4 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  isApproved
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "border border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                }`}
              >
                {isApproved ? "Approved ✓ (click to undo)" : "Approve"}
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-5 text-zinc-500">
        Approving marks a draft for launch in your workflow — it does <span className="font-medium">not</span> push
        anything live. Staged redeploy is intentionally out of scope for this build (see the README roadmap).
      </p>
    </div>
  );
}
