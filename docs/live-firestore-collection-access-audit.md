# Live Firestore Collection Access Audit

Date: 2026-11-28

## Scope and source versions

This is a static source audit of the production branch (`main`) and the proposed backend branch (`backend-foundation`). It does not inspect the live Firebase Console rules or live database contents.

Production source inspected:
- `index.html` at `36d6f8911fbc720caec8510098643644fe8b162b`
- `admin.html` at `ec08052b6b85f1ed957b8efa21b1bb5ca2ad9463`
- `admin-latest.html` at `6f4a758938137e3bbac863f8b8e87d581c46721f`

Draft backend source inspected:
- `firestore.rules` at `c7d2c9c9a8069058f72492b677c4371395eaddfe`
- `firebase.json` at `76669e134da4647c629eabd8d57da29314070439`

## Collection inventory found in browser source

The main production `index.html` directly references two Firestore collections:
- `players` — profile, activity, points, leaderboard, tournament, poll and story reward data. See `docs/live-player-data-access-inventory.md` for the detailed field-by-field map.
- `reviews` — each user writes/updates their own review document, while the page reads the collection to display review content and aggregate ratings.

Both production admin pages directly reference the same two collections:
- `players` — each dashboard calls `getDocs(collection(db, "players"))`, loading all player records into the browser.
- `reviews` — each dashboard calls `getDocs(collection(db, "reviews"))`, loading all reviews into the browser.

No additional literal `collection(db, "...")` or `doc(db, "...")` collection paths were found in the inspected production `index.html`, `admin.html`, or `admin-latest.html`. This is a static-source finding; it does not rule out data accessed through other services, dynamic paths, Firebase Console, or code outside the inspected files.

## Admin access risks

Both admin pages define the same administrator UID:
`NtzGfpCFHFODJuZ5sl8GeyxK4Br2`.

They check the signed-in user's UID in browser-side authentication state and sign out users whose UID does not match. This is a user-interface gate only. It is not sufficient authorization for reading protected Firestore data because a user can bypass the page and attempt direct Firestore requests using the web client.

The dashboards load every player and review document rather than using a server-enforced admin endpoint. The detailed `admin.html` also displays personal account fields including name, email, UID and country. The simpler `admin-latest.html` still loads and displays player account information. Access to these fields must be restricted by server-enforced authorization, not merely by hiding the admin page.

Recommended target:
- Move admin list/detail reads behind authenticated callable functions or another trusted server endpoint.
- Verify the administrator UID/role on the server for every admin operation.
- Return only the fields required for the specific admin screen.
- Add pagination and bounded queries; avoid downloading every account in one request.
- Keep admin access logs that avoid unnecessary sensitive content.

## Review visibility and moderation

The production review UI writes to `reviews/{uid}`, with the document ID matching the signed-in user's UID. The UI validates rating 1–5 and comment length up to 500 characters. The review list reads collection documents and displays review names, ratings, comments and dates.

The draft rules allow any authenticated user to read all reviews and allow a user to create/update only their own review, with rating/comment validation. They do not include moderation status or an approval gate. As a result, under those draft rules a newly submitted review is readable to all signed-in users immediately.

Before release, decide and implement the intended visibility:
- If reviews are public, state that clearly in the privacy notice and add report/moderation handling.
- If reviews require approval, add server-managed moderation state and expose only approved reviews to ordinary users.
- Keep admin moderation reads/writes behind server-enforced admin authorization.

The current privacy wording says reviews may be visible to other visitors, while the reviewed production UI loads the list after sign-in. Clarify the actual audience and keep policy and implementation aligned.

## Draft Firestore rules reviewed

The `backend-foundation` draft rules:
- Allow any authenticated user to read any `players/{userId}` document.
- Allow a signed-in user to create/update their own player document.
- Allow any authenticated user to read all reviews.
- Allow users to create/update their own review with basic UID/rating/comment validation.
- Deny direct client access to Connect collections and nested message/member collections.
- Default-deny all other paths.

