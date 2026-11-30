# Account deletion: required test matrix

Status: development-branch audit. This document does not change the live website, Firebase data, Firestore rules, billing, or deployed services.

## Current implementation boundary

The branch contains a synchronous `deleteAccountRecords` helper and unit/emulator tests. The helper currently:
- blocks deletion before cleanup if the account owns a Connect group;
- removes active memberships from groups owned by other users and updates member counts;
- deletes account-owned quiz attempts, quiz reward-ledger entries, friend requests, friendships, blocks and notifications;
- deletes the account's player and review documents, then deletes its Firebase Auth user;
- processes matching top-level query results in batches of 400 and can be retried after an Auth deletion failure.

The helper does **not** process direct conversations or nested messages, group messages, or abuse reports. It does not have a durable job record, worker lease, persisted checkpoint or resumable background worker. The exported `deleteMyAccount` callable deliberately fails closed and does not invoke the helper. Therefore account deletion is not currently available and must not be described as complete.

## Existing verified test coverage

| Area | Current test evidence |
|---|---|
| Account identity | Helper rejects a missing UID; recent-authentication policy has unit tests, but the deletion callable currently remains disabled. |
| Profile and review | Unit and emulator tests cover removal of the target account's player/review documents and preservation of another account's documents. |
| Quiz records | Unit/emulator tests cover deleting records matching the target UID and preserving another user's records. |
| Friend data | Unit/emulator tests cover incoming/outgoing requests, friendships and directional blocks, while preserving unrelated records. |
| Notifications | Unit/emulator tests cover records where the target UID is recipient or actor and preserve unrelated notifications. |
| Groups | Tests cover active non-owner membership removal, member-count adjustment and blocking an account that still owns a group. |
| Shared/policy-sensitive data | Emulator test confirms shared question-bank content, a report and a nested direct message remain untouched. |
| Partial failures | Unit tests cover query/batch failures, Auth deletion failure and retry after Auth failure. |
| Batch size | Unit test covers more than 400 matching documents across multiple batches. |
| Local browser data | Separate account-storage tests cover isolation between users, sign-out access blocking, legacy-key isolation and storage failures. |

These tests do not establish a complete, durable deletion workflow or production readiness.

## Required coverage before re-enabling deletion

| Area | Required assertion |
|---|---|
| Callable authentication | Unauthenticated callers are rejected; caller UID is always taken from verified Auth context; recent reauthentication is enforced by the callable. |
| Durable jobs | Duplicate requests produce one job; worker leases prevent concurrent processing; expired leases recover; each phase is idempotent; checkpoints advance only after committed batches. |
| Nested direct messages | Apply an approved retention/anonymization policy to conversation parents, message subcollections, sender IDs, previews and latest-message metadata. |
| Group messages | Apply the approved message policy to nested messages and group metadata while preserving coherent access for remaining members. |
| Group ownership | Implement an approved transfer/archive/closure flow, including ownership races and groups with moderators or active members. |
| Reports | Apply a documented retention/anonymization schedule for both reporter and target; restrict access to authorized moderators; test open, resolved and held reports. |
| Partial failures | Inject failures after every phase and batch; prove the job resumes without skipping records, duplicating effects or deleting Auth too early. |
| Scale | Emulator tests with more than one page of every relevant collection and nested subcollection; verify bounded work and checkpoint recovery. |
| Auth completion | A missing Auth user after successful data cleanup is handled safely; a final job-state update failure remains recoverable without the user's token. |
| Local browser data | On confirmed deletion, clear only the current account's scoped data on that device; explain that other devices cannot be remotely cleared. |
| External data | Verify Storage, Analytics, support systems, exports and backups; document retention/deletion behavior before claiming erasure. |
| Observability | Record minimal job state and sanitized errors without logging message bodies, report details, credentials or tokens. |

## Policy decisions required

1. **Messages:** decide whether messages authored by a deleted account are removed for everyone or retained for other participants with sender identity anonymized. Include previews and sender metadata.
2. **Groups:** decide how ownership is transferred or groups are archived/closed, and what happens to messages and memberships.
3. **Reports:** set retention periods for open, resolved and legally held reports; define moderator-only access and anonymization.
4. **Device data:** explain the limits of server-side deletion across devices and provide safe local cleanup after confirmed completion.
5. **External processors:** determine retention behavior for any backups, analytics, logs, support records or other processors discovered in the final inventory.

These are product/privacy decisions and must not be silently chosen by a code change.

## Release gate

Do not re-enable or deploy the deletion callable, or advertise account deletion as available or complete, until:
- policy decisions are approved and reflected in the privacy notice and in-product flow;
- a durable, retry-safe worker covers every confirmed account-linked collection and nested subcollection;
- emulator tests prove cross-user isolation, nested-data handling, large-account processing, failure recovery and retry safety;
- recent reauthentication and explicit user confirmation are enforced;
- current-device local cleanup is safe and clearly explained;
- the final branch diff and all checks pass;
- Firebase billing/deployment requirements are verified and separately approved.

Shared question-bank content is not user-owned data and must never be deleted as part of an individual account-erasure request.
