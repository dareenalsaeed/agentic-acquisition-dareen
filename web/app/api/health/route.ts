import { feedStats } from "@/lib/feed";

// Public health check: no research data, no secrets. Reports whether the feed is configured and the size and age of
// the last feed this server instance read, so a slow or oversized feed shows up before it causes trouble.
export function GET() {
  return Response.json(
    {
      ok: true,
      feedConfigured: Boolean(process.env.TRUEGRIT_ACCESS_KEY),
      feedPath: process.env.N8N_FEED_PATH || "truegrit-data",
      lastFeedBytes: feedStats.bytes || null,
      lastFeedAgeSec: feedStats.fetchedAt ? Math.round((Date.now() - feedStats.fetchedAt) / 1000) : null,
      time: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
