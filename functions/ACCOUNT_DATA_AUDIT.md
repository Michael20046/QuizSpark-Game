# QuizSpark account-data audit (main branch snapshot)

Audit source: `index.html`, `admin.html`, `admin-latest.html`, `privacy.html`, `terms.html`, and the recursive repository file tree on 2026-11-28.

## Confirmed Firebase collections

The current website code and both admin pages reference two top-level Firestore collections:

| Collection | Purpose observed in code | Account-linked fields / records |
|---|---|---|
| `players/{uid}` | Player profile, points, progress, leaderboard, poll and tournament data | Document ID is the Firebase Auth UID |
| `reviews/{uid}` | One review per player | Document ID and `uid` field identify the Firebase Auth UID |

No Firebase Storage upload/download calls, `deleteDoc`, or other Firestore collection paths were found in the inspected HTML/JS files. This is a source-code search, not proof that no other records exist in the Firebase project or in external services.

## Player document fields written by the client

Observed fields include:

- Profile: `name`, `country`, `createdAt`, `updatedAt`
- Totals: `points`, `gamesPlayed`, `correctAnswers`
- University: `lessonsCompleted`, `lessonQuizzesCompleted`
- Daily challenge: `dailyChallengeDates`
- Quiz metrics: `quizLevelStats`
- Tournament: `dailyTournamentDate`, `dailyTournamentScore`, `dailyTournamentCorrect`, `dailyTournamentUpdatedAt`
- Community poll: `communityPollDate`, `communityPollChoice`
- Story rewards: `storyReadingRewards`

The client directly writes points and reward/progress fields using Firestore transactions. This includes standard quizzes, tournament scores, daily challenge rewards, lesson quiz rewards, and story reading rewards.

## Important reading-reward finding

Story reading awards are already present in the live source code:

- A page is eligible after a 20-second client-side timeout.
- The browser then attempts a Firestore transaction.
- The transaction awards 2 points for a page and 10 points for a completed book.
- Reward IDs are stored in `players/{uid}.storyReadingRewards`, capped to the latest 5,000 entries.

The 20-second timer and current page are controlled by the browser. A user can manipulate client code or call Firestore directly if the deployed rules allow it. The existing deduplication transaction helps prevent repeated rewards for the same reward key, but it does not prove the person read the page. The reward system must be migrated to a trusted design before it is treated as fraud-resistant. Do not add a server endpoint that accepts a browser-claimed reading duration, page count, score, or answer set as proof.

## Browser-only data (not included in Firestore account deletion)

The current code stores several items in `localStorage`, including:

- Quiz drafts and recent quiz history
- Story page position, reading history, reading days/streaks
- Completed stories, bookmarks, favourites, private story thoughts
- Interactive story progress
- Reader font size, theme, and selected speech voice
- A local tournament completion marker

These records are stored on the user's device/browser, not in the two Firestore collections above. Deleting Firestore/Auth data does not automatically erase these local records from every device. The app needs a clear local-data cleanup step on sign-out/account deletion, while explaining that browser data on other devices may remain.

## Account deletion scaffold: not production-ready yet

The initial callable in this branch deletes `players/{uid}` and `reviews/{uid}`, then deletes the Auth user. It is deliberately not deployed. Before production, improve it to handle retries and partial failure safely (for example, a durable deletion-request state and retryable cleanup), audit Firebase Console data and any external processors, and verify recent reauthentication and App Check protections. Confirm whether any analytics, support, payment, messaging, or future social features retain user-linked data.

## Security priorities before Chat / Connect

1. Prevent users from changing their own `points`, score totals, reward ledger, tournament results, or lesson quiz totals directly.
2. Preserve safe self-service profile edits with field allow-lists.
3. Restrict collection-wide profile/review reads to the minimum fields and audience needed; current rules pasted by the project owner allow any signed-in user to read all player documents and reviews.
4. Add emulator tests for owner access, cross-user access, field tampering, and reward abuse.
5. Only then introduce chat collections, friend requests, blocks, reports, moderation, and rate limits.

## Limits of this audit

This audit covers the public repository source snapshot, not live Firestore data, deployed rules, Firebase Authentication users, Analytics configuration, or any records created manually in Firebase Console. Those still require project-console verification. No live data or rules were changed.
