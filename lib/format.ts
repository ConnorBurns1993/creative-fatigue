// Pure formatting helpers shared by server and client (no side effects, no deps).

export const money = (n: number | null | undefined): string =>
  n === null || n === undefined ? "—" : `$${n.toFixed(2)}`;

export const pct = (fraction: number | null | undefined): string =>
  fraction === null || fraction === undefined ? "—" : `${Math.round(fraction * 100)}%`;

export function formatDate(iso: string): string {
  // iso is YYYY-MM-DD; render as "Jun 24" without pulling in a date library.
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (!y || !m || !d) return iso;
  return `${months[m - 1]} ${d}`;
}

export const PLATFORM_LABEL: Record<string, string> = {
  taboola: "Taboola",
  meta: "Meta",
  tiktok: "TikTok",
};
