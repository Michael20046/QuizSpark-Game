# Player data separation and migration blueprint

Status: design-only blueprint based on the production-branch source inventory and backend-foundation source review. No live Firestore data, rules, website code, billing, or deployed functions were changed.

## Objective

Replace broad authenticated reads of `players/{uid}` with owner-only private player records and narrowly scoped public projections. Move all score, points, progress, and vote mutations that affect rankings or rewards to trusted server operations. Keep existing product features working during a staged migration.

This document is not a deployable rules file. It deliberately does not choose public visibility or retention settings that the product owner has not approved.

## 1. Data classification

| Data | Classification | Intended access after migration | Notes |
|---|---|---|---|
| Email, Firebase UID, authentication metadata | Private account data | Owner and trusted admin service only | Never copy to public projections. |
| Country, full profile details | Private by default | Owner; disclose publicly only after explicit product decision | Existing admin UI displays country. |
| Display name | Potentially public | Public projection only if user-facing privacy choice permits | Keep separate from private profile document. |
| Points and leaderboard position | Public ranking data, subject to product disclosure | Public projection with approved fields only | Authoritative total remains private/server-controlled. |
| Games played, correct answers, quiz history, difficulty stats | Private activity by default | Owner; publish only an explicitly approved aggregate | Do not expose the whole player document to show a rank. |
| Lesson completion and university progress | Private learning activity by default | Owner | Any public certificates/badges need a separate approved projection. |
| Daily challenge dates/results | Private activity | Owner and trusted backend | Server validates eligibility and one-per-period rules. |
| Tournament score/correct count | Ranking data for an active tournament | Tournament projection only | Publish only fields needed for standings and only for the relevant period. |
| Community poll choice and vote date | Private vote record | Trusted backend only | Public result must be aggregate counts, not voter-level records. |
| Story reading rewards/history | Private activity | Owner and trusted backend | Client page timers and progress are not trusted proof of eligibility. |
| Internal reward ledger and quiz attempt answer keys | Sensitive operational data | Trusted backend only | Never readable from browser clients. |

## 2. Proposed collection boundaries

These are proposed names and shapes, not existing production collections.

### Private owner record: `players/{uid}`

- Read: document owner and trusted server only.
- Create: authenticated owner through a narrowly validated profile-initialization operation, or trusted server.
- Update: trusted server for points, scores, progress and reward-related fields. If direct owner edits remain, use explicit field allowlists and validate types, sizes and immutable fields.
- Delete: trusted account-deletion workflow only.

Do not permit clients to submit arbitrary replacement objects or change server-owned totals.

### Public display projection: `publicProfiles/{uid}`

Potential fields: `displayName`, optional `avatarUrl`, `updatedAt`.

- No email, full UID display, country, quiz answers, private progress, contact details or reward ledger.
- Read visibility must match the published privacy choice.
- Writes only from trusted backend after validating profile changes.

### Points leaderboard: `leaderboards/{boardId}/entries/{uid}`

Potential fields: `displayName`, `points`, `rankUpdatedAt`.

- Read only the fields needed by the leaderboard.
- Writes only from trusted backend in the same logical reward transaction as the private points update.
- Avoid storing redundant sensitive identifiers or profile data.

### Tournament standings: `tournamentBoards/{date}/entries/{uid}`

Potential fields: `displayName`, `score`, `correct`, `updatedAt`.

- Read only the current/relevant board.
- Writes only from trusted backend after validating the tournament attempt.
- Define expiry/cleanup policy before production.

### Community poll aggregate: `communityPolls/{pollId}/results/current`

Potential fields: aggregate option counts and total valid votes.

- Individual votes remain private to the voter/trusted backend.
- Browser clients never read the full `players` collection to calculate poll results.
- Callable enforces one valid vote per user per poll and updates aggregate transactionally.

## 3. Server-owned mutations to migrate

