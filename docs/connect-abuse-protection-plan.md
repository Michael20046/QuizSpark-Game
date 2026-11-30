# Connect abuse protection plan

## Current state

Connect callable handlers require an authenticated UID and enforce resource-level checks:
- friend requests are limited to one pending request per sender/recipient pair;
- accepted friendships and either-direction blocks are checked before private messaging;
- group messages require an active, correctly identified membership record;
- reports validate the target, category, self-report prohibition, and details length;
- list endpoints cap the number of returned records.

These controls protect authorization and bound individual request payloads. They do not constitute abuse throttling.

## Gaps to close before public release

1. **Friend-request flooding:** a signed-in account can send requests to many different users. Per-pair duplicate prevention does not cap total outbound requests.
2. **Report flooding:** a signed-in account can submit repeated reports. Reports are private and validated, but there is no per-reporter quota or duplicate-report policy.
3. **Group creation/join churn:** authenticated users can create groups and target many groups. There is no per-user operation quota.
4. **Message flooding:** message text is capped at 2,000 characters and membership/friendship is checked, but there is no send-rate or recipient-level abuse throttle.
5. **Automated traffic:** App Check is not currently enforced. Enabling enforcement must wait until all production clients are registered and verified, otherwise legitimate users could be blocked.

## Recommended implementation

- Add server-side, transactionally enforced quotas for friend requests, reports, group creation, and message sends. Derive quota identity only from the authenticated request UID; never accept a client-supplied actor ID.
- Use a documented rolling or fixed window, explicit limits, and stable resource-exhausted responses. Ensure retries cannot consume quota twice for the same idempotency key.
- Add a duplicate-report policy that permits a new report only when meaningful new information exists or a defined cooldown has elapsed. Never silently discard a safety report.
- Add recipient-level controls for message floods, while preserving block/unfriend controls and access to report abusive behavior.
- Keep quota records private to Admin SDK operations. Define expiry/cleanup so quota metadata does not accumulate indefinitely.
- Add emulator tests for concurrent requests at the quota boundary, window rollover, retry behavior, cross-user isolation, and legitimate recovery after cooldown.
- Add monitoring for quota denials and unusual spikes without logging private message bodies.

## Release gates

- No Connect feature should be described as abuse-protected until the server-side quotas and tests are implemented.
- App Check enforcement requires a verified client rollout plan and a tested fallback/monitoring period.
- Keep report creation available during throttling design; do not implement a blanket block that prevents urgent safety reports.
- Do not deploy, change Firebase billing, or alter production data as part of this plan.

## Scope

This document is a design/release checklist only. It does not change the admin dashboard, deploy Cloud Functions, enable App Check, or modify production Firebase configuration.