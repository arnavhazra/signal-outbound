"use client";

import { ArrowRight, AtSign, Fingerprint, MapPin, RefreshCw, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { TechBadge } from "@/components/tech-badge";
import { cx } from "@/lib/cx";
import type { Campaign, Prospect } from "@/lib/types";

const ICONS = [MapPin, Fingerprint, Search, AtSign];

export function WaterfallStage({
  campaign,
  prospect,
  onSelect,
  onOpenHandoff,
}: {
  campaign: Campaign;
  prospect: Prospect;
  onSelect: (id: string) => void;
  onOpenHandoff: () => void;
}) {
  const [run, setRun] = useState(0);
  const [visible, setVisible] = useState(prospect.waterfall.length);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setVisible(prospect.waterfall.length);
      return;
    }
    setVisible(0);
    const timers = prospect.waterfall.map((_, index) =>
      window.setTimeout(() => setVisible(index + 1), 260 * (index + 1)),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [prospect.id, prospect.waterfall, run]);

  const total = prospect.waterfall.reduce((sum, step) => sum + step.latencyMs, 0);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-line bg-panel/80 p-4">
          <div className="label">Offer</div>
          <p className="mt-2 text-sm leading-6">{campaign.offer}</p>
        </div>
        <div className="rounded-xl border border-line bg-panel/80 p-4">
          <div className="label">ICP</div>
          <ul className="mt-2 space-y-1 text-sm leading-6 text-paper/90">
            {campaign.icp.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-line bg-panel/80 p-4">
          <div className="label">Channels</div>
          <p className="mt-2 text-sm leading-6">{campaign.channels.join(" · ")}</p>
          <p className="mt-1 font-mono text-xs text-mute">Calendar · {campaign.calendarProvider}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-2">
          {campaign.prospects.map((item) => {
            const selected = item.id === prospect.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-pressed={selected}
                className={cx(
                  "w-full rounded-xl border p-3 text-left transition",
                  selected ? "border-lime bg-lime/10" : "border-line bg-panel/70 hover:border-mute",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-medium">{item.accountName}</span>
                  <span className="shrink-0 font-mono text-[11px] text-mute">{item.market}</span>
                </div>
                <div className="mt-1 text-xs text-mute">
                  {item.decisionMaker} · {item.title}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {item.badges.map((badge) => (
                    <TechBadge key={badge} label={badge} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="min-w-0 rounded-xl border border-line bg-panel/80 p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="label">Waterfall run · waterfall {prospect.id} · 1017</div>
              <h3 className="mt-1 font-serif text-2xl italic">{prospect.accountName}</h3>
              <p className="mt-1 text-sm text-mute">
                {prospect.decisionMaker}, {prospect.title} · {prospect.email}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRun((value) => value + 1)}
                className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm hover:border-lime"
              >
                <RefreshCw className="h-4 w-4" aria-hidden />
                Replay sources
              </button>
              <button
                type="button"
                onClick={onOpenHandoff}
                className="inline-flex items-center gap-2 rounded-lg bg-lime px-3 py-2 text-sm font-medium text-ink"
              >
                Open 2-agent handoff
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>

          <p className="mt-4 text-sm leading-6 text-mute">
            Recorded source payload. Replay walks the four hops the writer is allowed to cite.{" "}
            <span className="font-mono text-paper">{total} ms</span> across the chain.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="label border-b border-line">
                  <th className="py-2 pr-3 font-normal">Hop</th>
                  <th className="py-2 pr-3 font-normal">Source</th>
                  <th className="py-2 pr-3 font-normal">Signal</th>
                  <th className="py-2 pr-3 font-normal">Latency</th>
                  <th className="py-2 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {prospect.waterfall.map((step, index) => {
                  const Icon = ICONS[index] ?? MapPin;
                  const ready = index < visible;
                  return (
                    <tr key={step.id} className={cx("border-b border-line/80 align-top", ready && "hop")}>
                      <td className="py-3 pr-3 font-mono text-xs text-lime">0{index + 1}</td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2 font-medium">
                          <Icon className="h-4 w-4 shrink-0 text-lime" aria-hidden />
                          {step.source}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className={cx("max-w-md leading-6", ready ? "text-paper" : "text-mute")}>
                          {ready ? step.signal : "Querying source…"}
                        </div>
                        <div className="mt-1 font-mono text-[10px] text-mute">
                          {step.evidenceKeys.join(" · ")}
                        </div>
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs">{ready ? `${step.latencyMs} ms` : "—"}</td>
                      <td className="py-3">
                        <span className={cx("font-mono text-[11px] tracking-wide", ready ? "text-mint" : "text-amber")}>
                          {ready ? "VERIFIED" : "QUEUED"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
