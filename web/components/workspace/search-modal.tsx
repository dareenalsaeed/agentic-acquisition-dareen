"use client";

// "Run a search": starts new research in n8n from the workspace. Two kinds:
// firms in one city (a Google Maps search through SerpApi and Apify), or one
// named firm. n8n answers at once and researches in the background; new firms
// reach the workspace when the run and the attorney-count pass finish.
import { CircleAlert, CircleCheck } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { getProfile, startSearch, type PendingSearch } from "@/lib/api";
import { STATE_OPTIONS } from "@/lib/profile";
import { PathLabel } from "../ui";
import { useFocusTrap } from "../use-focus-trap";

export type SearchMode = "area" | "firm";

const PHRASES = [
  "insurance defense law firm",
  "insurance defense litigation attorneys",
  "workers compensation defense attorneys",
  "liability defense law firm",
  "medical malpractice defense attorneys",
  "trucking defense attorneys",
];

export function SearchModal({
  initialMode = "area",
  initialName = "",
  onStarted,
  onClose,
}: {
  initialMode?: SearchMode;
  initialName?: string;
  onStarted: (s: PendingSearch) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<SearchMode>(initialMode);
  const [state, setState] = useState(() => getProfile()?.states?.[0] ?? "FL");
  const [city, setCity] = useState("");
  const [query, setQuery] = useState(PHRASES[0]!);
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [started, setStarted] = useState<PendingSearch | null>(null);
  useFocusTrap(ref, true, onClose);

  const canSubmit = mode === "firm" ? name.trim().length >= 3 : Boolean(city.trim() && query.trim());

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setErr(null);
    try {
      const s = await startSearch({
        mode,
        state,
        city: city.trim(),
        query: mode === "area" ? query.trim() : undefined,
        name: mode === "firm" ? name.trim() : undefined,
        user: getProfile()?.name ?? "",
      });
      setStarted(s);
      onStarted(s);
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="modal" role="dialog" aria-modal="true" aria-labelledby="search-title">
        <div className="modal-head">
          <PathLabel parts={["Workspace", "New research"]} />
          <button type="button" className="close-x" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="modal-body">
          <h2 id="search-title">Run a search</h2>
          {started ? (
            <>
              <div className="alert" role="status">
                <CircleCheck size={15} strokeWidth={1.5} />
                <span>
                  Search started: {started.label}. The agent is finding firms, reading their websites, scoring them and
                  counting attorneys. New firms appear in the workspace in about 10–30 minutes.
                </span>
              </div>
              <button type="button" className="button" onClick={onClose} data-autofocus>
                Back to the workspace <span aria-hidden>→</span>
              </button>
            </>
          ) : (
            <>
              <p>Send the research agent to find new firms. It runs in the background, so you can keep working.</p>
              <div className="tabs" role="tablist" aria-label="Kind of search">
                <button type="button" role="tab" aria-selected={mode === "area"} onClick={() => setMode("area")}>
                  Firms in a city
                </button>
                <button type="button" role="tab" aria-selected={mode === "firm"} onClick={() => setMode("firm")}>
                  One firm by name
                </button>
              </div>
              <form onSubmit={submit}>
                {mode === "firm" && (
                  <div className="field">
                    <label htmlFor="search-name">Firm name</label>
                    <input
                      id="search-name"
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Hall Booth Smith"
                      autoComplete="off"
                      data-autofocus
                    />
                  </div>
                )}
                <div className="field">
                  <label htmlFor="search-state">State</label>
                  <select id="search-state" className="select" value={state} onChange={(e) => setState(e.target.value)}>
                    {STATE_OPTIONS.map((o) => (
                      <option key={o.code} value={o.code}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="search-city">{mode === "firm" ? "City (optional)" : "City"}</label>
                  <input
                    id="search-city"
                    className="input"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Charlotte"
                    autoComplete="off"
                    {...(mode === "area" ? { "data-autofocus": true } : {})}
                  />
                </div>
                {mode === "area" && (
                  <div className="field">
                    <label htmlFor="search-query">Search for</label>
                    <input
                      id="search-query"
                      className="input"
                      list="search-phrases"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      autoComplete="off"
                    />
                    <datalist id="search-phrases">
                      {PHRASES.map((p) => (
                        <option key={p} value={p} />
                      ))}
                    </datalist>
                  </div>
                )}
                {err && (
                  <div className="alert" role="alert">
                    <CircleAlert size={15} strokeWidth={1.5} /> <span>{err}</span>
                  </div>
                )}
                <button type="submit" className="button" disabled={busy || !canSubmit}>
                  {busy ? (
                    <>
                      <span className="spinner small" aria-hidden /> Starting…
                    </>
                  ) : (
                    <>
                      Start search <span aria-hidden>→</span>
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
