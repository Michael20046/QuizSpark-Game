# QuizSpark points and progress security migration plan

Status: design only; no production rules or website code changed.

## Goal

Move authority for points, scores, streak rewards and completion rewards from the browser to trusted server code without losing existing player progress or breaking games, Stories, University lessons, tournaments or community polls.

## Why a one-step rules change is unsafe

The current browser code writes several different kinds of data into `players/{uid}`. Some fields are ordinary profile/preferences data; others are authoritative totals or reward state. A blanket denial of player updates would break current features. A blanket allowance lets a user alter their own points and scores.

## Proposed separation

### A. Client-editable profile fields (allow-list only)

Candidate fields after verifying every UI flow:
- `name`
- `country`
- reader preferences and other non-sensitive profile settings, if stored in Firestore

Every allowed field needs type, length and value validation. The client must not be allowed to add arbitrary keys.

### B. Server-controlled fields

The browser must no longer write these directly:
- `points`
- `gamesPlayed`
- `correctAnswers`
- `lessonsCompleted`
- `lessonQuizzesCompleted`
- `dailyChallengeDates`
- `quizLevelStats`
- `dailyTournamentDate`
- `dailyTournamentScore`
- `dailyTournamentCorrect`
- `dailyTournamentUpdatedAt`
- `storyReadingRewards`

The final list must be confirmed against the latest source before rules are drafted. Community poll fields need a separate decision: either a narrowly validated transaction or a server endpoint with one vote per user per period.

## Migration stages

1. **Baseline:** record existing field shapes and current feature write paths. Keep a backup/export plan before any rules change.
2. **Backend design:** create trusted operations for each reward type. Never accept browser-supplied points, answer correctness, score totals, page counts or claimed reading duration as proof.
3. **Abuse controls:** use server-issued attempt IDs, expiry, one-time completion tokens, rate limits and idempotency. For quizzes, validate answers server-side against server-held question/answer data. For stories, use realistic per-story limits and abuse detection; a browser timer alone cannot prove reading.
4. **Dual-read / compatibility:** preserve existing profile and progress displays while the server becomes the sole writer of authoritative reward fields.
5. **Emulator tests:** verify signed-out denial, owner profile edits, cross-user denial, protected-field tampering denial, duplicate reward denial, expired attempt denial, replay denial and legitimate reward success.
6. **Deploy rules and functions together:** only after all client write paths have migrated and tests pass. Roll back using a reviewed, known-good rules version if any feature fails.
7. **Monitor:** compare reward issuance, errors and player totals before removing temporary compatibility code.

## Minimum test matrix

| Scenario | Expected result |
|---|---|
| Signed-out user reads/writes player data | Denied |
| User changes their own display name within validation limits | Allowed |
| User changes their own points or score totals | Denied |
| User adds an unknown field to their player document | Denied |
| User edits another player's profile | Denied |
| User replays a completed reward request | No second reward |
| User submits an expired quiz attempt | Denied |
| User completes a valid server-checked quiz attempt | Correct reward issued once |
| Poll vote is submitted twice in same period | One vote only |
| Existing user's historical points/progress are read | Preserved |

## Critical rollout rule

Do not publish restrictive Firestore rules until the live client has stopped directly writing every protected field. Do not merge or deploy this plan by itself. The Firebase Spark plan also cannot deploy Cloud Functions; a billing-plan decision is separate and requires the project owner's explicit approval.

## Standard quiz source audit (28 November 2026)

The current standard quiz implementation in the live `index.html` has these properties:

- `bank` and `advancedExtras` are JavaScript data embedded in the public page.
- `makeQuiz()` selects from those browser-visible arrays, adds some generated Mathematics questions, shuffles answer options, and returns objects shaped as `{ q, a, correct }`.
- `saveQuizDraft()` stores the complete question objects, including the `correct` answer index, in browser localStorage. A player can edit this draft.
- `checkAnswer()` compares the clicked option index with the client-side `q.correct` value and increments the in-memory score by 10.
- `finishQuiz()` trusts the in-memory `score` and writes `points`, `gamesPlayed`, `correctAnswers` and (for standard quizzes) `quizLevelStats` directly to `players/{uid}`.
- Tournament completion uses a related client-side score path and writes daily tournament fields directly.

This means a server endpoint that merely accepts `score`, `correctAnswers`, `questionCount`, the local draft, or a browser-generated answer key would not fix the trust problem. The browser currently possesses the answer key, so server validation must use an authoritative question source that is not shipped to the client with correct answers.

## Safe standard-quiz migration sequence

1. Build a server-owned question catalogue from reviewed source data. Store correct answers only in trusted server code or a protected database location. Public question delivery must omit answer keys.
2. Add an authenticated `startQuizAttempt` operation. It selects a bounded set of server-approved questions, creates a random attempt ID, records the selected question IDs, category, difficulty, issue time and expiry, and returns only question text and options.
3. Add an authenticated `submitQuizAttempt` operation. It accepts the attempt ID and the player's selected option index for each question; it loads the authoritative attempt and answer key, checks ownership, expiry, exact question coverage, index ranges and one-time use, then calculates the score itself.
4. In a Firestore transaction, mark the attempt consumed and write an immutable reward-ledger entry keyed by the attempt ID. Update the player's totals from the server-calculated score in the same transaction. Repeated submissions return an already-completed result and never award again.
5. Keep the existing client flow and Firestore rules in compatibility mode until the replacement client is fully implemented and all quiz modes have emulator coverage. Do not switch the live client to the new endpoint until a coordinated release is ready.

## Important compatibility findings

- The current local draft contains the answer key and is not suitable as a trusted resumable attempt. The replacement must resume from server-stored attempt state; old local drafts can be discarded or treated as untrusted display-only data.
- Standard quiz generation has category/difficulty-specific logic, including generated Mathematics questions and `advancedExtras`. Those question-generation rules must be moved to, or faithfully represented by, the trusted server before the old path can be retired.
- Tournament question selection is a separate path (`tournamentQuestionsForDate`) and must not be assumed covered by the standard quiz endpoint.
- The current quiz result screen, leaderboard and progress UI read the existing player aggregate fields. Keep those field names and update semantics stable during migration so existing history and displays continue to work.
- No live Firestore rules, player documents, or deployed Functions were changed during this audit.


## Implemented security slice — 28 November 2026

The development branch now includes the first client-write lockdown:

- Browser code creates a new player profile with zero points, zero games and zero correct answers.
- The browser no longer attempts to update an existing player document when an authentication display name changes.
- Firestore rules allow profile creation only when the document contains the exact initial profile field set, bounded name/country strings, zero reward totals and empty completion arrays.
- Direct client updates to every `players/{uid}` document are denied. Trusted Firebase Admin SDK callable functions can continue updating reward/progress fields because Admin SDK operations bypass Firestore client rules.
- Emulator tests now cover denied point tampering, denied name edits, arbitrary-field injection, cross-user reads and cross-user writes.

Source audit of the current browser `index.html` found only two player-document write operations: initial `setDoc` on profile creation and the former display-name merge update. The latter has been removed. Quiz completion, daily challenge, lesson completion, lesson quizzes, story reading rewards and community poll votes are wired to callable Functions in the browser rather than direct player-document writes.

**Compatibility and rollout warning:** this is a branch-only rules/client change. Existing users retain their stored player documents; the new create rule applies only to new profiles. Before any production release, the callable Functions must be deployed and verified in the target Firebase project, then browser sign-in, profile loading, all reward flows and progress displays must be tested end to end. Functions deployment may require a paid Firebase plan. No live rules or website deployment has been performed.
