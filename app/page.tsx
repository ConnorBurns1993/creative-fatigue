import { getEnrichedCreatives } from "@/lib/creatives-data";
import Dashboard from "@/components/Dashboard";
import CustomDraft from "@/components/CustomDraft";

export default function Home() {
  const creatives = getEnrichedCreatives();
  const count = (s: string) => creatives.filter((c) => c.result.status === s).length;

  return (
    <div className="min-h-full bg-zinc-50 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <header className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
            Creative Fatigue → Auto-Refresh
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Detects when ad creative is fatiguing based on <strong>EPC</strong> (earnings per click — revenue ÷ clicks),
            not vanity metrics like CTR. It explains <em>why</em> in plain English and drafts replacement variants
            modeled on the account&rsquo;s current top performers. A human approves before anything ships — this is
            decision-support and drafting, not an auto-redeploy bot.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Stat n={count("fatigued")} label="fatigued" tone="red" />
            <Stat n={count("healthy")} label="healthy" tone="emerald" />
            <Stat n={count("too_new")} label="too new" tone="zinc" />
            <Stat n={creatives.length} label="total creatives" tone="zinc" />
          </div>

          <p className="mt-5 rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs leading-5 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
            <span className="font-medium text-zinc-600 dark:text-zinc-300">Data note:</span> daily performance shown here
            is representative <strong>synthetic</strong> data standing in for a live ad-platform API pull (Taboola / Meta
            / TikTok). The detection logic and generation loop are real.
          </p>
        </header>

        <CustomDraft />

        <Dashboard creatives={creatives} />

        <footer className="mt-12 border-t border-zinc-200 pt-6 text-xs text-zinc-400 dark:border-zinc-800">
          Fatigue rule: current 3-day rolling EPC is &gt;30% below its peak <em>and</em> rolling EPC has declined 3+
          days in a row. Both conditions must hold, which is what keeps day-to-day noise from triggering a flag.
        </footer>
      </div>
    </div>
  );
}

function Stat({ n, label, tone }: { n: number; label: string; tone: "red" | "emerald" | "zinc" }) {
  const toneClass = {
    red: "text-red-600 dark:text-red-400",
    emerald: "text-emerald-600 dark:text-emerald-400",
    zinc: "text-zinc-700 dark:text-zinc-300",
  }[tone];
  return (
    <div className="flex items-baseline gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900">
      <span className={`text-xl font-bold tabular-nums ${toneClass}`}>{n}</span>
      <span className="text-xs text-zinc-500">{label}</span>
    </div>
  );
}
