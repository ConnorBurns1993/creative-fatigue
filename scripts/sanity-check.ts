/**
 * Unbuilt-UI sanity check (Phase 1 gate).
 *
 * Runs the real detection module against the generated dataset and asserts
 * that every creative lands in its intended bucket:
 *   - engineered fatigue curves  -> "fatigued"
 *   - stable/control curves       -> "healthy"
 *   - < 5 days of data            -> "too_new"
 *   - noisy-but-no-trend curves   -> "healthy"  (the anti-noise proof)
 *
 * Run: node --experimental-strip-types scripts/sanity-check.ts
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  detectFatigue,
  explainFatigue,
  selectTopPerformers,
  type Creative,
} from "../lib/fatigue-detection.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const data = readFileSync(join(__dirname, "..", "data", "creatives.json"), "utf8");
const creatives = JSON.parse(data) as Creative[];

// Expected bucket per creative id (matches the generator's archetypes).
const EXPECTED: Record<string, "fatigued" | "healthy" | "too_new"> = {
  "tb-201": "fatigued", "mt-118": "fatigued", "tk-305": "fatigued",
  "tb-207": "fatigued", "mt-124": "fatigued",
  "tb-203": "healthy", "mt-131": "healthy", "tk-312": "healthy",
  "tb-209": "healthy", "mt-140": "healthy",
  "tk-320": "too_new", "mt-145": "too_new",
  "tb-215": "healthy", "tk-318": "healthy", // noisy but NOT fatigued
};

let failures = 0;
console.log("\n=== Fatigue detection sanity check ===\n");
for (const c of creatives) {
  const r = detectFatigue(c);
  const expected = EXPECTED[c.id];
  const ok = r.status === expected;
  if (!ok) failures++;

  const drop = r.pctDropFromPeak === null ? "  —" : `${Math.round(r.pctDropFromPeak * 100)}%`.padStart(4);
  const cur = r.currentRollingEpc === null ? "  —  " : `$${r.currentRollingEpc.toFixed(2)}`;
  const peak = r.peakRollingEpc === null ? "  —  " : `$${r.peakRollingEpc.toFixed(2)}`;

  console.log(
    `${ok ? "PASS" : "FAIL"}  ${c.id.padEnd(7)} ${r.status.padEnd(9)} ` +
      `(want ${expected.padEnd(8)})  peak ${peak}  cur ${cur}  drop ${drop}  decl ${r.daysDeclining}`,
  );
  if (!ok) console.log(`      -> ${explainFatigue(c, r)}`);
}

console.log("\n--- Account top performers by current EPC (prompt reference set) ---");
for (const c of selectTopPerformers(creatives, 3)) {
  console.log(`  ${c.id}  ${c.platform.padEnd(7)} $${detectFatigue(c).currentRollingEpc!.toFixed(2)}  "${c.headline}"`);
}

console.log(
  `\n${failures === 0 ? "✅ ALL PASS" : `❌ ${failures} MISCLASSIFIED`} ` +
    `(${creatives.length} creatives)\n`,
);
process.exit(failures === 0 ? 0 : 1);
