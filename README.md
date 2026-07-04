# Creative Fatigue → Auto-Refresh

A closed-loop tool for affiliate media buyers. It detects when ad creative is
fatiguing — based on **EPC (earnings per click)**, not vanity metrics like CTR —
explains *why* in plain English, and drafts AI-generated replacement variants
modeled on the account's current top performers. A human approves before
anything goes live.

> Built for the It's Today Media build challenge.

**▶ Live demo:** https://creative-fatigue.vercel.app

---

## 1. What does this tool do?

It watches a portfolio of ad creatives across Taboola, Meta, and TikTok and
flags the ones whose **earnings per click** are in a real, sustained decline —
the signal that a creative has stopped paying for itself, even when its CTR
still looks fine. For each flagged creative it shows the plain-English reasoning
(peak 3-day EPC was \$X on this date, it's now \$Y, a Z% drop sustained over N
days) and then drafts three replacement variants with Claude, each optimized for
EPC and modeled on the angle/tone of whatever is winning in the account right
now. Every draft waits for a human to approve it — this is a decision-support
and drafting tool, **not** an auto-redeploy bot.

## 2. Why did I build this one?

Because I've felt this exact problem, from the buy side.

I run user acquisition for my own apps — Apple Search Ads and AdMob mediation —
and the thing that took me longest to internalize is that the metrics the
platform puts in front of you are not the metrics that decide whether you made
money. A keyword or creative can have a beautiful tap-through rate and still
quietly lose you money once you follow the click all the way down to installs,
retention, and mediation revenue. CTR and even platform-reported ROAS flatter
the top of the funnel; the payout economics live at the bottom. And performance
*decays* — a creative that printed for three weeks starts sliding, and if you're
watching CTR you notice late, after you've already spent into a dying asset.

Affiliate buying is the same shape, only sharper, because the payout is explicit:
**EPC — revenue per click — is the honest number.** So I deliberately built the
detector around EPC, not CTR. A generic "ad fatigue tool" defaults to CTR because
CTR is what every platform hands you. This one refuses to: the whole point is to
catch the creative whose clicks stopped converting into qualified, paid actions
*while the engagement metrics still looked healthy*. The generation step inherits
the same bias — it's told in no uncertain terms that a variant which buys more
clicks but worse-qualified traffic is a regression, not a win.

## 3. What would I build next if this were my full-time job?

The current build is honest about its scope (seeded data, human-in-the-loop, no
live redeploy). Turning it into something I'd trust with real spend:

