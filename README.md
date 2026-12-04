# Signal Outbound

Outbound automation controls for evidence-bound copy, reply triage, and provider-confirmed booking state.

![Signal Outbound control center](docs/assets/hero.png)

## Run locally in under 2 minutes

```bash
npm ci
npm run dev
```

Open http://localhost:3000. No API keys or login are required. The app runs in deterministic demo mode with checked-in campaign scenarios; live enrichment, inbox, CRM, and calendar accounts are not required.

## Verify

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run smoke
```

`npm test` executes `scripts/self-check.ts`. The suite covers 15 reply classifications, 9 unsupported-claim injection checks, and 3 sealed booking verification cases, plus grounded-sequence and stripped-event-id control paths.

## Why this exists

Outbound automation loses trust when copy cites unsupported facts or when a meeting is marked booked before the calendar provider confirms it. Signal Outbound separates generation from verification so pipeline state changes only after evidence agrees.

The repository does not send email, enrich real prospects, or write to a production CRM. Its scope is the control layer that decides whether those actions may advance.

## System architecture

```mermaid
flowchart LR
  Leads[Lead records] --> Enrich[Enrichment waterfall]
  Enrich --> Claims[Evidence-bound sequence]
  Claims --> Replies[Reply triage]
  Replies --> Hold[Calendar hold]
  Hold --> Diff[Provider payload diff]
  Diff --> State[Qualified or booked state]
  Diff --> Held[Held when evidence is missing]
```

See `docs/ARCHITECTURE.md` and `docs/adr/` for boundaries and tradeoffs.

## Configuration

| Variable | Required | Default | Purpose |
|---|---:|---|---|
| `SIGNAL_ALLOWED_ORIGINS` | No | empty | Comma-separated origins allowed to call JSON endpoints. Empty means same-origin browser use only. |
| `SMOKE_PORT` | No | `3199` | Port used by `npm run smoke`. |

## Layout

| Path | Purpose |
|---|---|
| `lib/` | Campaign scenarios, verification logic, reply triage, and economics |
| `app/api/` | Thin JSON route handlers |
| `components/` | Outbound control-center stages |
| `scripts/self-check.ts` | Deterministic verification suite |
| `scripts/smoke.mjs` | Boot-and-route smoke check |
| `docs/` | Architecture notes, ADRs, and visual proof |
