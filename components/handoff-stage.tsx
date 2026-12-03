"use client";

import { ShieldCheck, ShieldX } from "lucide-react";
import { useState } from "react";
import { TechBadge } from "@/components/tech-badge";
import { cx } from "@/lib/cx";
import { claimCount, groundedIcebreaker, renderParts, TAMPA_CLAIM } from "@/lib/sequence";
import type { ClaimPart, Prospect, VerifyResult } from "@/lib/types";

function Parts({
  parts,
  activeKey,
  onActiveKey,
}: {
  parts: ClaimPart[];
  activeKey: string | null;
  onActiveKey: (key: string | null) => void;
}) {
  return (
    <>
      {parts.map((part, index) =>
        part.type === "text" ? (
          <span key={`${part.text}-${index}`}>{part.text}</span>
        ) : (
          <button
            key={`${part.key}-${index}`}
            type="button"
            className="cite"
            data-on={activeKey === part.key}
            onClick={() => onActiveKey(activeKey === part.key ? null : part.key)}
            title={`Bound to ${part.key}`}
          >
            {part.text}
          </button>
        ),
      )}
    </>
  );
}

export function HandoffStage({
  prospect,
  injected,
  onInjected,
  activeKey,
  onActiveKey,
  verify,
  onVerify,
  released,
  onRelease,
}: {
  prospect: Prospect;
  injected: string;
  onInjected: (value: string) => void;
  activeKey: string | null;
  onActiveKey: (key: string | null) => void;
  verify: { loading: boolean; result: VerifyResult | null; error: string | null };
  onVerify: (injectedClaim: string | null) => void;
  released: boolean;
  onRelease: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const raw = JSON.stringify(prospect.evidence, null, 2);
  const passed = verify.result?.gate === "PASS" && verify.result.prospectId === prospect.id;
  const blocked = verify.result?.gate === "BLOCKED" && verify.result.prospectId === prospect.id;
  const bound = claimCount(prospect.sequence);

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label">Selected prospect</div>
          <h3 className="mt-1 font-serif text-2xl italic">{prospect.accountName}</h3>
          <p className="mt-1 text-sm text-mute">
            {prospect.decisionMaker} · {prospect.market} · {prospect.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {prospect.badges.map((badge) => (
            <TechBadge key={badge} label={badge} />
          ))}
        </div>
      </div>

      <p className="text-sm leading-6 text-mute">
        Agent 1 returns the raw enrichment object. Agent 2 may cite a field. It may ignore one. It may not invent one.
        Chips are the only personalized claims. Plain text is the ask.
      </p>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-xl border border-line bg-ink/40 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="label">Agent 1 · Enrichment researcher</div>
              <h4 className="mt-1 text-lg">Raw evidence JSON</h4>
            </div>
            <button type="button" onClick={copyJson} className="rounded-lg border border-line px-3 py-1.5 text-xs">
              {copied ? "Copied" : "Copy JSON"}
            </button>
          </div>
          <div className="mt-4 space-y-1">
            {Object.entries(prospect.evidence).map(([key, value]) => (
              <button
                key={key}
                type="button"
                onClick={() => onActiveKey(activeKey === key ? null : key)}
                className={cx(
                  "flex w-full items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-left font-mono text-xs",
                  activeKey === key ? "bg-lime text-ink" : "hover:bg-panel-2",
                )}
              >
                <span>{key}</span>
                <span className="truncate">{String(value)}</span>
              </button>
            ))}
          </div>
          <pre className="mt-4 max-h-52 overflow-auto rounded-lg border border-line bg-ink p-3 font-mono text-[11px] leading-5 text-lime-2">
            {raw}
          </pre>
        </section>

        <section className="rounded-xl border border-line bg-panel/80 p-4">
          <div className="label">Agent 2 · Sequence composer</div>
          <h4 className="mt-1 text-lg">3-step sequence · {bound} bound claims</h4>
          <div className="mt-4 space-y-4">
            {prospect.sequence.map((step, index) => (
              <article key={step.channel} className="rounded-lg border border-line bg-ink/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="label">
                    0{index + 1} · {step.label}
                  </div>
                  {step.channel === "sms" ? (
                    <div className="font-mono text-[10px] text-mute">{renderParts(step.parts).length} chars</div>
                  ) : null}
                </div>
                {step.subject ? (
                  <p className="mt-2 text-sm leading-6">
                    <span className="text-mute">Subject · </span>
                    <Parts parts={step.subject} activeKey={activeKey} onActiveKey={onActiveKey} />
                  </p>
                ) : null}
                <p className="mt-2 text-[15px] leading-7">
                  <Parts parts={step.parts} activeKey={activeKey} onActiveKey={onActiveKey} />
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-line bg-panel/80 p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="label">Live claim diff · POST /api/verify-sequence</div>
            <h4 className="mt-1 font-serif text-2xl italic">Zero-hallucination gate</h4>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-mute">
              Verify the bound sequence first. Then inject a line the researcher never returned — the Tampa clinic — and
              watch the gate hold the send.
            </p>
          </div>
          {passed ? <div className="stamp pass">Pass</div> : null}
          {blocked ? <div className="stamp block">Blocked</div> : null}
        </div>

        <form
          className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            onVerify(injected);
          }}
        >
          <div>
            <label htmlFor="injected-claim" className="label">
              Unverified claim
            </label>
            <textarea
              id="injected-claim"
              value={injected}
              onChange={(event) => onInjected(event.target.value)}
              rows={2}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  onVerify(injected);
                }
              }}
              className="mt-2 w-full resize-y rounded-lg border border-line bg-ink px-3 py-2 text-sm leading-6 outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                className="text-xs text-lime underline decoration-lime/40 underline-offset-2"
                onClick={() => onInjected(TAMPA_CLAIM)}
              >
                Load Tampa hallucination
              </button>
              <button
                type="button"
                className="text-xs text-lime underline decoration-lime/40 underline-offset-2"
                onClick={() => onInjected(groundedIcebreaker(prospect.evidence))}
              >
                Load a grounded line
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <button
              type="button"
              disabled={verify.loading}
              onClick={() => onVerify(null)}
              className="rounded-lg border border-line px-3 py-2 text-sm disabled:opacity-50"
            >
              {verify.loading ? "Checking…" : "Verify bound sequence"}
            </button>
            <button
              type="submit"
              disabled={verify.loading || injected.trim().length === 0}
              className="rounded-lg bg-coral px-3 py-2 text-sm font-medium text-ink disabled:opacity-50"
            >
              Inject & verify
            </button>
          </div>
        </form>

        <div className="mt-4" aria-live="polite">
          {verify.error ? <p className="text-sm text-coral">{verify.error}</p> : null}
          {verify.result && verify.result.prospectId === prospect.id ? (
            <div className="space-y-3">
              <p className="text-sm leading-6">{verify.result.summary}</p>
              <p className="font-mono text-[11px] text-mute">
                {verify.result.grounded} grounded · {verify.result.blocked} blocked · {verify.result.checkedAt}
              </p>
              <div className="max-h-[420px] overflow-auto rounded-lg border border-line">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="sticky top-0 bg-panel-2">
                    <tr className="label">
                      <th className="px-3 py-2 font-normal">Step</th>
                      <th className="px-3 py-2 font-normal">Claim</th>
                      <th className="px-3 py-2 font-normal">Key</th>
                      <th className="px-3 py-2 font-normal">Evidence</th>
                      <th className="px-3 py-2 font-normal">Verdict</th>
                    </tr>
                  </thead>
                  <tbody>
                    {verify.result.rows.map((row, index) => (
                      <tr key={`${row.step}-${row.claim}-${index}`} className="border-t border-line align-top">
                        <td className="px-3 py-2 text-mute">{row.step}</td>
                        <td className="px-3 py-2">
                          <div>{row.claim}</div>
                          <div className="mt-1 text-xs leading-5 text-mute">{row.reasons.join(" ")}</div>
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">{row.key ?? "—"}</td>
                        <td className="px-3 py-2 font-mono text-xs">{row.evidenceValue ?? "—"}</td>
                        <td className="px-3 py-2">
                          <span
                            className={cx(
                              "inline-flex items-center gap-1 font-mono text-[11px]",
                              row.verdict === "GROUNDED" ? "text-mint" : "text-coral",
                            )}
                          >
                            {row.verdict === "GROUNDED" ? (
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                            ) : (
                              <ShieldX className="h-3.5 w-3.5" aria-hidden />
                            )}
                            {row.verdict}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {blocked ? (
                <div className="rounded-lg border border-coral/40 bg-coral/10 px-3 py-3 text-sm leading-6">
                  Outbound gate held this sequence. Nothing was released.
                  {released ? " An earlier passing diff on this prospect already counted one email." : ""}
                </div>
              ) : null}
              <button
                type="button"
                disabled={!passed || released}
                onClick={onRelease}
                className="rounded-lg bg-lime px-4 py-2 text-sm font-medium text-ink disabled:opacity-40"
              >
                {released ? "Email counted" : "Release email"}
              </button>
            </div>
          ) : (
            <p className="text-sm text-mute">{bound} claims are waiting on the diff. Nothing sends before it runs.</p>
          )}
        </div>
      </section>
    </div>
  );
}