- **A live EPC pipeline** (the foundation everything else sits on) — and the
  interesting part is that *EPC isn't one number from one place*. It's two sides
  that have to be joined:
  - **Cost side** (impressions, clicks, spend) from the ad-platform reporting
    APIs — Taboola Backstage, Meta Marketing API, TikTok Marketing API.
  - **Revenue side** (conversions, payouts) from the affiliate network / tracker
    (Voluum, RedTrack, Everflow), attributed back to each creative via the
    sub-ID carried in the tracking URL and returned on a server-to-server
    postback. The platform can't tell you this — which is exactly why its CTR and
    ROAS mislead.

  A scheduled sync joins the two on a creative key into the same
  `daily_performance` rows the app already consumes, written to a database
  instead of a JSON file. The genuinely hard parts are operational, not
  algorithmic: **attribution lag** (revenue postbacks land hours-to-days after
  the click, so recent EPC is provisional and revises as it settles),
  **sub-ID plumbing** (if the creative→sub-ID mapping in the URLs is wrong,
  revenue can't be joined to a creative and the whole premise collapses), and
  **clawbacks** from reversed or held conversions. Because EPC is derived on
  read, only the data-access layer (`lib/creatives-data.ts`) changes — detection,
  generation, and the UI are untouched.
- **Staged auto-redeploy with rollback** — the natural next step past
  "human approves a draft." I would *not* jump to full cutover. Start by shifting
  a small slice of traffic (say 10%) to an approved variant, watch its EPC against
  the incumbent with a real significance test, and auto-roll-back if it
  underperforms. Cutover is the last 5%, not the first move.
- **Compliance pre-check on generated copy** — affiliate verticals (supplements,
  finance, insurance) are exactly where a clever headline gets an account banned.
  I'd run generated copy through a policy/claims check *before* it's even shown to
  a human, so the buyer never approves something that gets the account flagged.
- **Cross-platform attribution** — the "top performer" reference set is only as
  good as the attribution behind it. Last-click undervalues creative that drives
  view-through and assisted conversions. A proper multi-touch model would make the
  pattern-reference the generator learns from meaningfully better.

The scope discipline is the point: a working five-step loop that a buyer would
actually use beats a half-built fifteen-feature platform.

---

## How the detection works

EPC is **never stored** in the dataset — it's derived on the fly in
[`lib/fatigue-detection.ts`](lib/fatigue-detection.ts), so that file is the
single visible source of truth for the math. For each creative:

1. Compute daily EPC (`revenue / clicks`, guarding zero-click days).
2. Compute the **3-day rolling average** EPC to smooth day-to-day swings.
3. Find the peak rolling EPC and the date it occurred.
4. If the creative has **< 5 days** of data → `too_new` (don't flag ramping creatives).
5. A creative is **`fatigued`** only if **both** hold:
   - current rolling EPC is **more than 30% below** its peak, **and**
   - rolling EPC has **declined 3+ days in a row**.

Requiring *both* conditions is what separates a real downtrend from noise. The
seeded dataset deliberately includes "noisy but healthy" creatives — big
day-to-day EPC swings with no sustained trend — and they correctly stay
`healthy`, because their rolling average never declines three days straight even
when a naïve first-vs-last comparison looks alarming.

Run the built-in sanity check to see every creative land in its intended bucket:

```bash
npm run sanity
```

## Try it yourself (interactive)

The dashboard has a **"Draft variants for your own creative"** panel: describe an
ad (platform, offer, angle, tone, optional headline) and Claude drafts three
EPC-optimized options modeled on the account's current top performers. It
exercises the generation half live from your own input — deliberately *without*
faking a performance history, because fatigue detection needs real days of EPC
to judge a creative (a brand-new ad correctly reads as "too new"). Detecting
fatigue and drafting a fresh creative are two different jobs, and the UI is
honest about which one it can do on day one.

## Tech stack

- **Next.js** (App Router) + **TypeScript**, deployed on **Vercel**
- **Claude** (Anthropic SDK) called **server-side only** — the API key never
  reaches the client
- **No database** — a seeded JSON file (`data/creatives.json`) is the data layer
- **Tailwind** for styling

## Running locally

```bash
npm install
cp .env.example .env.local     # then add your ANTHROPIC_API_KEY
npm run dev                     # http://localhost:3000
```

The dashboard renders and the fatigue detection works **without** a key. A key
is only needed for the "Generate replacements" button (the Claude call). Without
one, that action returns a clean "API key not set" message rather than crashing.

## Deploying to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Add an `ANTHROPIC_API_KEY` environment variable in the Vercel project settings.
3. Deploy. The app is a standard Next.js App Router project — no extra config.

## The data is synthetic (and the app says so)

`data/creatives.json` is **representative synthetic data** standing in for a live
ad-platform API pull — a normal, expected choice for a short build, and stated
plainly in the UI, not hidden. The fatigue curves are engineered deliberately (a
controlled mix of healthy, fatigued, ramping, and noisy-but-healthy creatives) by
a seeded generator so the demo is unambiguous rather than accidental. Regenerate
it any time:

```bash
npm run gen:data       # rewrites data/creatives.json deterministically
```

## Project structure

```
data/creatives.json          seeded synthetic dataset
lib/fatigue-detection.ts     EPC-based detection — the core, and source of truth
lib/generation-prompt.ts     builds the EPC-focused generation prompt
lib/claude-client.ts         server-only Anthropic SDK wrapper (forced tool use)
lib/creatives-data.ts        loads data + attaches fatigue results
app/api/creatives/route.ts   GET all creatives + computed fatigue status
app/api/generate/route.ts    POST { creative_id } -> 3 replacement variants
app/api/draft/route.ts       POST { platform, offer, angle, tone } -> 3 variants for a custom brief
app/page.tsx                 dashboard (server component)
components/                  Dashboard, CreativeCard, FatigueExplanation, Sparkline,
                            VariantGenerator, VariantList, CustomDraft
scripts/generate-data.mjs    deterministic dataset generator
scripts/sanity-check.ts      asserts every creative classifies as intended
```
