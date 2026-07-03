import Image from "next/image";
import { getEnrichedCreatives } from "@/lib/creatives-data";
import Dashboard from "@/components/Dashboard";
import CustomDraft from "@/components/CustomDraft";
import logo from "@/public/logo.png";

export default function Home() {
  const creatives = getEnrichedCreatives();
  const count = (s: string) => creatives.filter((c) => c.result.status === s).length;

  return (
    <div className="min-h-full">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <header className="mb-8">
          <h1 className="sr-only">Creative Fatigue — ad creative fatigue detection by EPC</h1>

          <div
            className="mb-6 flex items-center justify-center px-6 py-16"
            style={{
              // Green glow (left) + red glow (right) over a dark vignette. Pixel radii
              // sized to fade fully to transparent before every edge, so the hero
              // bleeds into the page with no box and no border.
              background: [
                "radial-gradient(330px 190px at 34% 47%, rgba(16,185,129,0.13), transparent 72%)",
                "radial-gradient(330px 190px at 66% 47%, rgba(244,63,94,0.13), transparent 72%)",
                "radial-gradient(470px 175px at 50% 47%, rgba(4,5,8,0.96) 0%, rgba(4,5,8,0.6) 42%, transparent 100%)",
              ].join(", "),
            }}
          >
            <Image
              src={logo}
              alt="Creative Fatigue — track fatigue, get insights, take action"
              priority
              sizes="(max-width: 640px) 88vw, 460px"
              className="h-auto w-full max-w-md drop-shadow-[0_0_26px_rgba(16,185,129,0.22)]"
            />
          </div>

          <p className="max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Detects when ad creative is fatiguing based on <strong>EPC</strong> (earnings per click — revenue ÷ clicks),
            not vanity metrics like CTR. It explains <em>why</em> in plain English and drafts replacement variants
            modeled on the account&rsquo;s current top performers. A human approves before anything ships — this is
            decision-support and drafting, not an auto-redeploy bot.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Stat n={count("fatigued")} label="fatigued" tone="red" href="#group-fatigued" />
            <Stat n={count("healthy")} label="healthy" tone="emerald" href="#group-healthy" />
            <Stat n={count("too_new")} label="too new" tone="zinc" href="#group-too_new" />
            <Stat n={creatives.length} label="total creatives" tone="zinc" />
          </div>

          <p className="mt-5 rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs leading-5 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
            <span className="font-medium text-zinc-600 dark:text-zinc-300">Data note:</span> daily performance shown here
            is representative <strong>synthetic</strong> data. In production each row would be a <strong>database join</strong> —
            impression / click / spend data pulled from the ad platform (Taboola / Meta / TikTok) merged with conversion /
            revenue data from the affiliate / revenue platform on a shared creative key, since EPC needs both sides. The
            detection logic and generation loop are real.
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

function Stat({
  n,
  label,
  tone,
  href,
}: {
  n: number;
  label: string;
  tone: "red" | "emerald" | "zinc";
  href?: string;
}) {
  const toneClass = {
    red: "text-red-600 dark:text-red-400",
    emerald: "text-emerald-600 dark:text-emerald-400",
    zinc: "text-zinc-700 dark:text-zinc-300",
  }[tone];
  const base =
    "flex items-baseline gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900";
  const inner = (
    <>
      <span className={`text-xl font-bold tabular-nums ${toneClass}`}>{n}</span>
      <span className="text-xs text-zinc-500">{label}</span>
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        className={`${base} cursor-pointer transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:hover:border-zinc-700 dark:hover:bg-zinc-800`}
      >
        {inner}
      </a>
    );
  }
  return <div className={base}>{inner}</div>;
}
