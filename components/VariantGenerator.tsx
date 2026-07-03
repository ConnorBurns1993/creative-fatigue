"use client";

/**
 * "Generate replacements" action for a fatigued creative. Calls /api/generate,
 * then hands the drafts to <VariantList> for the approve loop.
 *
 * Honest scope: nothing is pushed live — this is a decision-support + drafting
 * tool, not an auto-redeploy bot.
 */

import { useState } from "react";
import type { Variant } from "@/lib/claude-client";
import VariantList from "./VariantList";

type Status = "idle" | "loading" | "done" | "error";

export default function VariantGenerator({ creativeId }: { creativeId: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [variants, setVariants] = useState<Variant[]>([]);
  const [error, setError] = useState<string>("");

  async function generate() {
    setStatus("loading");
    setError("");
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

  return (
    <div className="mt-4">
      <button
        onClick={generate}
        disabled={status === "loading"}
        className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
      >
        {status === "loading" && (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        )}
        {status === "loading" ? "Drafting with Claude…" : status === "done" ? "Regenerate" : "Generate replacements"}
      </button>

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
        <div className="mt-4">
          <VariantList variants={variants} context="replacement" />
        </div>
      )}
    </div>
  );
}
