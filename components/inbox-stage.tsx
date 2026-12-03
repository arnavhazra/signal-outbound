"use client";

import { ArrowRight, Linkedin, Mail, MessageSquare } from "lucide-react";
import { cx } from "@/lib/cx";
import type { Campaign, ReplyAgentResult, ReplyChannel } from "@/lib/types";

const CHANNEL_ICON: Record<ReplyChannel, typeof Mail> = {
  email: Mail,
  linkedin: Linkedin,
  sms: MessageSquare,
};

export function InboxStage({
  campaign,
  threadId,
  onSelect,
  result,
  loading,
  error,
  onRun,
  onOpenPipeline,
}: {
  campaign: Campaign;
  threadId: string;
  onSelect: (id: string) => void;
  result: ReplyAgentResult | null;
  loading: boolean;
  error: string | null;
  onRun: () => void;
  onOpenPipeline: () => void;
}) {
  const thread = campaign.threads.find((item) => item.id === threadId) ?? campaign.threads[0];
  const prospect = campaign.prospects.find((item) => item.id === thread.prospectId);
  const Icon = CHANNEL_ICON[thread.channel];

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="space-y-2">
        <div className="label">Inbound · {campaign.verticalLabel}</div>
        {campaign.threads.map((item) => {
          const person = campaign.prospects.find((prospectItem) => prospectItem.id === item.prospectId);
          const ItemIcon = CHANNEL_ICON[item.channel];
          const ran = result?.threadId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-pressed={item.id === thread.id}
              className={cx(
                "w-full rounded-xl border p-3 text-left",
                item.id === thread.id ? "border-lime bg-lime/10" : "border-line bg-panel/70 hover:border-mute",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-medium">
                  <ItemIcon className="h-3.5 w-3.5" aria-hidden />
                  {person?.decisionMaker.replace(/^Dr\.\s+/i, "").split(/\s+/)[0]}
                </span>
                <span className="font-mono text-[10px] text-mute">{item.ago}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-mute">{item.body}</p>
              {ran ? <div className="mt-2 font-mono text-[10px] text-lime">{result?.intentLabel}</div> : null}
            </button>
          );
        })}
      </div>

      <div className="min-w-0 space-y-4">
        <article className="rounded-xl border border-line bg-panel/80 p-4 md:p-5">
          <div className="flex items-center gap-2 text-sm text-mute">
            <Icon className="h-4 w-4 text-lime" aria-hidden />
            <span className="uppercase tracking-wide">{thread.channel}</span>
            <span>·</span>
            <span>
              {prospect?.decisionMaker} · {prospect?.accountName}
            </span>
            <span className="ml-auto font-mono text-[11px]">{thread.ago}</span>
          </div>
          <p className="mt-4 font-serif text-2xl leading-snug italic md:text-3xl">“{thread.body}”</p>
          <button
            type="button"
            onClick={onRun}
            disabled={loading}
            className="mt-5 rounded-lg bg-lime px-4 py-3 text-sm font-medium text-ink disabled:opacity-50"
          >
            {loading ? "Reading the reply…" : "Run Reply Sub-Agent (/api/reply-agent)"}
          </button>
          {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}
        </article>

        {result && result.threadId === thread.id ? (
          <div className="space-y-4" aria-live="polite">
            <div className="grid gap-4 lg:grid-cols-2">
              <section className="rounded-xl border border-line bg-panel/80 p-4">
                <div className="label">Sub-agent decision</div>
                <h4 className="mt-2 text-xl">{result.intentLabel}</h4>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink">
                  <div className="h-full bg-lime" style={{ width: `${Math.round(result.confidence * 100)}%` }} />
                </div>
                <p className="mt-2 font-mono text-[11px] text-mute">
                  confidence {result.confidence.toFixed(2)} · matched “{result.matchedSpan}”
                </p>
                <dl className="mt-4 space-y-2 text-sm">
                  <div>
                    <dt className="label">Playbook</dt>
                    <dd className="mt-1">
                      {result.playbookTitle}
                      <div className="font-mono text-[11px] text-mute">{result.playbookId}</div>
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Action</dt>
                    <dd className="mt-1">
                      {result.action}
                      <div className="text-mute">{result.actionLabel}</div>
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Positive reply</dt>
                    <dd className="mt-1">{result.countsAsPositive ? "Yes — counted in the rate" : "No — held out of the rate"}</dd>
                  </div>
                </dl>
                <p className="mt-4 text-sm leading-6 text-mute">{result.rationale}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {result.evidenceChecked.map((key) => (
                    <span key={key} className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] text-lime-2">
                      {key}
                    </span>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-line bg-ink/40 p-4">
                <div className="label">Raw sub-agent response</div>
                <pre className="mt-3 max-h-[420px] overflow-auto font-mono text-[11px] leading-5 text-lime-2">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </section>
            </div>

            <section className="rounded-xl border border-line bg-panel/80 p-4">
              <div className="label">Draft</div>
              <p className="mt-2 text-[15px] leading-7">{result.draft}</p>
              {result.proposedSlots.length > 0 ? (
                <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                  {result.proposedSlots.map((slot) => (
                    <li key={slot.iso} className="rounded-lg border border-line px-3 py-2 font-mono text-xs">
                      {slot.label}
                    </li>
                  ))}
                </ul>
              ) : null}
              {result.nurtureOn ? (
                <p className="mt-4 font-mono text-xs text-amber">Nurture date {result.nurtureOn} · no calendar hold</p>
              ) : null}
              {result.calendar ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-lime/30 bg-lime/10 px-3 py-3">
                  <div>
                    <div className="label">Calendar API returned an event</div>
                    <p className="mt-1 font-mono text-xs">
                      {result.calendar.raw_api_response.calendar_event_id} · pending payload diff
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenPipeline}
                    className="inline-flex items-center gap-2 rounded-lg bg-lime px-3 py-2 text-sm font-medium text-ink"
                  >
                    Open the diff
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ) : null}
            </section>
          </div>
        ) : (
          <p className="text-sm text-mute">
            Five replies are sitting in the inbox. The sub-agent classifies intent, checks the {campaign.vertical} playbook, and only proposes a calendar hold when the prospect names a time.
          </p>
        )}
      </div>
    </div>
  );
}
