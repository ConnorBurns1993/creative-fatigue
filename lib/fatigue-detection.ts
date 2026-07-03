/**
 * Creative fatigue detection — the core, and the whole point of the tool.
 *
 * The metric is EPC (earnings per click = revenue / clicks), NOT CTR or ROAS.
 * For an affiliate/media buyer, EPC reflects payout economics: whether the
 * clicks a creative buys are actually turning into money. A creative can hold
 * a healthy CTR while its EPC quietly collapses (traffic gets less qualified,
 * the offer's payout shifts, the audience saturates) — CTR-based tools miss
 * exactly that. So every derived number here starts from EPC.
 *
 * Nothing about EPC is stored in the dataset; it is derived on the fly so this
 * file is the single visible source of truth for the math.
 */

export type Platform = "taboola" | "meta" | "tiktok";

export interface DailyPerformance {
  date: string; // ISO date (YYYY-MM-DD)
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  spend: number;
}

export interface Creative {
  id: string;
  platform: Platform;
  headline: string;
  angle: string;
  tone: string;
  offer: string;
  launched_date: string;
  daily_performance: DailyPerformance[];
}

export type FatigueStatus = "fatigued" | "healthy" | "too_new";

export interface DailyEpcPoint {
  date: string;
  epc: number; // revenue / clicks for that day (0 on zero-click days)
  /** 3-day rolling average EPC ending on this day; null until 3 days exist. */
  rollingEpc: number | null;
  ctr: number; // clicks / impressions — surfaced to show CTR can look fine while EPC dies
  revenue: number;
  clicks: number;
}

export interface FatigueResult {
  creativeId: string;
  status: FatigueStatus;
  daysOfData: number;
  peakRollingEpc: number | null;
  peakRollingEpcDate: string | null;
  currentRollingEpc: number | null;
  /** Fraction below peak, 0..1 (e.g. 0.42 = current is 42% below peak). */
  pctDropFromPeak: number | null;
  /** Consecutive most-recent days where rolling EPC fell vs. the prior day. */
  daysDeclining: number;
  series: DailyEpcPoint[];
  /** Echoed so the UI/README can state exactly which rule fired. */
  thresholds: {
    minDays: number;
    dropPct: number;
    consecutiveDeclineDays: number;
    rollingWindow: number;
  };
}

// --- Tunable detection rules (kept together and echoed in every result) ------
export const DETECTION = {
  /** Below this many days of data a creative is still ramping — never flag it. */
  minDays: 5,
  /** Current rolling EPC must be at least this far below peak to count as fatigue. */
  dropPct: 0.3,
  /** ...AND rolling EPC must have fallen this many days in a row. Filters noise. */
  consecutiveDeclineDays: 3,
  /** Rolling-average window used to smooth day-to-day EPC swings. */
  rollingWindow: 3,
} as const;

/** Daily EPC, guarding divide-by-zero on zero-click days. */
export function dailyEpc(day: DailyPerformance): number {
  return day.clicks > 0 ? day.revenue / day.clicks : 0;
}

/**
 * Trailing rolling average. Element i is the mean of the up-to-`window` values
 * ending at i, or null until a full window is available. Using a full window
 * (rather than a partial one) is what makes the 3-consecutive-decline rule a
 * real trend signal instead of an early-days artifact.
 */
function rollingAverage(values: number[], window: number): (number | null)[] {
  return values.map((_, i) => {
    if (i < window - 1) return null;
    let sum = 0;
    for (let k = i - window + 1; k <= i; k++) sum += values[k];
    return sum / window;
  });
}

