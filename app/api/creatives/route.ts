import { NextResponse } from "next/server";
import { getEnrichedCreatives } from "@/lib/creatives-data";

// Serves every creative with its computed fatigue status + plain-English
// explanation attached. The detection math runs server-side (lib/fatigue-detection).
export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({ creatives: getEnrichedCreatives() });
}