The draft rules therefore do not yet solve the broad player-profile read problem or admin-only database access. The player document contains fields that should not all be exposed to every signed-in user. Split private account data from deliberately public profile/leaderboard projections before restricting or expanding reads.

## Critical deployment caveat

A request to fetch `firestore.rules` from `main` returned NOT_FOUND. The draft rules file exists on `backend-foundation`, but no matching rules file was found on the production branch at the inspected ref. Therefore this audit cannot establish what rules are currently deployed in the Firebase Console. Do not infer deployed rules from the draft branch or assume that committing a rules file deploys it.

Before any production release:
1. Export/inspect the actual Firestore rules currently deployed to Firebase project `quizspark-65dbd`.
2. Compare the deployed rules with every production read/write path and the admin dashboard.
3. Deploy rules only after emulator tests cover all existing features and admin authorization.
4. Verify the deployed rules version and run authenticated browser tests against a controlled test account.

## Release blockers identified

- Admin collection reads rely on a browser-side UID check.
- Admin dashboards download all player and review records.
- Any signed-in user can read all player documents under the draft rules.
- Review moderation/approval behavior is not implemented in the inspected UI/rules.
- Actual deployed Firestore rules have not been verified from source in this audit.
- Public profile/leaderboard projections and private player fields still need separation.
- Existing points, quiz, tournament, lesson, poll and story reward writes still require trusted server-side migration before client write permissions can be tightened.

## What this audit did not do

No production code, Firebase Console setting, deployed security rule, user record, or live website behavior was changed. This is a documentation-only audit based on the cited source revisions. Static inspection is not a substitute for testing the live Firebase project.


## User-provided deployed-rules snapshot (2026-11-28)

The project owner copied the complete rules displayed in Firebase Console and supplied them for review. This is user-provided evidence, not an independent Firebase API read.

Confirmed from the supplied rules:
- `isAdmin()` checks the administrator UID but is never used by an `allow` expression; it grants no database privilege.
- Every authenticated user can read every `players/{userId}` document.
- An owner can update any field in their own player document. There is no field allow-list or protected-field restriction, so client-side points, scores, progress and reward totals remain writable by the owner.
- Player creation is owner-only and player deletion is denied.
- Every authenticated user can read all reviews. Owners can create/update their own review if UID, integer rating 1–5, and non-empty comment length up to 500 characters pass. Other fields are not comprehensively constrained.
- Review deletion is denied.
- The supplied live rules do not contain the explicit Connect denials or catch-all rule in the backend-branch draft. Firestore denies unmatched paths by default unless another matching rule grants access; the missing explicit catch-all is not itself an allow-all grant.

### Comparison with backend branch

For the `players` and `reviews` matches, the supplied Console rules are functionally equivalent to the corresponding rules in `firestore.rules` on `backend-foundation`. The branch adds explicit Connect denials and a catch-all deny, but does not remediate broad player reads, owner writes to protected fields, review visibility, or unused admin authorization.

### Required next controls

1. Treat `players/{uid}` as private; expose only approved public fields through separate projection documents or narrowly scoped server responses.
2. Restrict owner profile edits to an explicit, type-checked allow-list of harmless profile fields.
3. Move points, scores, lessons, daily challenges, tournaments, story rewards and other authoritative progress writes to trusted server operations before denying client writes.
4. Move admin player/review listing and moderation behind server-enforced admin authorization.
5. Decide review visibility and moderation; do not expose raw review documents if they contain fields not intended for public display.
6. Add emulator tests for cross-user private-profile denial, protected-field tampering denial, owner profile-field allow-list, admin-only reads, and intended review visibility before any rules publication.

No rules were edited in Firebase Console or published. This records the supplied rules text and its comparison with the repository draft; it does not independently verify that Console contents have remained unchanged since they were copied.
