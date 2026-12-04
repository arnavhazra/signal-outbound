"use client";

import { cx } from "@/lib/cx";
import type { BookingVerifyResult, EconomicsView } from "@/lib/types";

export type Inspection = {
  source: "live" | "sealed";
  label: string;
  agent_claim: BookingVerifyResult["agent_claim"];
  raw_api_response: BookingVerifyResult["raw_api_response"];
};

export function PipelineStage({
  economics,
  inspection,
  canChooseLive,
  prefer,
  onPrefer,
  strip,
  onStrip,
  loading,
  error,
  result,
}: {
  economics: EconomicsView;
  inspection: Inspection;
  canChooseLive: boolean;
  prefer: "live" | "sealed";
  onPrefer: (value: "live" | "sealed") => void;
  strip: boolean;
  onStrip: (value: boolean) => void;
  loading: boolean;
  error: string | null;
  result: BookingVerifyResult | null;
}) {
  const advance = result?.advance === true;
  const shownRaw = result?.raw_api_response ?? {
    ...inspection.raw_api_response,
    calendar_event_id: strip ? "" : inspection.raw_api_response.calendar_event_id,
  };
  const shownClaim = result?.agent_claim ?? inspection.agent_claim;
  const lead = result?.lead_status ?? "CHECKING";

  const nodes = [
    { id: "reply", label: "Reply in", state: "done" as const },
    { id: "agent", label: "Sub-agent", state: inspection.source === "live" ? "done" : "wait" },
    { id: "cal", label: inspection.raw_api_response.provider, state: shownRaw.calendar_event_id ? "done" : "hold" },
    { id: "diff", label: "Payload diff", state: loading ? "wait" : advance ? "done" : "hold" },
    { id: "book", label: "Meeting booked", state: advance ? "done" : "hold" },
  ];

  return (
    <div className="space-y-5">
      <figure className="rounded-xl border border-lime/30 bg-lime/5 px-4 py-4">
        <figcaption className="label">State verification gate</figcaption>
        <blockquote className="mt-2 max-w-3xl font-serif text-xl leading-snug italic md:text-2xl">
          A lead does not advance on the agent&apos;s summary. The claimed calendar event id must match the raw calendar
          provider payload before status flips to meeting booked.
        </blockquote>
        <p className="mt-2 text-sm text-mute">Applied here to the calendar event id before a lead can become meeting booked.</p>
      </figure>

      <div className="flex flex-wrap items-center gap-2">
        {canChooseLive ? (
          <div className="inline-flex rounded-lg border border-line p-1">
            {(["live", "sealed"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={prefer === value}
                onClick={() => onPrefer(value)}
                className={cx(
                  "rounded-md px-3 py-1.5 text-sm",
                  prefer === value ? "bg-lime text-ink" : "text-mute",
                )}
              >
                {value === "live" ? "Live reply" : "Sealed earlier"}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-mute">
            No live hold yet. Run the Thursday 2:30 thread in Stage 3. A sealed booking is on the diff so the node is
            visible now.
          </p>
        )}
      </div>

      <ol className="grid gap-2 sm:grid-cols-5">
        {nodes.map((node, index) => (
          <li
            key={node.id}
            className={cx(
              "rounded-lg border px-3 py-3",
              node.state === "done" && "border-lime/50 bg-lime/10",
              node.state === "hold" && "border-coral/40 bg-coral/10",
              node.state === "wait" && "border-line bg-panel/70",
            )}
          >
            <div className="font-mono text-[10px] text-mute">0{index + 1}</div>
            <div className="mt-1 text-sm">{node.label}</div>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="label">{inspection.source === "live" ? "Live hold" : "Sealed earlier today"}</div>
          <h3 className="mt-1 text-lg">{inspection.label}</h3>
        </div>
        <div aria-live="polite" className={cx("stamp", advance ? "pass" : "block")}>
          {loading ? "Checking" : lead.toLowerCase().replaceAll("_", " ")}
        </div>
      </div>

      <label className="flex items-start gap-3 rounded-xl border border-line bg-panel/70 p-3 text-sm leading-6">
        <input
          type="checkbox"
          className="mt-1 accent-lime"
          checked={strip}
          onChange={(event) => onStrip(event.target.checked)}
        />
        <span>
          <span className="font-medium">Strip the calendar event id from the raw response.</span>
          <span className="block text-mute">
            The agent still claims the meeting is booked. The diff should refuse to advance the lead.
          </span>
        </span>
      </label>

      {error ? <p className="text-sm text-coral">{error}. The lead was not advanced.</p> : null}
      {result ? <p className="text-sm">{result.summary}</p> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-ink/40 p-4">
          <div className="label">Agent claim</div>
          <pre className="mt-3 overflow-auto font-mono text-[11px] leading-5 text-paper">{JSON.stringify(shownClaim, null, 2)}</pre>
        </section>
        <section className="rounded-xl border border-line bg-ink/40 p-4">
          <div className="label">Raw calendar API response</div>
          <pre className="mt-3 overflow-auto font-mono text-[11px] leading-5 text-lime-2">{JSON.stringify(shownRaw, null, 2)}</pre>
        </section>
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-panel-2">
            <tr className="label">
              <th className="px-3 py-2 font-normal">Field</th>
              <th className="px-3 py-2 font-normal">Claim</th>
              <th className="px-3 py-2 font-normal">Raw API</th>
              <th className="px-3 py-2 font-normal">Diff</th>
            </tr>
          </thead>
          <tbody>
            {(result?.diffs ?? []).map((row) => (
              <tr key={row.field} className="border-t border-line align-top">
                <td className="px-3 py-2 font-mono text-xs">{row.field.replaceAll("_", " ")}</td>
                <td className="px-3 py-2 font-mono text-xs">{row.claim}</td>
                <td className="px-3 py-2 font-mono text-xs">{row.raw}</td>
                <td className="px-3 py-2">
                  <div className={row.match ? "text-mint" : "text-coral"}>{row.match ? "Match" : "Mismatch"}</div>
                  <div className="text-xs text-mute">{row.note}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="rounded-xl border border-line bg-panel/80 p-4">
        <div className="label">Unit economics · this campaign</div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Emails sent" value={economics.sent.toLocaleString("en-US")} note={economics.sentDelta ? `+${economics.sentDelta} released` : "delivered / sent lives beside deliverability"} />
          <Metric label="Deliverability" value={economics.deliverability} note={economics.deliverabilityRatio} />
          <Metric label="Positive reply rate" value={economics.positiveRate} note={`${economics.positiveRatio} · objections and Q1 stay out`} />
          <Metric label="Cost per booked call" value={economics.costPerBooked} note={economics.costRatio} />
        </div>
        <p className="mt-3 text-xs leading-5 text-mute">
          Fixed seat spend stays put. A verified live hold lowers the cost per call. Stripping the event id on a sealed
          meeting previews the cost as if that call had not counted. A failed live diff never enters the booked count.
        </p>
      </section>
    </div>
  );
}

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-lg border border-line bg-ink/30 p-3">
      <div className="label">{label}</div>
      <div className="mt-2 font-mono text-2xl tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-mute">{note}</div>
    </div>
  );
}
