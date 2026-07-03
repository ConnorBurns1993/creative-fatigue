/**
 * Synthetic dataset generator for the Creative Fatigue tool.
 *
 * WHY THIS EXISTS (and isn't hand-written JSON):
 * The fatigue curves must be *deliberately engineered* so the demo is
 * unambiguous — a real declining EPC trend vs. mere noise. Generating them
 * from seeded, controlled math (rather than eyeballing numbers into JSON)
 * makes the curve shapes intentional, reproducible, and auditable. Re-run
 * with `node scripts/generate-data.mjs` to regenerate data/creatives.json.
 *
 * KEY DESIGN DECISION — the whole thesis in one line:
 * clicks are driven by a *stable* CTR for every creative, while revenue is
 * driven by an independent EPC (payout-quality) curve. So a fatiguing
 * creative shows FLAT CTR while its EPC craters. Platform dashboards would
 * say "engagement is fine"; only EPC reveals the money drying up. That's the
 * EPC-not-CTR argument made concrete in the data itself.
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "..", "data", "creatives.json");

// Deterministic PRNG (mulberry32) so the dataset is byte-stable across runs.
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const jitter = (rng, pct) => 1 + (rng() * 2 - 1) * pct; // multiplicative noise
const round2 = (n) => Math.round(n * 100) / 100;

// All full-history series END on this date (yesterday, relative to 2026-07-03),
// so "current" performance is fresh. Ramping creatives start recently instead.
const LAST_DATE = new Date("2026-07-02T00:00:00Z");

function isoDaysBeforeLast(daysFromStart, totalDays) {
  // day 0 = oldest, day (totalDays-1) = LAST_DATE
  const d = new Date(LAST_DATE);
  d.setUTCDate(d.getUTCDate() - (totalDays - 1 - daysFromStart));
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// EPC curve generators (revenue-per-click target per day). These are the
// "source of truth" for each archetype's shape.
// ---------------------------------------------------------------------------

// Flat mean, small noise, no trend. Peak-to-current drop stays well under 30%.
function epcHealthy(days, base, rng) {
  return Array.from({ length: days }, () => base * jitter(rng, 0.06));
}

// Strong plateau for the first ~40% of life, then a genuine sustained decline.
// endBase is set < 60% of peak so the drop clears 30% with margin, and the
// per-day decline dwarfs the noise so the rolling average falls monotonically.
function epcFatigued(days, peakBase, endBase, rng) {
  const plateau = Math.round(days * 0.4);
  const declineDays = days - plateau;
  const out = [];
  for (let i = 0; i < days; i++) {
    if (i < plateau) {
      out.push(peakBase * jitter(rng, 0.04));
    } else {
      const t = (i - plateau + 1) / declineDays; // 0..1 across decline
      const target = peakBase + (endBase - peakBase) * t;
      out.push(target * jitter(rng, 0.02));
    }
  }
  return out;
}

// Large day-to-day swings that mean-revert (alternating), so the rolling
// average never declines 3 days straight and never drops 30% off peak.
// This is the deliberate "noisy but NOT fatigued" control that proves the
// detector filters noise instead of flagging on it.
function epcNoisy(days, base, amp, rng) {
  return Array.from({ length: days }, (_, i) => {
    const swing = i % 2 === 0 ? amp : -amp;
    return base * (1 + swing + (rng() * 2 - 1) * 0.06);
  });
}

// ---------------------------------------------------------------------------
// Creative roster. metadata is realistic native/affiliate material so the
// generated replacement copy has something real to model on.
// ---------------------------------------------------------------------------
const roster = [
  // ---- FATIGUED (5) ----
  {
    id: "tb-201", platform: "taboola", seed: 101, days: 19, archetype: "fatigued",
    headline: "New Blood Sugar Discovery Leaves Doctors Speechless",
    angle: "curiosity gap", tone: "shocking",
    offer: "Nucentix GS-85 blood sugar support supplement",
    epc: (rng) => epcFatigued(19, 2.35, 1.02, rng),
    base: { imp: 26000, ctr: 0.021, payout: 41, cpc: 0.62 },
  },
  {
    id: "mt-118", platform: "meta", seed: 102, days: 20, archetype: "fatigued",
    headline: "I Lost 34 lbs Without Giving Up Bread — Here's the Trick",
    angle: "social proof", tone: "empathetic",
    offer: "Custom Keto 8-week meal plan",
    // THE thesis creative: clicks/CTR hold steady while EPC collapses.
    epc: (rng) => epcFatigued(20, 1.95, 0.86, rng),
    base: { imp: 34000, ctr: 0.028, payout: 33, cpc: 0.48 },
  },
  {
    id: "tk-305", platform: "tiktok", seed: 103, days: 18, archetype: "fatigued",
    headline: "Ringing Ears? Do This Before Bed Tonight",
    angle: "problem-agitate", tone: "urgent",
    offer: "Quietum Plus tinnitus relief drops",
    epc: (rng) => epcFatigued(18, 2.6, 1.05, rng),
    base: { imp: 41000, ctr: 0.017, payout: 47, cpc: 0.71 },
  },
  {
    id: "tb-207", platform: "taboola", seed: 104, days: 21, archetype: "fatigued",
    headline: "Homeowners Over 62 Are Tapping Equity Without Monthly Payments",
    angle: "authoritative", tone: "authoritative",
    offer: "Reverse mortgage eligibility guide",
    epc: (rng) => epcFatigued(21, 3.1, 1.35, rng),
    base: { imp: 19000, ctr: 0.014, payout: 58, cpc: 0.66 },
  },
  {
    id: "mt-124", platform: "meta", seed: 105, days: 19, archetype: "fatigued",
    headline: "Buried in Credit Card Debt? This Program Wipes the Slate",
    angle: "urgency", tone: "urgent",
    offer: "Consumer credit card debt relief program",
    epc: (rng) => epcFatigued(19, 2.2, 0.95, rng),
    base: { imp: 30000, ctr: 0.024, payout: 39, cpc: 0.55 },
  },

  // ---- HEALTHY / STABLE (5) ----
  {
    id: "tb-203", platform: "taboola", seed: 201, days: 19, archetype: "healthy",
    headline: "Dentists Wish You Knew This One Bedtime Habit",
    angle: "curiosity gap", tone: "casual",
    offer: "ProDentim dental probiotic",
    epc: (rng) => epcHealthy(19, 1.72, rng),
    base: { imp: 24000, ctr: 0.02, payout: 38, cpc: 0.58 },
  },
  {
    id: "mt-131", platform: "meta", seed: 202, days: 20, archetype: "healthy",
    headline: "Drivers in Your Area Are Switching and Saving $600+/yr",
    angle: "social proof", tone: "authoritative",
    offer: "Auto insurance rate comparison",
    epc: (rng) => epcHealthy(20, 1.44, rng),
    base: { imp: 38000, ctr: 0.026, payout: 29, cpc: 0.44 },
  },
  {
    id: "tk-312", platform: "tiktok", seed: 203, days: 18, archetype: "healthy",
    headline: "3 Reasons Your Neighbors Went Solar This Year",
    angle: "listicle", tone: "casual",
    offer: "Residential solar savings program",
    epc: (rng) => epcHealthy(18, 2.05, rng),
    base: { imp: 33000, ctr: 0.018, payout: 52, cpc: 0.63 },
  },
  {
    id: "tb-209", platform: "taboola", seed: 204, days: 21, archetype: "healthy",
    headline: "The 2026 Medicare Benefit Most Seniors Miss",
    angle: "authoritative", tone: "empathetic",
    offer: "Medicare Advantage plan finder",
    epc: (rng) => epcHealthy(21, 1.88, rng),
    base: { imp: 21000, ctr: 0.015, payout: 45, cpc: 0.6 },
  },
  {
    id: "mt-140", platform: "meta", seed: 205, days: 19, archetype: "healthy",
    headline: "Men Over 45 Are Quietly Reordering This Every Month",
    angle: "testimonial", tone: "casual",
    offer: "Men's wellness daily supplement",
    epc: (rng) => epcHealthy(19, 1.63, rng),
    base: { imp: 28000, ctr: 0.022, payout: 36, cpc: 0.5 },
  },

  // ---- TOO NEW / RAMPING (2) ----
  {
    id: "tk-320", platform: "tiktok", seed: 301, days: 3, archetype: "too_new",
    headline: "This 5-Second Morning Ritual Is Going Viral",
    angle: "curiosity gap", tone: "shocking",
    offer: "Mitolyn metabolism support supplement",
    epc: (rng) => epcHealthy(3, 2.1, rng),
    base: { imp: 29000, ctr: 0.023, payout: 43, cpc: 0.6 },
  },
  {
    id: "mt-145", platform: "meta", seed: 302, days: 4, archetype: "too_new",
    headline: "The Debt Payoff Move Banks Don't Advertise",
    angle: "urgency", tone: "urgent",
    offer: "Debt consolidation loan matcher",
    epc: (rng) => epcHealthy(4, 1.8, rng),
    base: { imp: 25000, ctr: 0.025, payout: 34, cpc: 0.52 },
  },

  // ---- NOISY BUT NOT FATIGUED (2) ----
  {
    id: "tb-215", platform: "taboola", seed: 401, days: 20, archetype: "noisy",
    headline: "Nutritionist's 'Weird' Trick to Flatten Your Belly by Fall",
    angle: "shocking", tone: "casual",
    offer: "Java Burn metabolism coffee blend",
    epc: (rng) => epcNoisy(20, 1.55, 0.3, rng),
    base: { imp: 27000, ctr: 0.021, payout: 37, cpc: 0.54 },
  },
  {
    id: "tk-318", platform: "tiktok", seed: 402, days: 18, archetype: "noisy",
    headline: "Estheticians Are Furious About This $4 Wrinkle Fix",
    angle: "social proof", tone: "casual",
    offer: "Neotonics skin & gut wrinkle support",
    epc: (rng) => epcNoisy(18, 1.78, 0.34, rng),
    base: { imp: 31000, ctr: 0.019, payout: 40, cpc: 0.57 },
  },
];

function buildCreative(spec) {
  const rng = makeRng(spec.seed);
  const epcCurve = spec.epc(rng);
  const days = spec.days;
  const { imp, ctr, payout, cpc } = spec.base;

  const daily_performance = epcCurve.map((epc, i) => {
    const impressions = Math.round(imp * jitter(rng, 0.12));
    const clicks = Math.max(1, Math.round(impressions * ctr * jitter(rng, 0.08)));
    const revenue = round2(clicks * epc);
    const conversions = Math.max(1, Math.round(revenue / (payout * jitter(rng, 0.1))));
    const spend = round2(clicks * cpc * jitter(rng, 0.08));
    return {
      date: isoDaysBeforeLast(i, days),
      impressions,
      clicks,
      conversions,
      revenue,
      spend,
    };
  });

  return {
    id: spec.id,
    platform: spec.platform,
    headline: spec.headline,
    angle: spec.angle,
    tone: spec.tone,
    offer: spec.offer,
    launched_date: daily_performance[0].date,
    daily_performance,
  };
}

const creatives = roster.map(buildCreative);

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(creatives, null, 2) + "\n");

console.log(`Wrote ${creatives.length} creatives to ${OUT}`);
for (const c of creatives) {
  const dp = c.daily_performance;
  const epcs = dp.map((d) => d.revenue / d.clicks);
  const first = epcs[0].toFixed(2);
  const last = epcs[epcs.length - 1].toFixed(2);
  console.log(
    `  ${c.id.padEnd(7)} ${c.platform.padEnd(7)} ${String(dp.length).padStart(2)}d  ` +
      `EPC ${first} -> ${last}`,
  );
}
