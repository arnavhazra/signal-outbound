"use client";

import { Activity, Radar } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { HandoffStage } from "@/components/handoff-stage";
import { InboxStage } from "@/components/inbox-stage";
import { type Inspection, PipelineStage } from "@/components/pipeline-stage";
import { WaterfallStage } from "@/components/waterfall-stage";
import { CAMPAIGNS } from "@/lib/campaigns";
import { computeEconomics } from "@/lib/economics";
import { cx } from "@/lib/cx";
import { TAMPA_CLAIM } from "@/lib/sequence";
import type { BookingVerifyResult, CampaignId, ReplyAgentResult, VerifyResult } from "@/lib/types";

const STAGES = [
  { id: 1 as const, num: "01", title: "Waterfall", detail: "ICP strategy & multi-source enrichment" },
  { id: 2 as const, num: "02", title: "Handoff", detail: "Researcher → sequence composer" },
  { id: 3 as const, num: "03", title: "Replies", detail: "Reply triage & objection sub-agent" },
  { id: 4 as const, num: "04", title: "Booking", detail: "Verified calendar & pipeline attribution" },
];

type StageId = (typeof STAGES)[number]["id"];

export function ControlCenter() {
  const [campaignId, setCampaignId] = useState<CampaignId>("a");
  const [stage, setStage] = useState<StageId>(1);
  const [prospectId, setProspectId] = useState(CAMPAIGNS[0].prospects[0].id);
  const [threadId, setThreadId] = useState(CAMPAIGNS[0].threads[0].id);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [injected, setInjected] = useState(TAMPA_CLAIM);
  const [verify, setVerify] = useState<{ loading: boolean; result: VerifyResult | null; error: string | null }>({
    loading: false,
    result: null,
    error: null,
  });
  const [releasedIds, setReleasedIds] = useState<string[]>([]);
  const [positiveIds, setPositiveIds] = useState<string[]>([]);
  const [replies, setReplies] = useState<Record<string, ReplyAgentResult>>({});
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [prefer, setPrefer] = useState<"live" | "sealed">("sealed");
  const [strip, setStrip] = useState(false);
  const [bookingCache, setBookingCache] = useState<Record<string, BookingVerifyResult>>({});
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const verifyReq = useRef(0);

  const campaign = CAMPAIGNS.find((item) => item.id === campaignId) ?? CAMPAIGNS[0];
  const prospect = campaign.prospects.find((item) => item.id === prospectId) ?? campaign.prospects[0];
  const thread = campaign.threads.find((item) => item.id === threadId) ?? campaign.threads[0];

  const liveReply = campaign.threads
    .map((item) => replies[item.id])
    .filter((item): item is ReplyAgentResult => Boolean(item?.calendar))
    .at(-1);

  const inspection: Inspection = useMemo(() => {
    if (prefer === "live" && liveReply?.calendar) {
      const owner = campaign.prospects.find((item) => item.id === liveReply.prospectId);
      return {
        source: "live",
        label: owner ? `${owner.decisionMaker} · ${owner.accountName}` : liveReply.prospectId,
        agent_claim: liveReply.calendar.agent_claim,
        raw_api_response: liveReply.calendar.raw_api_response,
      };
    }
    return {
      source: "sealed",
      label: campaign.sealed.label,
      agent_claim: campaign.sealed.agent_claim,
      raw_api_response: campaign.sealed.raw_api_response,
    };
  }, [campaign, liveReply, prefer]);

  const bookingKey = `${campaign.id}:${inspection.source}:${inspection.agent_claim.calendar_event_id}:${strip}`;
  const booking = bookingCache[bookingKey] ?? null;

  useEffect(() => {
    const controller = new AbortController();
    setBookingLoading(true);
    setBookingError(null);
    fetch("/api/verify-booking", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        source: inspection.source,
        stripEventId: strip,
        agent_claim: inspection.agent_claim,
        raw_api_response: inspection.raw_api_response,
      }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as BookingVerifyResult & { error?: string };
        if (!res.ok) throw new Error(data.error || `Diff failed (${res.status})`);
        setBookingCache((current) => ({ ...current, [bookingKey]: data }));
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setBookingError(error instanceof Error ? error.message : "Diff failed");
      })
      .finally(() => {
        if (!controller.signal.aborted) setBookingLoading(false);
      });
    return () => controller.abort();
  }, [bookingKey, inspection, strip]);

  const bookedDelta = !booking ? 0 : booking.source === "live" ? (booking.advance ? 1 : 0) : booking.advance ? 0 : -1;
  const economics = computeEconomics(campaign.economics, {
    sent: campaign.prospects.filter((item) => releasedIds.includes(item.id)).length,
    positive: campaign.threads.filter((item) => positiveIds.includes(item.id)).length,
    bookedDelta,
  });

  function selectCampaign(id: CampaignId) {
    const next = CAMPAIGNS.find((item) => item.id === id) ?? CAMPAIGNS[0];
    const hasLive = next.threads.some((item) => replies[item.id]?.calendar);
    setCampaignId(id);
    setProspectId(next.prospects[0].id);
    setThreadId(next.threads[0].id);
    setActiveKey(null);
    setVerify({ loading: false, result: null, error: null });
    setPrefer(hasLive ? "live" : "sealed");
    setStrip(false);
    setBookingError(null);
    setReplyError(null);
  }

  function selectProspect(id: string) {
    setProspectId(id);
    setActiveKey(null);
    setVerify({ loading: false, result: null, error: null });
  }

  async function runVerify(injectedClaim: string | null) {
    const requestId = verifyReq.current + 1;
    verifyReq.current = requestId;
    setVerify({ loading: true, result: null, error: null });
    try {
      const res = await fetch("/api/verify-sequence", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          prospectId: prospect.id,
          injectedClaim: injectedClaim ?? "",
        }),
      });
      const data = (await res.json()) as VerifyResult & { error?: string };
      if (requestId !== verifyReq.current) return;
      if (!res.ok) throw new Error(data.error || `Verify failed (${res.status})`);
      setVerify({ loading: false, result: data, error: null });
    } catch (error) {
      if (requestId !== verifyReq.current) return;
      setVerify({
        loading: false,
        result: null,
        error: error instanceof Error ? error.message : "Verify failed",
      });
    }
  }

  async function runReply() {
    setReplyLoading(true);
    setReplyError(null);
    try {
      const res = await fetch("/api/reply-agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ threadId: thread.id }),
      });
      const data = (await res.json()) as ReplyAgentResult & { error?: string };
      if (!res.ok) throw new Error(data.error || `Reply agent failed (${res.status})`);
      setReplies((current) => ({ ...current, [thread.id]: data }));
      if (data.countsAsPositive) {
        setPositiveIds((current) => (current.includes(thread.id) ? current : [...current, thread.id]));
      }
      if (data.calendar) {
        setPrefer("live");
        setStrip(false);
      }
    } catch (error) {
      setReplyError(error instanceof Error ? error.message : "Reply agent failed");
    } finally {
      setReplyLoading(false);
    }
  }

  const activeStage = STAGES.find((item) => item.id === stage) ?? STAGES[0];

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-8 md:py-8">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <Radar className="h-5 w-5 text-lime" aria-hidden />
            <p className="font-mono text-[11px] tracking-[0.22em] text-lime">SIGNAL OUTBOUND</p>
          </div>
          <h1 className="mt-1 font-serif text-5xl italic leading-none text-paper md:text-6xl">Signal</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-mute">
            Autonomous outbound control center. Four stages, one loop: enrich, write only what the payload can prove,
            triage the reply, and book nothing the calendar API did not confirm.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-3 py-1.5 text-sm text-lime">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-lime" />
          </span>
          <Activity className="h-4 w-4" aria-hidden />
          Demo mode · 4 stages armed
        </div>
      </header>

      <section className="mt-6 grid gap-3 lg:grid-cols-3" aria-label="Campaigns">
        {CAMPAIGNS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === campaign.id}
            onClick={() => selectCampaign(item.id)}
            className={cx(
              "rounded-xl border p-4 text-left",
              item.id === campaign.id ? "border-lime bg-lime/10" : "border-line bg-panel/70 hover:border-mute",
            )}
          >
            <div className="label">Campaign {item.code}</div>
            <div className="mt-2 text-sm leading-6">{item.name}</div>
          </button>
        ))}
      </section>

      <section className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Unit economics">
        <Stat label="Emails sent" value={economics.sent.toLocaleString("en-US")} note={economics.sentDelta ? `+${economics.sentDelta} this session` : "MX-verified sends"} />
        <Stat label="Deliverability" value={economics.deliverability} note={economics.deliverabilityRatio} />
        <Stat label="Positive reply rate" value={economics.positiveRate} note={economics.positiveRatio} />
        <Stat label="Cost per booked call" value={economics.costPerBooked} note={economics.costRatio} />
      </section>

      <nav className="mt-6 overflow-x-auto" aria-label="Stages">
        <ol className="flex min-w-[720px] gap-2">
          {STAGES.map((item, index) => (
            <li key={item.id} className="flex-1">
              <button
                type="button"
                aria-current={stage === item.id ? "step" : undefined}
                onClick={() => setStage(item.id)}
                className={cx(
                  "w-full rounded-xl border px-3 py-3 text-left",
                  stage === item.id ? "border-lime bg-panel" : "border-line bg-panel/50 hover:border-mute",
                )}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-serif text-xl italic text-lime">{item.num}</span>
                  {index < STAGES.length - 1 ? <span className="text-mute">—</span> : null}
                </div>
                <div className="mt-1 text-sm font-medium">{item.title}</div>
                <div className="mt-1 text-xs leading-5 text-mute">{item.detail}</div>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <section className="mt-4 rounded-2xl border border-line bg-panel/55 p-4 md:p-6">
        <div className="mb-5">
          <div className="label">Stage {activeStage.num}</div>
          <h2 className="mt-1 font-serif text-3xl italic">{activeStage.detail}</h2>
        </div>
        {stage === 1 ? (
          <WaterfallStage
            campaign={campaign}
            prospect={prospect}
            onSelect={selectProspect}
            onOpenHandoff={() => setStage(2)}
          />
        ) : null}
        {stage === 2 ? (
          <HandoffStage
            prospect={prospect}
            injected={injected}
            onInjected={setInjected}
            activeKey={activeKey}
            onActiveKey={setActiveKey}
            verify={verify}
            onVerify={runVerify}
            released={releasedIds.includes(prospect.id)}
            onRelease={() => setReleasedIds((current) => (current.includes(prospect.id) ? current : [...current, prospect.id]))}
          />
        ) : null}
        {stage === 3 ? (
          <InboxStage
            campaign={campaign}
            threadId={thread.id}
            onSelect={(id) => {
              setThreadId(id);
              setReplyError(null);
            }}
            result={replies[thread.id] ?? null}
            loading={replyLoading}
            error={replyError}
            onRun={runReply}
            onOpenPipeline={() => setStage(4)}
          />
        ) : null}
        {stage === 4 ? (
          <PipelineStage
            economics={economics}
            inspection={inspection}
            canChooseLive={Boolean(liveReply?.calendar)}
            prefer={prefer === "live" && liveReply?.calendar ? "live" : "sealed"}
            onPrefer={setPrefer}
            strip={strip}
            onStrip={setStrip}
            loading={bookingLoading}
            error={bookingError}
            result={booking}
          />
        ) : null}
      </section>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
        <p>Demo mode · add API keys in .env for live execution. Enrichment payloads are recorded runs; verification executes locally.</p>
        <p className="font-mono">/api/health</p>
      </footer>
    </main>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-xl border border-line bg-panel/80 px-3 py-3">
      <div className="label">{label}</div>
      <div key={value} className="tick mt-2 font-mono text-2xl tabular-nums md:text-3xl">
        {value}
      </div>
      <div className="mt-1 truncate font-mono text-[11px] text-mute">{note}</div>
    </div>
  );
}
