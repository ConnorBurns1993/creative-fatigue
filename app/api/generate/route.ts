import { NextResponse } from "next/server";
import { generateVariants } from "@/lib/claude-client";
import { getCreativeById, getTopPerformers } from "@/lib/creatives-data";
import { detectFatigue } from "@/lib/fatigue-detection";

// POST { creative_id } -> { variants: [ {headline, body, rationale} x3 ] }
// Calls Claude server-side to draft EPC-optimized replacements.
export async function POST(request: Request) {
  let creativeId: unknown;
  try {
    const body = await request.json();
    creativeId = body?.creative_id;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof creativeId !== "string") {
    return NextResponse.json({ error: "creative_id (string) is required." }, { status: 400 });
  }

  const fatigued = getCreativeById(creativeId);
  if (!fatigued) {
    return NextResponse.json({ error: `No creative found with id "${creativeId}".` }, { status: 404 });
  }

  try {
    // Top performers exclude the fatigued creative itself (it's not healthy).
    const topPerformers = getTopPerformers(3).filter((c) => c.id !== creativeId);
    const variants = await generateVariants({
      fatigued,
      fatigueResult: detectFatigue(fatigued),
      topPerformers,
    });
    return NextResponse.json({ variants });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed.";
    // Surface a clean message (e.g. missing API key) to the UI without a stack trace.
    const status = message.includes("ANTHROPIC_API_KEY") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
