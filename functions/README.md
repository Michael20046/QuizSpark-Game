# QuizSpark backend foundation

This folder is an isolated preparation branch. Nothing here is deployed and
the live website is unchanged.

## Current scaffold

- Firebase Functions v2 callable function: `deleteMyAccount`
- A dependency-injected deletion helper with retry/failure-path unit tests
- A shared recent-authentication policy with boundary and invalid-input tests
- Requires a signed-in user and a sign-in within the previous five minutes.
- Deletes the caller's `players/{uid}` and `reviews/{uid}` documents, then
  deletes that caller's Firebase Authentication account.
- Does not accept a UID from the browser, so a caller cannot choose another
  user's account.

## Required before deployment

1. Audit every Firestore collection and subcollection, Firebase Storage path,
   analytics/export system, and any other account-linked data.
2. Extend deletion to every confirmed account-linked record and decide how to
   handle partial failures/retries.
3. Add client-side reauthentication and a clear in-app confirmation flow.
4. Run the Firebase Emulator Suite integration test against Auth and Firestore before deployment. The emulator test seeds a disposable Auth user and two Firestore documents, calls the deletion helper, and verifies all three are gone.
5. Review App Check, logging, rate limits, region, and operational monitoring.
6. Deploy only after the project owner approves enabling Blaze billing.

## Points and reading rewards

Do not add a callable that simply accepts a browser-supplied score or claimed
reading duration. Those values can be forged. Reading rewards need a defined
server-verifiable eligibility design, idempotency keys, per-story limits,
and abuse controls before any points endpoint is written.

## Local syntax check

From this directory run:

```sh
npm install
npm run check
```

This syntax check does not connect to or change the live Firebase project.


## Local unit tests

From this directory run:

```sh
npm test
npm run check
```

The current Node test suite covers the recent-authentication policy and the
account-deletion helper's success, Firestore failure, Auth failure, retry,
and input-validation paths. These are unit tests with mocked services; they
do not prove Firebase Emulator behavior or live-project deletion.


## Firebase Emulator integration test

The repository config defines local Auth (9099) and Firestore (8080)
emulators. From the repository root, the integration test can be run with:

```sh
npm --prefix functions install
npm --prefix functions run test:emulator
```

This starts the local emulators, runs the integration test against a disposable
`demo-quizspark` project, and shuts them down. It does not connect to the
production Firebase project. The test is also included in the backend GitHub
Actions workflow. It must pass in CI before this scaffold is considered
integration-tested.


The backend-check workflow is now also present on the repository's default branch, so pull-request checks can be triggered normally. This branch update will cause GitHub to evaluate the full unit and emulator test workflow.

## Server-scored quiz pilot (not connected to the website)

The draft branch now contains an isolated pilot for **General Knowledge / Beginner**:

- `startQuizAttempt` selects 1–5 questions from the Admin-SDK-only Firestore `quizQuestionBank` collection, creates a 15-minute server-side attempt, stores the selected answer key in that protected attempt document, and returns question text/options without answer keys.
- `submitQuizAttempt` checks the signed-in owner, expiry, exact answer coverage and option ranges. It calculates points using the answer key frozen in the protected attempt document (so later catalogue edits cannot change an active attempt).
- A Firestore transaction creates a one-time reward-ledger record, updates the existing player aggregate fields and marks the attempt completed. Re-submission returns the saved result rather than awarding twice.
- Pure validation/scoring tests run with `npm test`.

The catalogue is intentionally **not seeded yet**. Before testing these callables end-to-end, create reviewed question documents in `quizQuestionBank` using the fields `category`, `difficulty`, `question`, `options` (exactly four strings), `correctIndex` (0–3), and `active` (boolean). Keep Firestore client rules from granting reads or writes to this collection; only trusted Admin SDK code should access it. No answer keys are committed to this public repository.\n\nThis is a **pilot**, not a replacement for the live quiz. The existing site is not calling these functions. The current public question bank includes more categories, difficulty levels, generated Mathematics questions and a separate tournament flow; those are not migrated. Do not change Firestore rules or remove client-side scoring until each flow has a complete server catalogue, a replacement client, emulator coverage and a coordinated rollout.

Before production use, add App Check enforcement after client integration, rate limiting/abuse monitoring, expiry cleanup, full emulator tests for transaction replay and cross-user access, and review the question catalogue. The current Firebase Spark plan cannot deploy Cloud Functions; no billing or deployment action has been taken.


## QuizSpark Connect backend pilot (not deployed)

The draft branch now includes callable-service foundations for friend requests and public groups:

- `sendFriendRequest`: authenticated caller only; rejects self-requests, unknown members, existing friendships and duplicate pending requests.
- `respondToFriendRequest`: only the intended recipient can accept or decline; acceptance creates a canonical friendship record.
- `createConnectGroup`: creates a public group and owner membership together.
- `joinConnectGroup`: joins an active public group and prevents duplicate active membership.

Data model:
- `friendRequests/{fromUid_toUid}`
- `friendships/{sortedUidA_sortedUidB}`
- `connectGroups/{groupId}`
- `connectGroups/{groupId}/members/{uid}`

These functions use the Admin SDK and are not called by the website. This is not yet a complete social system: block/report, rate limits, private-group invitations, member removal/moderation, notifications, message delivery, pagination, retention rules and Firestore client security rules remain outstanding. Before deployment, add emulator integration tests for cross-user attempts, repeated joins, concurrent membership updates, expiry and abuse limits. Do not expose these collections for direct client writes. No production Firestore rules, billing or deployment changes have been made.


## Connect Emulator coverage

`connect-service.emulator.test.js` checks authentication, self-request rejection, unknown recipients, duplicate pending requests, recipient-only acceptance, friendship creation, duplicate friendship rejection, group creation and owner membership, joining a public group, and idempotent repeated joins. It is included in `npm run test:emulator`. These tests run against a disposable local Firestore Emulator and do not establish production Firestore client rules or deployment readiness.

## Connect safety controls (backend foundation)

The Connect service now includes member blocking/unblocking, member reports, and owner/moderator removal of active group members. Block records are directional and prevent new friend requests or acceptance in either direction. Reports are stored privately in `connectReports` with an open status. Group removal marks membership as removed and decrements the active member count transactionally. These callable services are not deployed or wired into the website. Production still needs Firestore client rules, moderation review tooling, abuse/rate limiting, notification design, and end-to-end UI tests.
