# QuizSpark Connect preview test plan

This checklist is for the draft implementation on the `backend-foundation` branch. It is not a production release checklist.

## Current release boundary

- The preview UI and Firebase callable client are draft code.
- The callable backend is not deployed to the Firebase project.
- The GitHub Actions checks run syntax, backend unit tests, Firebase Auth/Firestore Emulator integration tests, configuration validation, and Connect frontend/backend contract checks.
- Emulator success does not prove that the production Firebase project is configured or that a real browser session can use the feature.
- Do not merge to `main`, deploy Cloud Functions, change Firestore production rules, or enable paid Firebase billing without explicit approval.

## Browser smoke test (after backend deployment is separately approved)

1. Open the Connect preview from a secure hosted preview URL.
2. Sign in with an existing QuizSpark test account. Confirm the account email/UID matches the signed-in QuizSpark session.
3. Confirm the Friends, Groups, Messages, and Notifications sections load without permission or callable errors.
4. Send a friend request to a second test account. Confirm it appears only in the recipient's incoming requests.
5. Accept the request from the recipient account. Confirm both accounts see the friendship.
6. Create a public group, join it from the second account, and confirm both members can open the group conversation.
7. Send direct and group messages. Confirm sender and recipient see the correct message text and sender styling.
8. Generate a friend-request notification, mark it read, refresh, and confirm it remains read.
9. Block a test member and confirm direct messaging/friend visibility is denied as expected.
10. Sign out and confirm the private workspace is hidden.

## Security and regression checks

- Use two dedicated test accounts; do not test with real users' private conversations.
- Confirm unauthenticated callable requests are rejected.
- Confirm a user cannot read another user's notifications or message history.
- Confirm a non-member cannot read group messages.
- Confirm blocked users cannot exchange direct messages.
- Confirm the existing QuizSpark game, stories, university, account and points flows still work before any production release.

## Current known limitations

- The preview is not deployed as a runnable public preview page yet.
- The client currently refreshes lists after actions; it does not have realtime listeners or automatic polling.
- Production callable deployment requires an explicitly approved Firebase billing-plan change because Cloud Functions deployment requires Blaze billing.
