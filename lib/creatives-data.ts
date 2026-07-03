/**
 * Server-side data access. Loads the seeded synthetic dataset and attaches the
 * computed fatigue result to each creative. This is the single place the JSON
 * "data layer" is read, so the rest of the app works with typed, enriched
 * objects instead of raw JSON.
 */

import creativesJson from "@/data/creatives.json";
import {
  type Creative,
  type FatigueResult,
  detectFatigue,
  explainFatigue,
  selectTopPerformers,
} from "./fatigue-detection";

// JSON infers `platform` as `string`; cast through unknown to the typed shape.
export const creatives = creativesJson as unknown as Creative[];

export interface EnrichedCreative {
  creative: Creative;
  result: FatigueResult;
  /** Plain-English "why this flagged (or didn't)" for the UI. */
  explanation: string;
}

export function enrich(creative: Creative): EnrichedCreative {
  const result = detectFatigue(creative);
  return { creative, result, explanation: explainFatigue(creative, result) };
}

export function getEnrichedCreatives(): EnrichedCreative[] {
  return creatives.map(enrich);
}

export function getCreativeById(id: string): Creative | undefined {
  return creatives.find((c) => c.id === id);
}

export function getTopPerformers(n = 3): Creative[] {
  return selectTopPerformers(creatives, n);
}

export type { Creative, FatigueResult };
