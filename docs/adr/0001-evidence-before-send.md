# ADR 0001: Verify claims before send

## Decision

Generated outbound language is treated as untrusted output until each factual claim is tied back to the enrichment payload.

## Consequences

Some otherwise plausible copy is blocked. That friction is intentional: unsupported personalization is a pipeline integrity failure, not a style issue.

## Alternatives rejected

Post-send audit was rejected because the incorrect message would already have reached the prospect.
