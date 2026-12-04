# ADR 0002: Require provider state before booking status

## Decision

A lead can advance to the booked state only when the claimed calendar event matches the raw provider payload.

## Consequences

Agent self-reports cannot create pipeline progress. Missing event ids, mismatched ids, and stripped payloads hold the lead at the prior state.

## Alternatives rejected

Trusting agent summaries was rejected because webhook drops and provider errors would be indistinguishable from real meetings.
