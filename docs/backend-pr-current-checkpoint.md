# Backend Foundation Pull Request Checkpoint

Date: 2026-11-28

## Current GitHub state

Pull request: https://github.com/Michael20046/QuizSpark-Game/pull/24

- Title: Prepare secure Firebase backend foundation
- State: open
- Draft: yes
- Merged: no
- Latest observed GitHub mergeability: mergeable
- Latest observed merge state: clean
- Head commit: `b2a6f317d617403bc81186ffd2136c763a339770`
- Base commit: `c28b95bd4c0330f6c4118da5261c066fc2ed7d53`
- Changed files reported by the PR: 69
- Additions/deletions reported by the PR: 6,138 / 216

These are point-in-time GitHub API results from 2026-11-28. Recheck before any merge because the branch or base may move.

## Latest automated checks

Two Backend scaffold checks for head `b2a6f31` completed successfully:

- Run 46195246091: https://github.com/Michael20046/QuizSpark-Game/actions/runs/46195246091
- Run 46195241648: https://github.com/Michael20046/QuizSpark-Game/actions/runs/46195241648

Earlier runs for commits `93858b9`, `7aca900`, and `abe29ca` include failures, but those are superseded by the successful checks on the current observed head. The successful checks are automated source/unit/emulator checks; they do not establish production Firebase deployment or full browser end-to-end readiness.

## Pull request contents

The current PR diff includes:

- Quiz frontend integration and server-side quiz-attempt/reward services
- Firebase Functions, Firestore rules and indexes
- Connect, messaging and group-related services/client integration
- Daily challenge, lessons, stories, community poll and account-deletion services
- Emulator/unit tests and release/security audit documents
- A modification to the production `index.html`

The PR description should be checked against this complete scope before review. The PR remains a draft.

## Release blockers and decisions still required

The source audit in `docs/backend-release-readiness-audit.md` identifies unresolved issues, including broad cross-user player-profile reads, broad review reads, App Check enforcement assessment, account-deletion coverage/policy, and incomplete browser end-to-end verification.

The frontend now calls Firebase callable functions, while `firebase.json` configures Functions deployment. Those callable functions are not confirmed deployed to the production Firebase project. Deploying Cloud Functions may require a Firebase Blaze billing upgrade and can incur charges. No billing change or paid deployment is authorized.

The current Firestore rules and client data-access patterns also need a coordinated migration; do not tighten rules blindly because existing site features may stop working.

## Release sequence

1. Finish source/diff and security review on this branch.
2. Resolve any remaining review findings and confirm the PR's final mergeability and checks.
3. Confirm the production Firebase configuration, required billing plan, and exact deployment costs/approval.
4. Obtain explicit approval before any billing upgrade, merge, or production deployment.
5. Deploy required backend services before enabling frontend features that call them.
6. Verify the live website in a real browser/account, including signup/sign-in and the enabled features.
7. Check Google review status after the website release and live verification, not as a prerequisite to releasing the website.

No merge, deployment, billing change, or production Firebase change was performed while updating this checkpoint.
