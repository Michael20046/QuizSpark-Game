# QuizSpark account-deletion data policy and release gate

## Current verified behavior

The account-deletion helper in `functions/account-deletion.js` currently removes the account's profile, review, quiz attempts, reward-ledger entries, friend requests, friendships, blocks, notifications, and non-owned group memberships. It refuses to proceed when the account owns a group.

The helper does **not** delete nested direct-message or group-message documents, and it does **not** delete Connect reports. The emulator test deliberately confirms that a report and a direct-message record remain after the helper runs. The exported `deleteMyAccount` callable currently fails closed and does not invoke this helper. This is intentional: deleting the Auth user after incomplete cleanup would create a misleading and unsafe partial deletion.

## Decisions required before account deletion can be enabled

Do not silently choose a retention policy in code. Product ownership must approve and publish answers to these questions:

1. **Messages:** Should a deleting member's sent messages be erased, replaced with a neutral “message removed” marker, or retained for a defined safety/legal reason? How should group and direct-message participants be informed?
2. **Reports:** Should reports submitted by or about the deleted member be erased, retained with reporter/target identifiers anonymized, or retained for a documented safety/legal period? Which minimal fields are necessary to preserve an enforcement record?
3. **Moderation audit:** Which events must remain after deletion, who can access them, and for how long? Audit events must not expose unnecessary profile details.
4. **Groups:** The current helper blocks deletion when the user owns a group. Define an explicit transfer-or-close flow, including what happens if no eligible co-owner exists.
5. **Other data:** Confirm treatment of story-reading progress, lesson completion, poll votes, tournament participation, uploaded files (if any), and any future nested collections.
6. **User communication:** Publish the scope of deletion, any retained records and reasons, expected processing time, and how the user receives confirmation.

## Safe implementation architecture

Once the policy is approved:

- Keep account deletion unavailable until a durable, resumable deletion workflow exists.
- Require recent reauthentication and derive the target UID exclusively from the verified callable authentication context.
- Create a deletion job with a stable ID, explicit stages, timestamps, and a lease/lock so retries cannot double-process or race.
- Process bounded batches and persist checkpoints. Make every stage idempotent.
- Handle nested message subcollections explicitly; deleting a parent Firestore document does not automatically delete its subcollections.
- Apply the approved report and audit anonymization/retention rules consistently.
- Resolve group ownership before destructive work begins.
- Delete Firebase Auth identity only after all required Firestore and Storage stages have succeeded.
- If a stage fails, preserve the job and retry safely; never report success while required work remains.
- Restrict job records and operational logs to trusted backend identities. Do not log message bodies, report details, credentials, or unnecessary personal data.

## Required emulator and staging tests

- Recent reauthentication is required; missing, stale, and future auth times fail.
- Unauthenticated requests fail and cannot supply another user's UID.
- Repeated invocation resumes or returns the same completed result without duplicate effects.
- A simulated failure at every stage can be retried without corrupting data.
- Nested direct and group messages follow the approved policy, including pagination beyond one batch.
- Reports and audit records follow the approved retention/anonymization policy for both reporter and target deletion.
- Group-owner deletion is blocked until transfer/closure is complete; successful transfer preserves valid ownership and membership counts.
- Unrelated users' records, shared catalogue content, and other users' messages are preserved.
- Auth deletion occurs only after all required data stages complete.
- Client users cannot read or alter deletion jobs, private reports, or audit records.

## Release status

**Blocked by policy and implementation work.** Keep `deleteMyAccount` fail-closed. Do not deploy, enable billing, delete production data, or modify the existing admin dashboard as part of this work. The current branch is a development proposal, not an operational deletion service.
