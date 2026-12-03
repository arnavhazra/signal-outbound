# Signal Outbound

Outbound control system that separates enrichment, claim verification, reply triage, and provider-confirmed booking state.

## Run

```bash
npm ci
npm run dev
```

## Test

```bash
npx tsx scripts/self-check.ts
```

## Reproducible numbers

- `15` fixture reply classifications: `npx tsx scripts/self-check.ts`
- `9` unsupported-claim injection checks: `npx tsx scripts/self-check.ts`
- `3` sealed booking fixtures: `npx tsx scripts/self-check.ts`


---

# Signal Outbound

Outbound enrichment waterfall, evidence-bound sequence verifier, reply triage, and a calendar state verification gate.

No login. Four stages on `/`.

- `POST /api/verify-sequence` — claim lock against the enrichment payload
- `POST /api/reply-agent` — reply intent, slots, and a calendar hold
- `POST /api/verify-booking` — `calendar_event_id` must match the raw provider payload before `MEETING_BOOKED`
- `GET /api/health` — `{ "status": "ok", "service": "signal-outbound", "stages": 4 }`
