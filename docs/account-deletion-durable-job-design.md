# Account deletion: durable job and retry design

Status: design specification only. This document does not change callable behavior, production data, Firestore rules, billing, or deployed services.

## Current implementation boundary

The branch contains a synchronous, testable `deleteAccountRecords` helper. It removes account-owned quiz attempts and reward-ledger entries, friend requests, friendships, directional blocks and notifications; removes the account's memberships from groups owned by others; updates those group member counts; deletes the player's profile and review; and finally deletes the Firebase Authentication user. It processes matching query results in batches of up to 400 and has unit/emulator coverage for ownership isolation, group-owner blocking, large result sets and retry after Auth deletion failure.

**The exported `deleteMyAccount` callable deliberately fails closed and does not invoke this helper.** The helper is not a complete erasure implementation: it does not process direct conversations or nested messages, group messages or abuse reports. It has no durable job record, worker lease, persisted checkpoint or resumable background worker. Account deletion is therefore not currently available and must not be described as complete.

## Required design before production

### 1. Request and reauthentication
- Require a signed-in user and recent reauthentication (the current policy module uses a 300-second freshness window; enforce it in the callable before accepting a request).
- Create one deletion job per UID using a deterministic job key or transactionally enforced uniqueness.
- Record only the minimum metadata: UID, state, requestedAt, updatedAt, current phase, counters, attempt count, lease expiry, and a sanitized last error code.
- Do not store passwords, ID tokens, raw report text, message bodies, or unnecessary profile data in the job.
- Return a clear pending state; do not claim deletion is complete until all required phases finish.

### 2. Durable phase machine
Use explicit, retry-safe phases with checkpoints, for example:
1. preflight ownership and policy blockers;
2. remove account-owned quiz attempts and reward ledger;
3. remove friendship/request/block/notification records;
4. process approved group membership and conversation/message policy;
5. process approved report-retention behavior;
6. remove profile and review;
7. delete Firebase Auth user;
8. mark job complete and retain a minimal non-PII completion record only if justified.

Each phase must be idempotent. Re-running a completed phase must not damage another user's data.

### 3. Worker and leases
- Process work in bounded pages (for example, 200–400 documents per batch).
- Persist a checkpoint after each successfully committed page.
- Use a transaction to acquire/renew a short worker lease so two workers cannot process the same job concurrently.
- Expired leases must be recoverable.
- Apply bounded retries with backoff to transient failures; mark permanent policy blockers for explicit resolution.
- Never advance a checkpoint before the corresponding Firestore batch has committed.

### 4. Auth deletion ordering
- Do not delete the Auth user before all required data phases have completed or have been durably queued under a verified worker identity.
- If Auth deletion succeeds but the final job update fails, a trusted worker must still be able to finish the job without requiring the deleted user's token.
- Ensure a retry does not treat an already-missing Auth user as a fatal failure when the job's data cleanup is complete.

### 5. Policy-gated phases
Do not implement message or report processing until the owner approves:
- whether private/group message content is retained and sender identity anonymized;
- how group ownership is transferred, archived, or closed;
- how open/resolved abuse reports are retained and anonymized;
- which retention periods apply and what happens under a legal hold.

### 6. Local and external data
A server-side job cannot erase browser localStorage on every device. The product must explain that device-local data may need to be cleared on each device and should clear only account-scoped keys on the current device after a confirmed deletion response. Preserve shared-device data and general reader preferences unless the user explicitly chooses to clear them.

Before claiming complete erasure, separately inventory Firebase Storage, Analytics, crash/error reporting, support systems, exports, backups and any other processors. The current source audit is not proof of provider-side retention settings or all deployed data stores.

## Required verification

- Unit tests for phase transitions, duplicate requests, duplicate workers, lease expiry, retry/backoff, checkpoint correctness and permanent blockers.
- Emulator tests with more than one page of each collection, injected failures between pages, retry after partial cleanup, and concurrent worker attempts.
- Tests for an Auth user already deleted while a job is finishing.
- Tests that unrelated users' records and shared question-bank content remain untouched.
- Security tests proving clients cannot read or edit deletion jobs and only trusted server workers can advance them.
- Operational monitoring for old pending jobs, repeated failures, and jobs stuck in a phase; logs must avoid PII and message/report content.

## Release gate

The synchronous helper is a tested partial-cleanup foundation, not a production deletion workflow. Do not deploy or publish the account-deletion flow until the durable worker, approved retention decisions, complete data inventory, client-facing deletion entry point, security rules, and end-to-end tests are in place. This document is a design checkpoint, not a production readiness approval.
