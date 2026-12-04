# Architecture

Signal Outbound separates outbound automation into evidence-producing stages and state-changing gates. The browser control center exercises the same TypeScript verification functions exposed by the route handlers.

```mermaid
flowchart LR
  leads[Lead records] --> enrich[Enrichment waterfall]
  enrich --> claims[Evidence-bound sequence]
  claims --> replies[Reply triage]
  replies --> hold[Calendar hold]
  hold --> diff[Provider payload diff]
  diff --> status[Qualified or booked state]
  diff --> blocked[Held state when evidence is missing]
```

## Boundaries

- `lib/` owns campaign fixtures, enrichment behavior, sequence verification, reply classification, booking verification, and unit economics.
- `app/api/` is a thin transport layer over those functions. It does not call live enrichment, email, CRM, or calendar providers.
- `components/` renders the operator workflow and keeps raw provider payloads in inspector panels.
- `scripts/self-check.ts` is the regression harness for unsupported claims, reply classification, and booking proof.

## Failure handling

Unsupported personalization fails before send. Missing or stripped calendar event evidence prevents the booked state. Malformed replies stay visible instead of entering pipeline metrics. Live-provider integration is deliberately outside the public demo boundary.
