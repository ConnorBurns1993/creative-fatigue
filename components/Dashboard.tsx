"use client";

/**
 * Client dashboard. Receives the enriched creatives from the server component
 * and groups them by status. Fatigued creatives come first (they need action);
 * only one is expanded at a time.
 */

import { useState } from "react";
import type { EnrichedCreative } from "@/lib/creatives-data";
import type { FatigueStatus } from "@/lib/fatigue-detection";
import CreativeCard from "./CreativeCard";

const GROUPS: { status: FatigueStatus; title: string; blurb: string }[] = [
  { status: "fatigued", title: "Fatigued — needs action", blurb: "EPC is in a real, sustained decline. Refresh these." },
  { status: "healthy", title: "Healthy", blurb: "EPC holding steady. Leave them running." },
  { status: "too_new", title: "Too new to judge", blurb: "Still ramping — under 5 days of data." },
];

export default function Dashboard({ creatives }: { creatives: EnrichedCreative[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const byStatus = (status: FatigueStatus) => creatives.filter((c) => c.result.status === status);

  return (
    <div className="space-y-10">
      {GROUPS.map(({ status, title, blurb }) => {
        const items = byStatus(status);
        if (items.length === 0) return null;
        const isFatiguedGroup = status === "fatigued";
        return (
          <section key={status} id={`group-${status}`} className="scroll-mt-6">
            <div className="mb-4 flex items-baseline gap-3">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500 dark:bg-zinc-800">
                {items.length}
              </span>
              <span className="text-sm text-zinc-500">{blurb}</span>
            </div>

            <div className={isFatiguedGroup ? "space-y-4" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
              {items.map((data) => (
                <CreativeCard
                  key={data.creative.id}
                  data={data}
                  expanded={selectedId === data.creative.id}
                  onToggle={() =>
                    setSelectedId((cur) => (cur === data.creative.id ? null : data.creative.id))
                  }
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
