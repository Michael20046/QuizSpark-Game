# QuizSpark backend-foundation release gate tracker

Status: draft planning tracker for PR #24. This is not a release approval.

## Gate 1 — Automated verification

- [x] A previous backend workflow run completed successfully for commit `f366e65ebe509475816d6ca6467357c96809856b`, including browser module syntax, backend unit tests, Auth/Firestore Emulator integration tests and configuration validation (as recorded in the PR description).
- [ ] Re-run and confirm the current branch-head checks after the latest code changes; documentation-only commits may not trigger the path-filtered backend workflow.
- [ ] Resolve every failing or skipped check before merge.
- [ ] Confirm current browser module syntax and frontend/backend callable contract checks on the final code head.

## Gate 2 — Emulator and security coverage

- [ ] Run the full Auth and Firestore Emulator suite on the final code head.
- [ ] Confirm unauthenticated callable requests are rejected.
- [ ] Confirm owner/member authorization, block enforcement, message history privacy, report privacy and notification recipient isolation.
- [ ] Confirm malformed membership records and forged UIDs fail closed.
- [ ] Add and run abuse-rate-limit tests before adopting any rate-limit policy.
- [ ] Add failure-injection and resume tests before enabling account deletion.

## Gate 3 — Browser and staging validation

- [ ] Test the complete app in a real browser on desktop and mobile viewport sizes.
- [ ] Test sign-in, sign-out, account switching and protected-screen behavior.
- [ ] Test Connect flows with two independent test accounts.
- [ ] Test quiz, lessons, daily challenge, story reading and reward flows end to end.
- [ ] Verify service-worker update behavior and ensure old cached modules cannot break the new app.
- [ ] Verify production Firebase configuration separately; emulator success is not proof of production configuration.

## Gate 4 — Firebase operational prerequisites

- [ ] Confirm the required Firebase Functions deployment plan and billing implications. Cloud Functions deployment may require the Blaze pay-as-you-go plan; do not upgrade billing without explicit owner approval.
- [ ] Decide and test App Check initialization/enforcement. Do not enable enforcement until registered web clients and legitimate requests are verified.
- [ ] Confirm Functions region, secrets/configuration, quotas, logs and alerting.
- [ ] Confirm Firestore rules are reviewed independently from Admin SDK callable authorization.

## Gate 5 — Product, privacy and support decisions

- [ ] Approve message retention/anonymization policy.
- [ ] Approve report retention, access and moderation workflow.
- [ ] Complete durable account-deletion job design and failure/retry tests; keep deletion disabled until complete.
- [ ] Define group ownership transfer or closure before deleting an owner.
- [ ] Publish accurate privacy/terms language and support route for unavailable deletion.
- [ ] Confirm rewards and leaderboard behavior cannot be manipulated through direct client writes.

## Gate 6 — Release authorization

- [ ] Review the final PR diff and preview with the owner.
- [ ] Obtain explicit owner approval to merge.
- [ ] Obtain separate explicit approval for production deployment and any billing change.
- [ ] After release, run smoke tests and verify monitoring before announcing availability.

## Current boundary

PR #24 remains a draft. Its Cloudflare branch preview is separate from the public production site. No production deployment, merge, billing change, production data mutation or admin-dashboard change is authorized by this tracker.