export function detectFatigue(creative: Creative): FatigueResult {
  const { rollingWindow, minDays, dropPct, consecutiveDeclineDays } = DETECTION;
  const days = creative.daily_performance;
  const daysOfData = days.length;

  // 1. Daily EPC for every day.
  const epcSeries = days.map(dailyEpc);
  // 2. Rolling 3-day average EPC across the series.
  const rollingSeries = rollingAverage(epcSeries, rollingWindow);

  const series: DailyEpcPoint[] = days.map((d, i) => ({
    date: d.date,
    epc: epcSeries[i],
    rollingEpc: rollingSeries[i],
    ctr: d.impressions > 0 ? d.clicks / d.impressions : 0,
    revenue: d.revenue,
    clicks: d.clicks,
  }));

  const thresholds = { minDays, dropPct, consecutiveDeclineDays, rollingWindow };

  // 4. Guard: too new to judge — don't flag ramping creatives.
  if (daysOfData < minDays) {
    return {
      creativeId: creative.id,
      status: "too_new",
      daysOfData,
      peakRollingEpc: null,
      peakRollingEpcDate: null,
      currentRollingEpc: null,
      pctDropFromPeak: null,
      daysDeclining: 0,
      series,
      thresholds,
    };
  }

  // 3. Peak rolling-3-day EPC and the date it occurred.
  let peakRollingEpc = -Infinity;
  let peakRollingEpcDate: string | null = null;
  for (let i = 0; i < rollingSeries.length; i++) {
    const r = rollingSeries[i];
    if (r !== null && r > peakRollingEpc) {
      peakRollingEpc = r;
      peakRollingEpcDate = series[i].date;
    }
  }

  // Current = the most recent rolling value (guaranteed present at >= 5 days).
  const currentRollingEpc = rollingSeries[rollingSeries.length - 1] ?? 0;

  // 5. Is current rolling EPC more than `dropPct` below the peak?
  const pctDropFromPeak =
    peakRollingEpc > 0 ? (peakRollingEpc - currentRollingEpc) / peakRollingEpc : 0;

  // 6. How many of the most recent days did rolling EPC decline in a row?
  //    (Real trend vs. one-off dip — this is the noise filter.)
  let daysDeclining = 0;
  for (let i = rollingSeries.length - 1; i > 0; i--) {
    const cur = rollingSeries[i];
    const prev = rollingSeries[i - 1];
    if (cur === null || prev === null) break;
    if (cur < prev) daysDeclining++;
    else break;
  }

  // 7. Both conditions must hold. Either alone is not fatigue.
  const isFatigued = pctDropFromPeak > dropPct && daysDeclining >= consecutiveDeclineDays;

  return {
    creativeId: creative.id,
    status: isFatigued ? "fatigued" : "healthy",
    daysOfData,
    peakRollingEpc,
    peakRollingEpcDate,
    currentRollingEpc,
    pctDropFromPeak,
    daysDeclining,
    series,
    thresholds,
  };
}

/** Current rolling EPC for ranking; 0 when not yet computable. */
export function currentEpc(creative: Creative): number {
  return detectFatigue(creative).currentRollingEpc ?? 0;
}

/**
 * The account's current top performers by EPC — used as the pattern reference
 * when drafting replacements ("model the winners, not a generic template").
 * Only healthy creatives with enough data qualify; a fatiguing or too-new
 * creative is not a pattern worth copying.
 */
export function selectTopPerformers(creatives: Creative[], n = 3): Creative[] {
  return creatives
    .map((c) => ({ c, result: detectFatigue(c) }))
    .filter(({ result }) => result.status === "healthy")
    .sort((a, b) => (b.result.currentRollingEpc ?? 0) - (a.result.currentRollingEpc ?? 0))
    .slice(0, n)
    .map(({ c }) => c);
}

/**
 * Plain-English explanation of a result. Shared by the sanity check, the API,
 * and the UI so the wording of "why this flagged" lives in exactly one place.
 */
export function explainFatigue(creative: Creative, result: FatigueResult): string {
  const money = (n: number | null) => (n === null ? "n/a" : `$${n.toFixed(2)}`);
  const pct = (n: number | null) => (n === null ? "n/a" : `${Math.round(n * 100)}%`);

  if (result.status === "too_new") {
    return `Only ${result.daysOfData} day(s) of data — still ramping. Needs at least ${result.thresholds.minDays} days before fatigue can be judged, so we're not flagging it either way yet.`;
  }

  if (result.status === "fatigued") {
    return (
      `Peak 3-day EPC was ${money(result.peakRollingEpc)} on ${result.peakRollingEpcDate}. ` +
      `It's now ${money(result.currentRollingEpc)} — a ${pct(result.pctDropFromPeak)} drop, ` +
      `and rolling EPC has fallen ${result.daysDeclining} days in a row. That's a sustained ` +
      `decline in earnings per click, not day-to-day noise. Time to refresh.`
    );
  }

  // healthy — say specifically why it's NOT fatigued (which guard held)
  const dropOk = (result.pctDropFromPeak ?? 0) <= result.thresholds.dropPct;
  const reason = dropOk
    ? `current 3-day EPC (${money(result.currentRollingEpc)}) is only ${pct(result.pctDropFromPeak)} off its peak of ${money(result.peakRollingEpc)}`
    : `EPC is down from peak but hasn't declined ${result.thresholds.consecutiveDeclineDays}+ days in a row (${result.daysDeclining} so far) — reads as noise, not a trend`;
  return `Holding up: ${reason}. No action needed.`;
}
