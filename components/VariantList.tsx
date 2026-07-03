"use client";

/**
 * Renders drafted variants with a per-variant Approve toggle. Once at least one
 * is approved, a Submit button appears; submitting reveals a "what happens next"
 * panel that walks through the staged-rollout pipeline the full product would
 * run. Nothing is actually pushed live — the panel is explanatory, keeping the
 * tool honestly human-in-the-loop.
 *
 * Shared by the fatigued-creative flow (VariantGenerator) and the custom-brief
 * flow (CustomDraft); `context` tailors the next-steps copy for each.
 */

import { useState } from "react";
import type { Variant } from "@/lib/claude-client";

type Context = "replacement" | "new";

function nextSteps(context: Context): { title: string; detail: string }[] {
  const baseline =
    context === "replacement" ? "the fatigued original it's replacing" : "your current account baseline";
  const steps = [
    {
      title: "Compliance pre-check",
      detail:
        "The approved copy runs through a policy/claims check before it can go live — essential in regulated verticals like supplements, finance, and insurance.",
    },
    {
      title: "Staged rollout (not a full swap)",
      detail: "It launches to a small slice of traffic (~10%), so a bad draft can't burn the whole campaign.",
    },
    {
      title: "Measure real EPC",
      detail: `Its actual earnings-per-click is tracked against ${baseline} with a significance test — the empirical answer that drafting couldn't give you up front.`,
    },
    {
      title: "Promote or auto-roll-back",
      detail:
        context === "replacement"
          ? "Beats the original on EPC → ramp it up and retire the fatigued creative. Underperforms → auto-roll-back, no spend wasted."
          : "Beats the baseline on EPC → ramp it up. Underperforms → auto-roll-back, no spend wasted.",
    },
    {
      title: "Feed the loop",
      detail: "A confirmed winner joins the top-performer reference set, so future drafts model an even stronger baseline.",
    },
  ];
  return steps;
}

export default function VariantList({
  variants,
  context = "replacement",
}: {
  variants: Variant[];
  context?: Context;
}) {
  const [approved, setApproved] = useState<Set<number>>(new Set());
  const [submitted, setSubmitted] = useState(false);

  function toggle(i: number) {
    setApproved((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
    setSubmitted(false); // changing the selection re-opens the decision
  }

  const approvedCount = approved.size;

  return (
    <div>
      <p className="mb-2 text-xs text-zinc-500">
        {approvedCount} of {variants.length} approved for launch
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
                className={`mt-4 cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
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
        Approving marks a draft for launch in your workflow — nothing is pushed live yet.
      </p>

      {/* Submit appears once something is approved */}
      {approvedCount > 0 && !submitted && (
        <button
          onClick={() => setSubmitted(true)}
          className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-emerald-700 hover:shadow-[0_0_22px_-6px_rgba(16,185,129,0.7)]"
        >
          Submit {approvedCount} approved {approvedCount === 1 ? "draft" : "drafts"} for launch →
        </button>
      )}

      {/* "What happens next" — staged rollout the full product would run */}
      {approvedCount > 0 && submitted && (
        <div className="mt-4 rounded-lg border border-emerald-300/70 bg-emerald-50/60 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            What happens next for your {approvedCount} approved {approvedCount === 1 ? "draft" : "drafts"}
          </h4>
          <p className="mt-1 text-xs leading-5 text-zinc-600 dark:text-zinc-300">
            In the full product, submitting kicks off a <strong>staged</strong> launch — never an instant swap:
          </p>
          <ol className="mt-3 space-y-3">
            {nextSteps(context).map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                  {i + 1}
                </span>
                <span className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{s.title}.</span> {s.detail}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-md border border-zinc-200 bg-white/70 px-3 py-2 text-xs leading-5 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/50">
            <span className="font-medium text-zinc-600 dark:text-zinc-300">Honest scope:</span> this build stops here on
            purpose — nothing is sent to an ad platform. Wiring steps 1–5 to live Taboola / Meta / TikTok APIs (with real
            budget and rollback controls) is the roadmap, not a 2.5-day build.
          </p>
          <button
            onClick={() => setSubmitted(false)}
            className="mt-3 cursor-pointer text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            ← Back to edit approvals
          </button>
        </div>
      )}
    </div>
  );
}