| Feature | Trusted operation required | Validation and replay protection |
|---|---|---|
| Standard quizzes | Start/submit attempt | Server-issued questions/answer key, supported categories and difficulties, expiry, exact answer validation, unique attempt ledger. |
| Daily challenge | Start/submit daily attempt | Server selects challenge, validates answers, one reward per user/day, idempotency ledger. |
| Lesson quizzes | Start/submit lesson assessment | Server-approved lesson/question set, answer validation, one completion/reward per lesson attempt. |
| Lesson completion | Complete lesson | Server validates completion event/requirements; no browser-supplied arbitrary progress increment. |
| Tournament | Start/submit tournament attempt | Server-controlled window, questions, score, per-user entry limits, replay-safe ledger. |
| Story reading | Claim eligible reading reward | Server validates allowed content and reward schedule; do not trust browser timer/page count alone. Design anti-abuse limits before awarding. |
| Community poll | Cast/update vote | One vote per user per poll, allowed option only, atomic aggregate update. |
| Profile edits | Update allowed profile fields | Explicit field allowlist; no points, scores, UID, email, timestamps or role edits from client. |

The existing quiz backend pilot supports only General Knowledge at Beginner difficulty and 1–5 questions. It is not a replacement for all live quiz, lesson, tournament, daily challenge or story reward paths.

## 4. Safe migration sequence

1. **Freeze the current contract:** retain the existing live rules and record a baseline of current player fields and feature flows. Do not change production permissions yet.
2. **Implement projection writers:** trusted backend creates/updates public profile, points leaderboard, tournament and poll aggregate projections.
3. **Backfill projections:** use a controlled, repeatable migration that copies only approved public fields. Validate counts and spot-check records. Do not overwrite private player documents.
4. **Switch read paths:** update leaderboard, tournament standings and poll results to read projections/aggregates. Keep a temporary compatibility check in non-production tests, not a permanent broad production read.
5. **Migrate mutations feature-by-feature:** implement server-issued attempts and reward ledgers for every quiz category, daily challenge, lesson quiz, lesson completion, tournament and story reward. Confirm totals remain consistent and duplicate/replay submissions do not grant extra rewards.
6. **Update account/profile editing:** permit only explicitly approved profile fields from the client; move server-owned fields to backend operations.
7. **Run emulator and browser regression tests:** include new account, existing account, sign-in/out, profile, leaderboard, poll, all quiz modes, lessons, stories, tournament, review and admin workflows.
8. **Apply restrictive rules in a staging/emulator candidate:** owner-only private player reads; deny client writes to server-owned fields/collections; explicit minimal public projection reads; deny unknown collections by default.
9. **Compare production data and feature behaviour:** validate all migration totals, projection counts, rules test results, indexes, function deployment readiness, App Check and abuse controls.
10. **Obtain explicit owner approval for a scheduled production cutover:** deploy backend and website in compatible order, verify live smoke tests, and retain a documented rollback plan.

## 5. Required security tests

- A signed-in user cannot read another user's `players/{uid}` document.
- A signed-in user cannot list the private `players` collection.
- A player cannot write or increment points, correct answers, games played, quiz stats, lesson progress, story rewards, tournament scores, roles or timestamps.
- A player can update only the explicitly allowed profile fields.
- Public profile/leaderboard/tournament reads return only approved fields.
- A user cannot read another user's poll vote or private activity.
- Poll aggregates do not reveal individual voter identities or choices.
- Reward attempts reject invalid answers, expired attempts, wrong owners, duplicate claims, replayed tokens and concurrent double submissions.
- Admin-only data operations reject ordinary authenticated users even if they call the endpoint directly.
- Account deletion and review visibility continue to follow the approved privacy policy.

## 6. Decisions still requiring product-owner approval

- Whether display name, points and leaderboard ranking are visible to all visitors or signed-in users only.
- Whether country is ever shown publicly.
- Whether users can opt out of public leaderboards.
- Whether reviews are visible to all visitors or signed-in users, and whether reviews require moderation before display.
- Which tournament result fields are public and how long tournament boards remain available.
- Whether story rewards are retained as private activity and what server-verifiable reading criteria qualify for points.

Do not silently assume these privacy choices. Use conservative private defaults until the owner approves a public disclosure.

## 7. Release safety statement

This blueprint is design documentation only. It does not modify `main`, deploy Firebase Functions, change live Firestore rules, edit production records, alter AdSense, or incur billing. The current backend branch remains a draft candidate and must still pass the separate branch-conflict, full-diff, test, billing-approval and production-readiness gates.
