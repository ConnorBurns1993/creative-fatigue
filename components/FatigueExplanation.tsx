/**
 * Plain-English "why this flagged" panel. Shows the explanation sentence plus
 * the underlying numbers the detector used, so the flag is transparent rather
 * than a mystery red badge.
 */

import type { FatigueResult } from "@/lib/fatigue-detection";
import { money, pct, formatDate } from "@/lib/format";

interface Props {
  result: FatigueResult;
  explanation: string;
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</span>
      <span className="text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{value}</span>
      {sub && <span className="text-xs text-zinc-500">{sub}</span>}
    </div>
  );
}

export default function FatigueExplanation({ result, explanation }: Props) {
  return (
    <div className="rounded-lg border border-amber-300/60 bg-amber-50/60 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
      <p className="text-sm leading-6 text-zinc-800 dark:text-zinc-200">{explanation}</p>
      {result.status === "fatigued" && (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat
            label="Peak 3-day EPC"
            value={money(result.peakRollingEpc)}
            sub={result.peakRollingEpcDate ? `on ${formatDate(result.peakRollingEpcDate)}` : undefined}
          />
          <Stat label="Current 3-day EPC" value={money(result.currentRollingEpc)} sub="most recent" />
          <Stat label="Drop from peak" value={pct(result.pctDropFromPeak)} sub={`> ${pct(result.thresholds.dropPct)} threshold`} />
          <Stat
            label="Declining"
            value={`${result.daysDeclining} days`}
            sub={`≥ ${result.thresholds.consecutiveDeclineDays} in a row`}
          />
        </div>
      )}
    </div>
  );
}
