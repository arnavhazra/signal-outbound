# Security policy

## Reporting

Email security concerns to work.arvhaz@gmail.com. Include the affected route, a reproduction, and whether real prospect or customer data was involved. Do not attach live provider payloads containing personal data.

## Scope

This repository is a deterministic local demonstration of outbound controls. It ships no CRM, calendar, enrichment, or email-provider credentials. A live deployment must add authenticated operator access, tenant-scoped storage, provider secret management, retention rules, and append-only audit state before handling real pipeline data.

## Boundary

Claim verification and booking-state verification reduce unsupported automation writes. They do not make generated outreach truthful by themselves; source data quality and provider behavior still need operational review.
