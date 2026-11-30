# Account deletion: partial-failure and retry audit

## Scope reviewed

Reviewed `functions/account-deletion.js`, its Firebase Emulator test, and the `deleteMyAccount` callable in `functions/index.js`.

The callable currently fails closed and does not invoke the helper. This is the correct release posture while data-retention policy and a durable deletion workflow are unfinished.

## Verified execution order

1. Validate the UID and dependencies.
2. Check group ownership and mark active non-owned memberships removed.
3. Delete account-matching documents from the listed top-level collections, one collection query at a time, in batches of up to 400.
4. Delete the profile and review documents in one batch.
5. Delete the Firebase Auth user last.

## Partial-failure findings

- **Group preflight:** an account that owns a group is rejected before cleanup starts. This avoids deleting the profile while leaving an ownerless group.
- **Membership cleanup:** each membership is updated transactionally with the group member count. A retry skips memberships already marked removed, avoiding a second count decrement.
- **Collection cleanup:** each query is processed sequentially. If a later query or batch fails, earlier collections may already have been deleted. The Auth identity remains because Auth deletion is last.
- **Retry behavior:** deleting already-removed matching documents is naturally repeatable, and the profile/review deletes are also repeatable. However, the helper has no persisted job, stage checkpoint, lease, attempt count, or durable error state. A retry must repeat the whole workflow and cannot report which stages completed.
- **Auth deletion failure:** if Auth deletion fails after Firestore cleanup, the account can remain authenticated while some profile and account data have already been removed. A subsequent invocation may retry the remaining operations, but the user-facing callable is not wired to this helper.
- **Uncovered data:** nested direct messages, group messages, conversation summaries and Connect reports are outside the helper's cleanup queries. Retrying this helper will not remove or anonymize them.

## Required architecture before enabling deletion

- Keep the callable disabled until a product-approved data-retention policy covers messages, reports, audit records and group ownership.
- Create one stable deletion-job record per UID, with explicit stages, timestamps, attempt count, lease/lock and sanitized error state.
- Make each stage idempotent and checkpoint only after its work is confirmed complete.
- Ensure concurrent invocations cannot run destructive stages simultaneously.
- Process every top-level and nested collection, including Storage objects if the app stores any, with bounded pagination.
- Reconcile group ownership before creating a destructive job; never orphan a group.
- Delete Firebase Auth identity only after all required Firestore and Storage stages succeed.
- On retry, resume the same job and never claim success until the Auth identity and all policy-required data stages have reached their terminal state.
- Add emulator tests for injected failure after every stage, Auth deletion failure, concurrent invocation, retry/resume, pagination beyond 400 records, and preservation of unrelated users' data.

## Release status

**Not ready to enable.** The current helper is repeatable for much of its limited scope, but it is not a durable resumable deletion service and it omits policy-sensitive nested data. Keep `deleteMyAccount` fail-closed. This audit does not authorize deployment, billing changes, production data deletion or admin-dashboard changes.
