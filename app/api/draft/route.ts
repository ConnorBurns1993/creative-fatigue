import { NextResponse } from "next/server";
import { generateDraftVariants } from "@/lib/claude-client";
import { getTopPerformers } from "@/lib/creatives-data";

// POST { platform, offer, angle, tone, headline? } -> { variants, modeledOn }
// Drafts EPC-optimized creative for a user-described ad, modeled on the
// account's current top performers. This is the interactive "try it yourself"
// path — it exercises generation without needing a performance history.
const PLATFORMS = ["taboola", "meta", "tiktok"];

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const platform = str(body.platform);
  const offer = str(body.offer);
  const angle = str(body.angle);
  const tone = str(body.tone);
  const headline = str(body.headline);

  if (!PLATFORMS.includes(platform)) {
    return NextResponse.json({ error: "platform must be taboola, meta, or tiktok." }, { status: 400 });
  }
  if (!offer || !angle || !tone) {
    return NextResponse.json({ error: "offer, angle, and tone are required." }, { status: 400 });
  }

  try {
    const topPerformers = getTopPerformers(3);
    const variants = await generateDraftVariants({ platform, offer, angle, tone, headline }, topPerformers);
    return NextResponse.json({
      variants,
      modeledOn: topPerformers.map((c) => ({ id: c.id, headline: c.headline })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed.";
    const status = message.includes("ANTHROPIC_API_KEY") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
