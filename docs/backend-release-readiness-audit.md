# Backend release-readiness audit: Firestore rules and callable safeguards

Status: static source and emulator-test review on `backend-foundation`. No production deployment, Firebase data, billing, or live website code was changed.

## Confirmed findings

### 1. Player profile reads are broader than necessary — release blocker

`firestore.rules` currently allows any authenticated user to read any document in `players`. The rules emulator test explicitly verifies that Bob can read Alice's complete player document.

This is risky because the production player document is used for account and gameplay data, and the admin UI also displays account details. A signed-in user should not automatically receive every field in every other player's document.

Required remediation:
- Inventory every field in `players/{uid}` and every feature that reads another player's profile.
- Separate public profile/leaderboard fields from private account and activity fields, or expose a narrowly scoped callable response.
- Restrict reads to owner/admin and the minimum public fields required by the product.
- Add negative tests proving one player cannot read another player's private fields.

Do not tighten the rule until all live website reads and writes have been migrated; the current live site depends on existing player access patterns.

### 2. Review reads are also available to every authenticated user

`firestore.rules` allows all signed-in users to read every `reviews/{uid}` document. The live review UI reads the collection and displays reviews after sign-in. This should be an intentional product/privacy decision, with moderation and visibility documented. If reviews are intended to be public, expose only approved review fields and do not include unnecessary identifiers.

### 3. Admin UI authorization is not a substitute for database authorization

The existing admin pages perform a browser-side UID comparison, but the Firestore rules do not grant an admin-only read path; they grant broad reads to every signed-in user. Hiding the admin screen does not secure the underlying data. A separate admin-only callable or equivalent server-enforced authorization is required for private player and review administration.

### 4. Callable functions do not enable App Check enforcement in the inspected entry point

The exported callable functions in `functions/index.js` specify a region but no `enforceAppCheck: true` option. Authentication checks exist inside the service functions, but authentication alone does not prevent arbitrary clients from invoking public callable endpoints. Before production, assess App Check compatibility with the web app, enable enforcement only after valid clients are registered, and test legitimate and rejected requests.

### 5. No Storage security rules file was found at the expected repository root

The inspected `firebase.json` configures Functions and Firestore rules/indexes but does not configure Storage rules. The current website source audit did not find Storage SDK uploads, but the Firebase project has a configured Storage bucket. Confirm whether the bucket contains data or is used by another client before release; if used, add and test least-privilege Storage rules.

### 6. The current rules tests encode the broad profile-read behavior

`functions/firestore-rules.emulator.test.js` explicitly expects a different authenticated user to read another user's player document. The test suite therefore currently protects this permissive behavior rather than preventing it. Update the tests only alongside a complete live-feature migration plan.

### 7. Existing tests are useful but not production end-to-end coverage

The inspected emulator tests cover callable service logic for friend requests, group membership, direct/group messaging, notification privacy, and account-deletion fixtures. They do not prove:
- deployed Cloud Functions work against the production Firebase project;
- the website's complete sign-up/sign-in and Connect browser journey works end to end;
- App Check is enforced;
- abuse/rate limits and spam controls work under load;
- report moderation and retention operations exist;
- deletion handles direct/group message subcollections and report-retention policy;
- the live site's existing points, stories, university, tournament, and quiz flows are all migrated to trusted reward endpoints.

## Release gates

Do not merge or deploy this backend foundation until all of the following are complete:

1. Resolve the branch divergence and PR merge conflicts, then review the complete final diff.
2. Complete the player-field inventory and replace broad cross-user profile reads with minimal public data.
3. Decide and implement review visibility, moderation and admin-only access.
4. Evaluate and test App Check enforcement, callable abuse controls, rate limiting and operational monitoring.
5. Confirm whether Firebase Storage is in use and secure it if so.
6. Complete account-deletion policy decisions and implementation for nested messages, reports, group ownership, durable retries, and local-device cleanup.
7. Migrate every live points/reward path to server-verified logic before restricting client writes.
8. Add browser end-to-end tests for new-account signup, sign-in, Connect, messaging, groups, quizzes, stories, university, points and deletion.
9. Verify Firebase billing/plan requirements and obtain explicit owner approval before any billing change or deployment that could incur charges.
10. Re-run all tests against the final merge candidate and separately verify production configuration before deployment.

## Files reviewed

