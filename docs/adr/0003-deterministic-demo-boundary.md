# ADR 0003: Keep provider integrations deterministic in the public demo

## Decision

The repository uses checked-in campaign scenarios rather than live enrichment, email, CRM, or calendar accounts.

## Consequences

Reviewers can reproduce every gate without secrets. Reported results are local control-path checks, not production deliverability or revenue measurements.

## Alternatives rejected

A credential-required live demo was rejected because it would obscure the control behavior and expose reviewers to external account state.
