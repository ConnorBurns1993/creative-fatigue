/**
 * Thin server-side wrapper around the Anthropic SDK.
 *
 * SERVER-ONLY. This module reads ANTHROPIC_API_KEY from the environment and is
 * imported exclusively from API route handlers (app/api/**) — the key never
 * reaches the client bundle.
 *
 * Structured output is obtained via *forced tool use*: we declare a
 * `draft_variants` tool with a strict input schema and force tool_choice, so
 * the model's response comes back as a validated tool_use.input object rather
 * than free-form text we'd have to parse and hope is valid JSON.
 */

import Anthropic from "@anthropic-ai/sdk";
import {
  buildSystemPrompt,
  buildUserPrompt,
  buildDraftPrompt,
  type GenerationInput,
  type CreativeBrief,
} from "./generation-prompt";
import type { Creative } from "./fatigue-detection";

// Default to the most capable model; overridable via env for cost/latency tuning.
const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";

export interface Variant {
  headline: string;
  body: string;
  rationale: string;
}

const DRAFT_TOOL: Anthropic.Tool = {
  name: "draft_variants",
  description: "Return exactly 3 drafted replacement creatives, optimized for EPC.",
  input_schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      variants: {
        type: "array",
        description: "Exactly 3 replacement creative drafts.",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            headline: { type: "string", description: "The ad headline." },
            body: { type: "string", description: "1-2 sentence body / primary text." },
            rationale: {
              type: "string",
              description: "One line on why this should outperform on EPC (qualified-click quality), not just CTR.",
            },
          },
          required: ["headline", "body", "rationale"],
        },
      },
    },
    required: ["variants"],
  },
};

let cachedClient: Anthropic | null = null;

function getClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local (see .env.example) before generating variants.",
    );
  }
  if (!cachedClient) cachedClient = new Anthropic();
  return cachedClient;
}

function isVariant(v: unknown): v is Variant {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.headline === "string" && typeof o.body === "string" && typeof o.rationale === "string";
}

/** Shared call: force the draft_variants tool and return validated variants. */
async function runDraft(userPrompt: string): Promise<Variant[]> {
  const client = getClient();

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: buildSystemPrompt(),
    tools: [DRAFT_TOOL],
    tool_choice: { type: "tool", name: "draft_variants" },
    messages: [{ role: "user", content: userPrompt }],
  });

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
  );
  if (!toolUse) {
    throw new Error("Model did not return a draft_variants tool call.");
  }

  const raw = (toolUse.input as { variants?: unknown }).variants;
  if (!Array.isArray(raw)) {
    throw new Error("draft_variants returned no variants array.");
  }

  const variants = raw.filter(isVariant).slice(0, 3);
  if (variants.length === 0) {
    throw new Error("draft_variants returned no well-formed variants.");
  }
  return variants;
}

/** Draft replacements for a fatigued creative. */
export function generateVariants(input: GenerationInput): Promise<Variant[]> {
  return runDraft(buildUserPrompt(input));
}

/** Draft creative for a brief the user describes (no fatigue history). */
export function generateDraftVariants(brief: CreativeBrief, topPerformers: Creative[]): Promise<Variant[]> {
  return runDraft(buildDraftPrompt(brief, topPerformers));
}

export { MODEL };