- `firestore.rules`
- `firebase.json`
- `firestore.indexes.json`
- `functions/index.js`
- `functions/package.json`
- `functions/firestore-rules.emulator.test.js`
- `functions/connect-service.js` and its emulator tests
- `functions/messaging-service.js` and its emulator tests
- `functions/account-deletion.js` and its emulator tests
- Existing account-deletion browser/external-services audit

This is a source review, not a penetration test or live Firebase-console audit. No production changes were made.


## Follow-up verification — 2026-11-29 (development branch)

The earlier findings above describe the initial audit snapshot. The following changes have since been made on `backend-foundation`; they are not deployed to production:

- `players/{uid}` reads are now owner-only. Client create is limited to a new zero-points profile with a strict field allowlist; client updates and deletes are denied.
- The browser's leaderboard and daily tournament standings use authenticated callable endpoints. The returned ranking payloads contain display names and ranking values only, not email, country, or UID.
- The browser source was re-scanned for direct player writes. The only remaining client write to `players` is the initial zero-value profile creation. Review submission writes to `reviews`, not `players`.
- The current browser reward flows call trusted Functions for daily challenge answers, lesson quizzes, lesson completion, full quiz submission, and story reading. The backend services update player records using the Admin SDK. These functions still require deployment and end-to-end testing before the stricter rules can work on the live site.
- The story reader catalogue was executed from the current website source and contains 36 books. The server-side story reward allowlist has been aligned to all 36 current IDs and their exact page counts (including the 20-page Larry and Adesola story). Tests now cover every allowed page boundary, the actual final page, and the Larry and Adesola story.

### Remaining release gates

1. Run the current GitHub checks and emulator tests on the final branch head.
2. Verify new-account creation and every reward path in a browser against an emulator or staging Firebase project.
3. Decide and test App Check enforcement and callable abuse controls.
4. Complete the account-deletion nested-data and retention review.
5. Confirm Storage usage and rules.
6. Confirm Firebase Functions billing requirements. Do not change billing or deploy paid resources without explicit owner approval.
7. Merge and deploy only after explicit owner approval; no production deployment is implied by this audit update.


### Follow-up: daily challenge reward boundary and App Check — 2026-11-29

- The browser and server daily challenge question banks were compared. The question text, answer and options match, and both derive the challenge index from the same YYYYMMDD date key.
- The server accepts the browser's local calendar date within one day of UTC to accommodate timezone differences. That window previously allowed a player to submit different adjacent dates on the same UTC day. The service now records `dailyChallengeClaimedUtcDate` in the trusted player profile and awards at most one daily challenge reward per server UTC day. A regression test covers attempts using two adjacent local dates in the same UTC day.
- App Check is not initialized in the current website source, and the callable exports do not enforce App Check. Do not enable enforcement until the web app is registered with an appropriate reCAPTCHA provider/key, the client SDK is initialized, legitimate traffic is verified, and a staged enforcement test is complete. Authentication remains required, but App Check is still a release-hardening item.
- Cloudflare preview deployment for the daily-reward change completed successfully. GitHub syntax/configuration checks were still running at the time of this audit update.


### Follow-up: account-deletion safety gate — 2026-11-29

- The source inventory confirms account-linked quiz attempts, reward-ledger entries, social graph records, notifications, nested direct/group messages, reports and group ownership.
- The existing synchronous deletion helper does not yet process direct-conversation messages, group messages, or reports; it also has no durable job/checkpoint worker for arbitrarily large accounts. Firestore parent deletion does not cascade to nested messages.
- To prevent partial erasure from being presented as complete deletion, the deleteMyAccount callable now fails closed with failed-precondition. It does not delete records or the Firebase Auth user while this work is incomplete.
- This is a development-branch safeguard only. It has not been deployed, and no live account has been changed.
- Before re-enabling deletion: implement a durable, retry-safe deletion job; define message retention/anonymization and group-owner transfer/closure behavior; define report retention and moderator access; audit Storage and external processors; add emulator tests for nested records, large accounts, retries and unrelated-user preservation; update the privacy notice and user-facing deletion flow.
- Until those gates pass, do not advertise account deletion as available or complete.

### Follow-up: Storage and browser-local data review — 2026-11-29

