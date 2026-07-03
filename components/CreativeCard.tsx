"use client";

/**
 * One creative: platform, metadata, an EPC trend sparkline, and its status.
 * Fatigued cards are expandable — clicking reveals the plain-English reasoning
 * (FatigueExplanation) and the replacement generator (VariantGenerator).
 */

import type { EnrichedCreative } from "@/lib/creatives-data";
import { money, pct, PLATFORM_LABEL } from "@/lib/format";
import Sparkline from "./Sparkline";
import CreativePreview from "./CreativePreview";
import FatigueExplanation from "./FatigueExplanation";
import VariantGenerator from "./VariantGenerator";

const STATUS_STYLE: Record<string, { badge: string; label: string; spark: string }> = {
  fatigued: {
    badge: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
    label: "Fatigued",
    spark: "#f43f5e", // neon red
  },
  healthy: {
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    label: "Healthy",
    spark: "#10b981", // neon green
  },
  too_new: {
    badge: "bg-zinc-200 text-zinc-600 dark:bg-zinc-700/40 dark:text-zinc-300",
    label: "Too new",
    spark: "#94a3b8", // neutral slate — not yet judged
  },
};

interface Props {
  data: EnrichedCreative;
  expanded?: boolean;
  onToggle?: () => void;
}

export default function CreativeCard({ data, expanded = false, onToggle }: Props) {
  const { creative, result, explanation } = data;
  const style = STATUS_STYLE[result.status];
  const isFatigued = result.status === "fatigued";

  const values = result.series.map((p) => p.epc);
  const peakIndex = result.peakRollingEpcDate
    ? result.series.findIndex((p) => p.date === result.peakRollingEpcDate)
    : null;

  const metricLine =
    result.status === "fatigued"
      ? `EPC ${money(result.peakRollingEpc)} → ${money(result.currentRollingEpc)} · down ${pct(result.pctDropFromPeak)} over ${result.daysDeclining} days`
      : result.status === "healthy"
        ? `EPC holding at ~${money(result.currentRollingEpc)} · ${pct(result.pctDropFromPeak)} off peak`
        : `${result.daysOfData} days live · not enough data to judge`;

  return (
    <div
      className={`rounded-xl border bg-white p-5 transition-all duration-200 dark:bg-zinc-950 ${
        expanded
          ? "border-red-300 shadow-md dark:border-red-500/40"
          : "border-zinc-200 dark:border-zinc-800"
      } ${
        isFatigued && !expanded
          ? "hover:-translate-y-1 hover:border-red-300/70 hover:shadow-lg dark:hover:border-red-500/40"
          : ""
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        disabled={!isFatigued}
        className={`w-full text-left ${isFatigued ? "cursor-pointer" : "cursor-default"}`}
        aria-expanded={isFatigued ? expanded : undefined}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {PLATFORM_LABEL[creative.platform] ?? creative.platform}
            </span>
            <span className="font-mono text-xs text-zinc-400">{creative.id}</span>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}>{style.label}</span>
        </div>

        <div className={`mt-3 flex flex-col gap-4 ${isFatigued ? "sm:flex-row sm:items-center" : ""}`}>
          <CreativePreview
            platform={creative.platform}
            headline={creative.headline}
            offer={creative.offer}
            seed={creative.id}
            className={isFatigued ? "w-full sm:w-56 sm:shrink-0" : "w-full"}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-zinc-500">
              {creative.offer} · <span className="capitalize">{creative.angle}</span> ·{" "}
              <span className="capitalize">{creative.tone}</span>
            </p>

            <div className="mt-3" style={{ color: style.spark }}>
              <Sparkline values={values} peakIndex={peakIndex} color={style.spark} />
            </div>

            <p className="mt-2 text-sm font-medium tabular-nums text-zinc-700 dark:text-zinc-300">{metricLine}</p>

            {isFatigued && (
              <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                {expanded ? "▾ Hide details" : "▸ Why it flagged & draft replacements"}
              </p>
            )}
          </div>
        </div>
      </button>

      {isFatigued && expanded && (
        <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <FatigueExplanation result={result} explanation={explanation} />
          <VariantGenerator creativeId={creative.id} />
        </div>
      )}
    </div>
  );
}
