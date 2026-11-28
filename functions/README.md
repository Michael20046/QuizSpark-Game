# QuizSpark backend foundation

This folder is an isolated preparation branch. Nothing here is deployed and
the live website is unchanged.

## Current scaffold

- Firebase Functions v2 callable function: `deleteMyAccount`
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
4. Add automated tests using the Firebase Emulator Suite.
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