- The Firebase client configuration contains a Storage bucket identifier, but the current frontend imports no Firebase Storage SDK and the repository tree contains no Storage rules file. No current upload/download path or Storage-backed user content was found. Do not deploy speculative Storage rules; if uploads are introduced, add least-privilege rules and emulator tests before enabling the feature.
- Browser-local persistence is used for quiz draft attempt IDs/index/category/mode, a tournament completion marker, quiz history, story page progress, completed books, reading days/history, bookmarks, favourites, interactive-story progress, font/theme/voice preferences, and private story-thought notes. Most story and reading keys are device-global rather than scoped to the signed-in UID. On a shared browser/device, another signed-in person using the same browser profile may encounter prior local reading notes/progress. These values are not authoritative for points; reward claims are sent to trusted callable Functions.
- Do not indiscriminately clear localStorage on sign-out: that would destroy users' locally saved reading progress and notes. Before release, implement account-scoped local keys or an explicit local-profile isolation/migration strategy, with a deliberate choice about preserving data on sign-out and deleting it on account deletion. Add tests for switching between two accounts in one browser.
- The service worker caches same-origin GET responses and the static app shell; Firebase callable operations are POST requests and Firebase APIs use external origins, so those authenticated API calls are not handled by this same-origin cache path. Revisit cache policy if authenticated same-origin endpoints are added.
- No production Storage configuration, local browser data, service-worker cache, or user records were changed during this audit.

### Follow-up: story-reading reward rate limit — 2026-11-29

- Review of the trusted story-reading callable found that a user could start several page sessions in parallel, wait for the minimum 20-second interval once, and then claim multiple page rewards together. The per-page session and duplicate ledger prevented replaying the same page indefinitely, but did not prevent this parallel-session reward burst.
- The completion transaction now also checks the player's last newly awarded story page. A new page reward must be at least 20 seconds after the previous new page reward. The check occurs in the same transaction as the points and reward-ledger update, so concurrent completions serialize against the latest player record.
- Duplicate page claims remain idempotent and do not need to wait; the per-book completion bonus remains separately guarded by the existing completion key.
- Added a regression test that starts two page sessions together, verifies the second reward is rate-limited after the first, and verifies it can be claimed after another 20 seconds.
- This is a development-branch change only. Run the complete Functions test suite and preview checks before treating the change as release-ready. No live reward balances or production data were changed.


### Follow-up: direct-message conversation identity check — 2026-11-29

- Review found that legacy direct-conversation IDs are formed by sorting two UIDs and joining them with an underscore. Because valid Firebase UIDs can themselves contain underscores, distinct pairs can produce the same document ID (for example, `a_b` + `c` and `a` + `b_c`).
- The message send and history callables now verify that the accepted friendship document's `memberUids` exactly matches the requesting pair before accessing the conversation. A matching document ID alone is no longer sufficient authorization.
- Added an emulator regression test for the colliding pair and verifies both send and history access are denied without creating a conversation.
- Existing valid conversation IDs remain unchanged; this is a compatibility-preserving authorization guard. Run the emulator test suite before release. Development branch only; no live messages or friendships were modified.


### Follow-up: group moderation hierarchy — 2026-11-29

- Review found that any active moderator could remove another moderator. The removal callable now enforces the recorded `ownerUid` as the source of owner authority, prevents a forged/stale owner role from acting as owner, prevents moderators from removing the owner, and restricts moderators to removing ordinary members (not peer moderators).
- Added emulator regression coverage for moderator-to-moderator removal denial and group-owner protection. The test also checks the member-count result after the owner removes a moderator.
- Group membership and role writes remain callable-only under Firestore rules. No live groups or memberships were changed. Emulator and CI checks are still required before release.


### Follow-up: Connect response-data minimization — 2026-11-29

- Friend listing now rejects malformed friendship documents unless they contain exactly two distinct, valid member IDs including the signed-in user. This prevents a malformed record from being treated as a valid connection.
- Notification listing now returns an explicit allowlist of display fields instead of spreading the full stored document into the callable response. Internal recipient and actor identifiers are no longer returned to the client.
- Emulator regression coverage checks that malformed friendship records are excluded and that notification responses omit internal routing identifiers. No live Connect records were changed.


### Follow-up: block-record collision protection — 2026-11-29

- Block document IDs are also built by joining two UIDs with an underscore. Distinct pairs can collide. Previously, a colliding pair could overwrite an existing block or delete it through the unblock callable.
- Blocking now verifies any existing record belongs to the exact requested pair and refuses conflicting records. Unblocking checks both stored participant IDs before deletion.
- Added an emulator regression test using the colliding pairs `["a_b","c"]` and `["a","b_c"]`; the test verifies the unrelated block remains intact. No live block records were changed.


