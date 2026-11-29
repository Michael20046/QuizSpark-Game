# Live website player-data access inventory

Status: static inspection of production branch `main`, `index.html` at commit `36d6f8911fbc720caec8510098643644fe8b162b`. This is an inventory for migration planning only. No production files or Firebase data were changed.

## Why this inventory matters

The current Firestore rules allow every authenticated user to read every `players/{uid}` document. The live website relies on both owner-only reads/writes and cross-user reads for public-facing features. Changing the rule to owner-only without replacing those cross-user reads would break the tournament, community poll results and leaderboard.

Conversely, keeping the broad rule exposes the entire player document to every signed-in user, not just the few public fields those screens display.

## Observed access paths

| Feature | Access pattern | Fields used | Security/migration note |
|---|---|---|---|
| Account profile creation | Read/write `players/{current uid}` | name, country, points, gamesPlayed, correctAnswers, lessonsCompleted, lessonQuizzesCompleted, createdAt | Owner profile initialization; server-side creation or narrowly validated owner writes. |
| Dashboard profile | Read `players/{current uid}` | points, gamesPlayed, correctAnswers, lessonsCompleted, lessonQuizzesCompleted, dailyChallengeDates, quizLevelStats | Private owner data; use owner-scoped callable/document access. |
| Community poll | Read/write current user's player doc | communityPollDate, communityPollChoice | Vote should be recorded by a callable with one-vote-per-user/day enforcement. |
| Community poll results | Read entire `players` collection | communityPollDate, communityPollChoice | Replace with aggregate-only result endpoint/document; never expose full player documents. |
| Daily challenge reward | Transaction read/write current user's player doc | points, correctAnswers, dailyChallengeDates | Client currently supplies the result path; answer validation and reward issuance must move server-side. |
| Lesson quiz | Transaction read/write current user's player doc | points, correctAnswers, lessonQuizzesCompleted | Server must validate attempt/answers and idempotently issue reward. |
| Lesson completion | Transaction read/write current user's player doc | lessonsCompleted | Validate completion on trusted backend if completion has reward/credential significance. |
| Standard quiz and tournament result | Transaction read/write current user's player doc | points, gamesPlayed, correctAnswers, quizLevelStats, dailyTournamentDate, dailyTournamentScore, dailyTournamentCorrect, dailyTournamentUpdatedAt | Client-calculated score is untrusted. Migrate every category/mode before restricting legacy writes. |
| Tournament standings | Read entire `players` collection | dailyTournamentDate, dailyTournamentScore, dailyTournamentCorrect, name | Replace with public leaderboard projection or callable returning only rank/name/score/correct fields. |
| Points leaderboard | Query top 20 player docs ordered by points | name, points | Replace with a deliberately public leaderboard projection containing only approved fields. |
| Story reading rewards | Transaction read/write current user's player doc | points, storyReadingRewards | Page timing and completion are client-controlled; server must validate eligibility and deduplicate rewards. |

## Proposed data separation

Keep `players/{uid}` private to the owner and trusted backend for account/profile/activity data. Create a separate public projection, for example:

- `publicProfiles/{uid}`: approved display name and optional avatar only.
- `leaderboards/{periodOrBoard}/entries/{uid}`: approved display name, score/points, rank inputs and updated timestamp.
- `communityPolls/{pollId}/results/current`: aggregate option counts and total votes, without voter UID or individual profile fields.
- `tournamentBoards/{date}/entries/{uid}`: approved public tournament result fields only.

These are design proposals, not implemented collections. Public projections must be written only by trusted backend code, and their read rules should be intentionally public or authenticated according to the product's published privacy choice. Avoid copying email, country, private activity, answer history, internal UIDs or other profile fields into public projections unless separately justified.

## Reward migration requirements

The live browser currently calculates and writes points/progress for daily challenges, lesson quizzes, standard quizzes, tournaments and story reading. This must not be treated as authoritative.

For each reward path:
1. Issue a server-controlled attempt or eligibility token.
2. Validate the permitted questions/content and submitted answers on the server.
3. Calculate score and points on the server, never from a browser-supplied score.
4. Use a unique idempotency key/ledger entry to prevent duplicate rewards.
5. Update the private player totals and public leaderboard projection atomically where possible.
6. Add emulator and browser tests for duplicate submissions, replay, tampered payloads and concurrent requests.
7. Migrate every live category and mode before denying the old client write path.

## Release sequence

1. Complete field-level inventory for every other live code path and any admin page.
2. Build public projections and server endpoints without changing existing production rules.
3. Update the website to consume only the public projections for standings/results.
4. Migrate reward writes feature-by-feature and verify totals are preserved.
5. Add rules tests that prove users cannot read another user's private player document while public projections expose only approved fields.
6. Only then tighten `players` rules and deploy after explicit approval and full regression testing.

## Explicit exclusions and limits

- This audit does not inspect live Firestore documents or console configuration.
- It does not establish whether every field listed above is currently populated in production.
- It does not inspect third-party clients or older deployed website copies.
- It does not change points, account records, leaderboard data, Firestore rules, the live site, billing, or deployed functions.


## Follow-up implementation status — 2026-11-29 (development branch)

The original inventory above records the pre-migration browser behavior. Current `backend-foundation` source has since been changed as follows:

| Feature | Current browser path | Current trust boundary | Status |
|---|---|---|---|
| New player profile | Creates only a zero-points profile with the strict initial field set | Firestore rules permit owner-only initial create; all later profile writes denied to clients | Implemented in branch; emulator/real signup regression still required |
| Quiz and tournament rewards | Callable attempt/start/answer/submit flow | Server owns answer keys, validates answers and calculates results/rewards | Implemented in branch; staging browser verification required |
| Daily challenge | Callable submission | Server validates date and answer, then awards once | Implemented in branch; staging verification required |
| Lesson quiz and completion | Callable submission/completion | Server validates lesson answers/completion and updates player record | Implemented in branch; staging verification required |
| Story reading | Callable start and completion | Server checks known story ID/page, a 20-second session, deduplicates page rewards, and awards final-book completion once | Implemented in branch; 36 story IDs/page counts aligned; tests added |
| Leaderboard and tournament standings | Authenticated callable reads | Server returns minimal display-name and score fields | Implemented in branch; staging verification required |
| Community poll vote | Callable submission | Server validates the active question/choice and enforces one vote per player/date | Implemented in branch; staging verification required |

The current browser source scan found no direct client updates to existing `players` documents. The only remaining client write to that collection is initial profile creation with zero points and zero progress. The website still writes its own review document through the existing review flow.

These are source-code findings on the development branch, not proof that the deployed Functions exist or that the live Firebase project has the matching rules. The branch remains unmerged and no production data has been changed.
