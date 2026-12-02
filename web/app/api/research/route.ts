import { startResearch } from "@/lib/feed";
import { fail, ok } from "@/lib/respond";

const text = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").slice(0, n).trim();
const STATES = new Set(["FL", "GA", "NC", "SC", "VA"]);

// Starts an on-demand search: firms in one city, or one named firm.
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const mode = b.mode === "firm" ? "firm" : "area";
  const state = text(b.state, 2).toUpperCase();
  const input = {
    mode: mode as "area" | "firm",
    state,
    city: text(b.city, 60),
    query: text(b.query, 100),
    name: text(b.name, 120),
    user: text(b.user, 80),
  };
  const problem = !STATES.has(state)
    ? "Pick a state."
    : mode === "firm"
      ? input.name.length < 3
        ? "Enter the firm's name."
        : null
      : !input.city
        ? "Enter a city."
        : !input.query
          ? "Enter what to search for."
          : null;
  if (problem) return Response.json({ error: problem }, { status: 400 });
  try {
    return ok(await startResearch(input));
  } catch (err) {
    return fail(err);
  }
}