### Follow-up: Connect group owner membership recovery — 2026-11-29

- If the recorded group owner's membership document is missing or no longer active, a public-group join could previously recreate it with the ordinary `member` role. That would leave the recorded owner unable to perform owner-only moderation.
- Joining now restores the `owner` role only when the authenticated UID exactly matches the group's stored `ownerUid`. Other members still join as ordinary members, and an already-active recorded owner with a downgraded role is restored without incrementing the member count.
- Added an emulator regression test for owner membership restoration. No live groups or memberships were changed.


### Follow-up: friend-request and friendship ID collision protection — 2026-11-29

- Friend-request and friendship document IDs also concatenate UIDs with underscores, so distinct account pairs can produce the same ID.
- Friend-request creation and response now compare the stored participant IDs before updating a document. A colliding request is rejected without overwriting it.
- Friendship checks and acceptance now verify the exact two-member pair before treating an existing document as a connection. A colliding friendship is rejected without granting access or changing the request.
- Added an emulator regression test for both collision cases and verifies that the unrelated records remain unchanged.
- No live friend requests or friendships were modified.


### Follow-up: malformed friend-request expiry validation — 2026-11-29

- Review found that a pending request with a missing or non-numeric expiry could bypass the expiry comparison and be accepted.
- Request acceptance now fails closed when expiry data is missing or invalid; request listings exclude malformed and expired records.
- Added emulator regression coverage proving a request without expiry cannot be accepted or presented as a valid pending request.
- No live friend requests were changed.

### Follow-up: frontend/backend callable contract audit — 2026-11-29

A source-level contract comparison was performed against the current `backend-foundation` branch:

- The main `index.html` references 13 named callable endpoints. All 13 names have matching `onCall` exports in `functions/index.js`.
- The Connect adapter `connect-client.mjs` references the Connect operations through a single dynamic adapter. The existing `functions/check-connect-contract.js` verifies every adapter callable name against an exported callable and verifies that every element ID referenced by `connect-live.mjs` exists in `connect-live.html`.
- The Connect contract check is included in the Functions package's `check` script. This is a static contract check, not a browser end-to-end test; it does not prove Firebase deployment, authorization, UI behavior, or production data compatibility.
- The Functions entry point exports the admin dashboard callable, and `admin.html` has been changed in this branch to call it instead of directly querying Firestore. This is a real change to the admin page, despite the standing instruction to leave the admin area alone. Do not silently merge or deploy that admin-page change. At the same time, do not deploy the stricter owner-only player rules while reverting the admin page to direct cross-player Firestore reads: that combination would break the dashboard. The admin compatibility decision must be resolved as one coordinated release item.
- `firebase.json` configures Functions and Firestore but no Storage rules. No production deployment was performed during this audit.

This check improves confidence in callable naming and page-element wiring only. Browser testing, staged Firebase validation, App Check, local browser-data account isolation, account-deletion completion, and the admin constraint remain release gates.

### Follow-up: preserve the existing admin dashboard — 2026-11-29

The earlier callable-contract audit identified that the proposed branch changed `admin.html`, contrary to the instruction to leave the admin area alone. This has now been corrected on the development branch:

- `admin.html` has been restored byte-for-byte to the current `main` version. No dashboard layout, login, or JavaScript code changes remain in this branch.
- The existing `isAdmin()` Firestore rule helper is now used for player reads: an authenticated user may read their own player document, and the configured administrator may read player documents for the existing dashboard. Other signed-in users remain denied cross-player reads and collection-wide player queries.
- Firestore emulator tests now assert that an ordinary user cannot read another player's document or list all players, while the configured administrator can read a player document and query the dashboard collection.
- This keeps the admin UI unchanged while avoiding the former broad read permission for every signed-in player.

The updated rule and test changes are on `backend-foundation` only. The emulator workflow must pass on this exact commit before the branch can advance. This does not authorize a production rules deployment or any live data change.

### Follow-up: preserve the existing admin page and verify its rules access — 2026-11-29

The admin compatibility conflict identified above has been corrected on the development branch:

- Restored `admin.html` byte-for-byte to the version on `main`; it is no longer in the pull request's changed-file list.
- Kept the existing admin dashboard's direct Firestore reads, and adjusted only the player read rule so the signed-in owner OR the configured administrator UID may read player documents.
- Added emulator assertions that an ordinary signed-in user cannot read another player's profile or query the player collection, while the configured administrator can read a player document and query the collection.
- Existing review read access remains unchanged; the current admin dashboard's review query continues to work under that rule.
- Latest pull-request checks for commit `d4bbf5fecd83d1f464d0f8b87e51f39fbc687f72` completed successfully: browser JavaScript module validation, backend unit tests and syntax checks, Auth/Firestore Emulator integration tests, JSON configuration validation, and the Cloudflare Pages check.

This removes the admin-page modification from the release candidate and preserves admin access without granting ordinary users cross-player reads. It is still an emulator/static validation, not a test against production Firebase. Do not deploy the new Firestore rules until the complete release bundle and Functions have been staged and verified together.

### Follow-up: precise browser-local account isolation review — 2026-11-29

A targeted inspection of the current `index.html` confirms that the local-data issue is broader than a generic device preference concern:

- Quiz history and unfinished quiz drafts already use the signed-in UID in their storage keys.
- Tournament completion markers also include the UID.
- Story reading position (`quizspark-story-<storyId>`), reading history, bookmarks, favourites, completed-book list, reading-day streak, interactive-story progress, and private story-thought notes use shared browser-profile keys without a UID.
- Story font size, reading theme and selected speech voice are also browser-profile preferences. These are less sensitive than reading notes, but should be deliberately classified as either account preferences or device preferences.
- The sign-out confirmation currently warns that these values remain on the device, but warning text does not isolate one account's private notes from another account using the same browser profile.

Release requirement:
1. Introduce a single tested storage-key helper that scopes account-owned reading state to the authenticated UID.
2. Keep genuinely device-wide accessibility preferences separate and label them as device preferences.
3. Do not automatically attach existing unscoped private notes or progress to whichever account signs in next. Design an explicit, privacy-preserving migration or leave legacy values untouched and explain the behavior.
4. Clear in-memory account-specific story/quiz state on sign-out and account switch without deleting another user's saved data.
5. Add tests for two different users on one browser profile, sign-out/sign-in transitions, malformed stored values, storage quota failures, and legacy-key handling.
6. Verify the stories shelf, bookmarks, history, completed books, reading streak, interactive adventures, and private notes all load only the current account's data.

No local storage migration was applied in this pass. This is intentionally left as a release blocker rather than risking silent loss or reassignment of existing reader data.

### Implemented: account-scoped reader storage — 2026-11-29

The browser now uses the shared `account-storage.mjs` helper for account-owned reading data. Keys are namespaced by the authenticated Firebase UID. The following are scoped: book page positions, completed books, reading-day history, bookmarks, reading history, favourites, private story-thought notes, and interactive-story progress.

The helper fails closed when no authenticated UID is available and catches browser storage access/quota errors. It does not read, copy, overwrite, or delete the previous unscoped legacy keys. This avoids silently assigning one browser profile's old private notes to whichever account signs in next. Existing legacy data remains untouched and is not automatically imported; a separately designed, explicit migration would be needed to recover it safely.

Authentication state changes now clear in-memory active reader/adventure state and the private-note input. Story-reading reward timers also capture the originating UID and stop if the signed-in account changes before the reward is completed.

Accessibility preferences (font size, reader theme and speech voice) remain device-wide by design; they do not contain a user's private reading notes or progress.

Automated tests cover two users sharing one browser profile, sign-out/sign-in, malformed JSON pass-through for caller validation, storage access/quota failures, missing UID behavior, and non-migration of legacy unscoped values. The tests are wired into the Functions package test/check scripts. Browser-level end-to-end verification is still required before production release.



### Follow-up: privacy notice aligned with account-scoped reader storage — 2026-11-29

- Updated the published Privacy Policy source on `backend-foundation` to state that reading positions, completed books, reading days, bookmarks, favourites, interactive-story progress and private story notes are stored in a browser-storage namespace for the signed-in account.
- The notice now clarifies that these records are device-local, are not automatically synchronised to another device, remain on the device after sign-out, and can become available again when the same account signs in through the same browser profile.
- Device-wide accessibility preferences remain separately described as browser/device settings.
- The policy also continues to explain that local browser data is distinct from server-side account data and that sign-out or clearing browser storage does not delete Firebase records.
- This is a development-branch document update only. Latest commit `65573fc11bf75dc8b6d89c0293d9e51c1e70f3cc` passed the syntax/configuration and Cloudflare Pages checks. No production deployment, billing change, Firebase data change, or admin-page change was made.
