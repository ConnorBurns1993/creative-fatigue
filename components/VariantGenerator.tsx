"use client";

/**
 * "Generate replacements" action for a fatigued creative. Calls /api/generate,
 * renders the 3 drafted variants, and lets a human APPROVE each one.
 *
 * Honest scope: Approve only flips local UI state. Nothing is pushed live —
 * this is a decision-support + drafting tool, not an auto-redeploy bot. That
 * limit is stated in the UI on purpose.
 */

import { useState } from "react";
import type { Variant } from "@/lib/claude-client";

type Status = "idle" | "loading" | "done" | "error";

export default function VariantGenerator({ creativeId }: { creativeId: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [variants, setVariants] = useState<Variant[]>([]);
  const [approved, setApproved] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string>("");

  async function generate() {
    setStatus("loading");
    setError("");
    setApproved(new Set());
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creative_id: creativeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || `Request failed (${res.status}).`);
      setVariants(data.variants ?? []);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed.");
      setStatus("error");
    }
  }

  function toggleApprove(i: number) {
    setApproved((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={generate}
          disabled={status === "loading"}
          className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          {status === "loading" && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          )}
          {status === "loading"
            ? "Drafting with Claude…"
            : status === "done"
              ? "Regenerate"
              : "Generate replacements"}
        </button>
        {status === "done" && (
          <span className="text-xs text-zinc-500">
            {approved.size} of {variants.length} approved for launch
          </span>
        )}
      </div>

      {status === "error" && (
        <p className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}

      {status === "loading" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900" />
          ))}
        </div>
      )}

      {status === "done" && variants.length > 0 && (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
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
                    onClick={() => toggleApprove(i)}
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
        </>
      )}
    </div>
  );
}
