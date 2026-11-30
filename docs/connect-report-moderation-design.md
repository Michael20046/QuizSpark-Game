# QuizSpark Connect report moderation design

## Current implementation boundary

The Connect backend in this branch is a development foundation and is not deployed. The `reportConnectMember` callable currently accepts an authenticated reporter, validates the target account and report fields, and creates a private `connectReports/{reportId}` record with status `open`. Firestore client rules deny direct reads and writes to `connectReports`.

There is currently no report-review callable, moderator interface, moderation queue, enforcement workflow, appeal process, or retention job. An `open` report means only that submission was recorded; it does not mean that anyone has reviewed it. Do not present reporting as a staffed or guaranteed-response service until an operational process exists.

## Security requirements before implementation

1. **Separate reporting from moderation.** Ordinary signed-in users may submit reports but must never list, read, update, or delete report records. Do not expose report details through public profile, group, notification, or leaderboard endpoints.
2. **Server-side moderator authorization.** Every moderation callable must verify the authenticated UID against a server-controlled allowlist or a trusted, administratively managed custom claim. Never accept `isAdmin`, a role, or a moderator UID from request data or a client-writable profile document. Re-check authorization on every call.
3. **Least privilege.** Give reviewers only the actions needed for their role. A reviewer should not be able to grant themselves access, change the reviewer allowlist, or erase audit history.
4. **Private, minimized responses.** Return only the fields needed by an authorized reviewer. Never return reporter identity or report details to the reported member. Do not include sensitive report text in logs or notifications.
5. **App Check and abuse controls.** Before public deployment, initialize App Check in the web client, validate legitimate traffic, and test enforcement in a controlled environment. Add server-side submission throttling and abuse monitoring before enabling broad access. Do not turn on enforcement without testing.
6. **Safe evidence handling.** Keep report text bounded and treat it as untrusted user content. Do not fetch arbitrary URLs or automatically open attachments from report details. If evidence uploads are later supported, define strict Storage rules, size/type limits, access logging, and malware-handling procedures first.

## Proposed report lifecycle

Use a small, explicit state machine:

- `open`: submitted and waiting for review.
- `in_review`: assigned to an authorized reviewer.
- `action_taken`: review completed and an allowed action was recorded.
- `no_action`: review completed with no enforcement.
- `needs_information`: reviewer cannot decide with the available information.

Only trusted moderation callables may change status. Validate each transition on the server; reject arbitrary status strings and stale updates. A report should not be silently deleted to close it.

## Proposed moderation operations

Implement these as separate authenticated callable operations only after the authorization model and reviewer process are approved:

- `listOpenConnectReports`: paginated queue for authorized reviewers only; return a limited summary and stable cursor.
- `getConnectReport`: retrieve one report for an authorized reviewer, with strict field selection.
- `updateConnectReportReview`: assign reviewer, transition status, record a reason code, and append an audit event atomically.
- `recordConnectModerationAction`: record an explicitly supported action (for example, warning or temporary restriction) only after the relevant enforcement mechanism and appeal route exist.

Do not build a general-purpose callable that lets a reviewer write arbitrary Firestore fields. Do not automatically suspend or delete an account merely because a report was submitted.

## Audit trail

For every review change, append an immutable event in a separate private audit collection. Record report ID, acting reviewer UID, action, prior and new status, bounded reason code, and server timestamp. Do not permit clients or reviewers to edit or delete prior audit events. Audit access must be at least as restricted as report access.

## Privacy, retention, and appeals

Before launch, publish and approve a clear policy that states who reviews reports, expected response times, what actions may be taken, how a user can appeal, and how long report and audit records are retained. Do not invent an automatic deletion period: select it through the privacy/legal policy process and implement a tested scheduled cleanup only after that decision. Account deletion must explicitly account for reporter identity, target references, report evidence, audit records, and any legally required retention; preserve only what the approved policy permits.

## Required tests and release gates

- Unauthenticated users cannot submit or review reports.
- A normal authenticated user cannot list, read, update, or delete any report.
- A user cannot grant themselves reviewer privileges through request data or profile fields.
- An authorized reviewer can see only the intended queue fields and can perform only allowed transitions.
- Invalid IDs, invalid status transitions, oversized input, forged reviewer identity, duplicate/stale updates, and unauthorized action attempts are rejected.
- Audit events are created atomically with successful review changes and cannot be changed by clients.
- Report details never appear in public endpoints, normal notifications, or client-readable Firestore collections.
- Rate limits, App Check behavior, pagination, failure handling, and retention jobs are tested against an emulator/staging project.

## Explicit non-goals

This design does not modify the existing admin dashboard, grant any moderator access, deploy Cloud Functions, change Firebase billing, change production Firestore data, or claim that reports are currently reviewed. Those steps require a separate implementation and release review.
