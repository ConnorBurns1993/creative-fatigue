/**
 * Mock creative previews that render a creative the way it would actually appear
 * on its platform — a Taboola native "sponsored" widget, a Meta feed post, or a
 * TikTok vertical video. Makes the platform differences tangible.
 *
 * The "image/video" is a deterministic gradient derived from the creative id
 * (no external assets — offline/CSP-safe, and honestly representative, matching
 * the synthetic-data disclaimer). Copy comes from the creative's real metadata.
 */

interface Props {
  platform: string;
  headline: string;
  offer: string;
  seed: string;
  className?: string;
}

function hueFrom(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
  return h;
}

function brandFrom(offer: string): string {
  const w = offer.split(/[^A-Za-z0-9']+/).filter(Boolean)[0] || "Brand";
  return w.charAt(0).toUpperCase() + w.slice(1);
}

/** Deterministic gradient standing in for the ad's image/video frame. */
function mediaStyle(seed: string): React.CSSProperties {
  const h = hueFrom(seed);
  return {
    backgroundImage: `radial-gradient(120% 120% at 25% 15%, hsl(${h} 75% 62%), transparent 55%), linear-gradient(140deg, hsl(${h} 68% 44%), hsl(${(h + 55) % 360} 62% 32%))`,
  };
}

function PlayButton() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/25 backdrop-blur-sm">
      <span className="ml-0.5 border-y-[6px] border-l-[10px] border-y-transparent border-l-white" />
    </span>
  );
}

export default function CreativePreview({ platform, headline, offer, seed, className = "" }: Props) {
  const brand = brandFrom(offer);

  if (platform === "tiktok") {
    return (
      <div className={className}>
        <div
          className="relative mx-auto aspect-[9/16] w-[132px] overflow-hidden rounded-xl shadow-sm"
          style={mediaStyle(seed)}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15" />
          <div className="absolute inset-x-0 top-1.5 text-center text-[9px] font-semibold text-white/90">Sponsored</div>
          <div className="absolute inset-0 flex items-center justify-center">
            <PlayButton />
          </div>
          <div className="absolute bottom-14 right-1.5 flex flex-col items-center gap-2.5 text-white">
            <span className="text-base leading-none">♥</span>
            <span className="text-sm leading-none">💬</span>
            <span className="text-sm leading-none">➤</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 space-y-1 p-2 text-white">
            <p className="text-[11px] font-semibold leading-none">@{brand.toLowerCase()}</p>
            <p className="line-clamp-2 text-[10px] leading-snug">{headline}</p>
            <p className="text-[9px] opacity-80">♫ original sound</p>
            <div className="mt-1 rounded bg-white px-2 py-1 text-center text-[10px] font-semibold text-black">
              Shop now
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (platform === "meta") {
    return (
      <div className={className}>
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white text-left shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-2 p-2.5">
            <div className="h-7 w-7 shrink-0 rounded-full" style={mediaStyle(seed + "a")} />
            <div className="min-w-0">
              <p className="truncate text-[12px] font-semibold text-zinc-900 dark:text-zinc-100">{brand}</p>
              <p className="text-[10px] text-zinc-400">Sponsored · 🌐</p>
            </div>
          </div>
          <p className="line-clamp-2 px-2.5 pb-2 text-[12px] leading-snug text-zinc-800 dark:text-zinc-200">{headline}</p>
          <div className="aspect-[1.91/1] w-full" style={mediaStyle(seed)} />
          <div className="flex items-center justify-between gap-2 bg-zinc-50 p-2.5 dark:bg-zinc-800/60">
            <div className="min-w-0">
              <p className="truncate text-[9px] uppercase tracking-wide text-zinc-400">{brand.toLowerCase()}.co</p>
              <p className="truncate text-[12px] font-semibold text-zinc-900 dark:text-zinc-100">{offer}</p>
            </div>
            <span className="shrink-0 rounded bg-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-700 dark:bg-zinc-700 dark:text-zinc-100">
              Learn More
            </span>
          </div>
        </div>
      </div>
    );
  }

  // taboola (default): native content-discovery widget
  return (
    <div className={className}>
      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white text-left shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="aspect-[16/10] w-full" style={mediaStyle(seed)} />
        <div className="p-2.5">
          <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
            {headline}
          </p>
          <div className="mt-1.5 flex items-center justify-between">
            <p className="text-[10px] uppercase tracking-wide text-zinc-400">Sponsored · {brand}</p>
            <p className="text-[9px] text-zinc-300 dark:text-zinc-600">by Taboola</p>
          </div>
        </div>
      </div>
    </div>
  );
}
