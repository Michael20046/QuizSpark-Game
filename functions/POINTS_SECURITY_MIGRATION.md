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
