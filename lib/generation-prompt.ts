/**
 * Builds the prompt that asks Claude to draft replacement creatives.
 *
 * The whole thesis of the tool lives in this prompt: replacements are optimized
 * for EPC (earnings per click), NOT CTR. We hand the model the fatigued
 * creative's metadata plus the account's current top performers by EPC as a
 * pattern reference, and instruct it to model the winners' angle/tone without
 * duplicating copy. Keeping the prompt construction in its own file (separate
 * from the SDK wrapper) makes exactly what we send to the model easy to read
 * and audit.
 */

import { type Creative, type FatigueResult, currentEpc, explainFatigue } from "./fatigue-detection";

export interface GenerationInput {
  fatigued: Creative;
  fatigueResult: FatigueResult;
  topPerformers: Creative[];
}

/** A user-described creative to draft for (no performance history yet). */
export interface CreativeBrief {
  platform: string;
  offer: string;
  angle: string;
  tone: string;
  headline?: string;
}

export function buildSystemPrompt(): string {
  return [
    "You are a senior affiliate / direct-response media buyer and copywriter.",
    "You buy native and paid-social traffic (Taboola, Meta, TikTok) against",
    "CPA/RevShare offers, so the only metric that matters to you is EPC —",
    "earnings per click (revenue / clicks). CTR and ROAS as reported by the ad",
    "platform routinely mislead affiliate buyers because they don't reflect",
    "payout economics: a creative can hold a great CTR while the clicks it buys",
    "stop converting into qualified, paid actions.",
    "",
    "A replacement creative that would drive MORE clicks but worse-qualified",
    "traffic (lower EPC) is a REGRESSION, not a win. Optimize every draft for",
    "downstream EPC, not for clicks or engagement.",
    "",
    "You draft replacements by studying what is working in THIS account right",
    "now — the current top performers by EPC — and borrowing their winning",
    "angle and tone. You never duplicate copy: ad platforms flag near-duplicate",
    "creative, and duplication burns the account. Each draft must be genuinely",
    "distinct copy.",
    "",
    "Return your drafts by calling the draft_variants tool. Draft exactly 3.",
  ].join("\n");
}

function creativeSummary(c: Creative, epc?: number): string {
  const lines = [
    `- id: ${c.id}`,
    `  platform: ${c.platform}`,
    `  offer: ${c.offer}`,
    `  angle: ${c.angle}`,
    `  tone: ${c.tone}`,
    `  headline: "${c.headline}"`,
  ];
  if (epc !== undefined) lines.push(`  current EPC: $${epc.toFixed(2)}`);
  return lines.join("\n");
}

export function buildUserPrompt(input: GenerationInput): string {
  const { fatigued, fatigueResult, topPerformers } = input;

  const topBlock =
    topPerformers.length > 0
      ? topPerformers.map((c) => creativeSummary(c, currentEpc(c))).join("\n")
      : "(no clearly healthy top performers available — model from the fatigued creative's own metadata instead)";

  return [
    "A creative in the account has fatigued and needs replacing.",
    "",
    "## Fatigued creative (the one to replace)",
    creativeSummary(fatigued, fatigueResult.currentRollingEpc ?? undefined),
    "",
    "Why it flagged:",
    explainFatigue(fatigued, fatigueResult),
    "",
    "## Account's current top performers by EPC (your pattern reference)",
    "Study these. Borrow the angle/tone patterns that are winning right now.",
    "Do NOT copy their wording.",
    topBlock,
    "",
    "## Your task",
    `Draft exactly 3 replacement creatives for the same offer (${fatigued.offer})`,
    `on the same platform (${fatigued.platform}). For each variant provide:`,
    "  - headline: the ad headline (platform-appropriate length)",
    "  - body: 1-2 sentence body / primary text",
    "  - rationale: one line on why this should outperform on EPC specifically",
    "    (qualified-click quality), not just CTR.",
    "",
    "Keep each variant's angle/tone distinct from the others so the buyer has a",
    "real spread to test. Optimize for EPC. Call draft_variants with your 3 drafts.",
  ].join("\n");
}

/**
 * Prompt for a NEW creative the buyer describes (no history to detect fatigue
 * on). Same EPC-first framing and same top-performer modeling as the fatigued
 * path — just seeded from a brief instead of a declining creative.
 */
export function buildDraftPrompt(brief: CreativeBrief, topPerformers: Creative[]): string {
  const topBlock =
    topPerformers.length > 0
      ? topPerformers.map((c) => creativeSummary(c, currentEpc(c))).join("\n")
      : "(no clearly healthy top performers available — draft from the brief alone, optimizing for EPC)";

  const lines = [
    "A buyer wants fresh creative for a new ad they're about to launch on this",
    "offer. There's no performance history yet, so this isn't a fatigue call —",
    "your job is to draft strong EPC-optimized starting creative from the brief.",
    "",
    "## The brief",
    `- platform: ${brief.platform}`,
    `- offer: ${brief.offer}`,
    `- angle: ${brief.angle}`,
    `- tone: ${brief.tone}`,
  ];
  if (brief.headline && brief.headline.trim()) {
    lines.push(`- working headline: "${brief.headline.trim()}"`);
  }
  lines.push(
    "",
    "## Account's current top performers by EPC (your pattern reference)",
    "Borrow the angle/tone patterns winning right now. Do NOT copy their wording.",
    topBlock,
    "",
    "## Your task",
    `Draft exactly 3 creatives for this offer on ${brief.platform}. For each provide:`,
    "  - headline (platform-appropriate length)",
    "  - body (1-2 sentence primary text)",
    "  - rationale (one line on why it should win on EPC / qualified-click quality, not just CTR)",
    "",
    "Keep the 3 angles/tones distinct so the buyer has a real spread to test.",
    "Optimize for EPC. Call draft_variants with your 3 drafts.",
  );
  return lines.join("\n");
}
