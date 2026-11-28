# Firebase Deployment Configuration and Live-Project Verification Audit

Date: 2026-11-28

## Scope

Static inspection of repository configuration on `main` and `backend-foundation`. No Firebase Console, Google Cloud Billing, Authentication, Firestore, Functions, Storage, App Check, Analytics, or AdSense account was accessed. This document distinguishes repository evidence from settings that can only be verified in the live project.

## Repository evidence

### Production branch (`main`)

The repository root on `main` does not contain:
- `.firebaserc`
- `firebase.json`
- `firestore.rules`
- `firestore.indexes.json`
- a Firebase deployment workflow

The `.github/workflows` directory on `main` contains:
- `static.yml` — GitHub Pages deployment on pushes to `main`, plus manual workflow dispatch.
- `backend-check.yml` — backend syntax/config and emulator checks for backend-related changes; it is not a Firebase deployment workflow.

The Pages workflow validates the main inline JavaScript module and deploys the repository files to GitHub Pages. It does not deploy Firestore rules, indexes, Cloud Functions, Firebase Hosting, or Storage rules.

### Backend foundation branch

Inspected files:
- `.firebaserc` SHA `e7f3819e21a1b3fb534523a0fb2074a54b98d78f`
- `firebase.json` SHA `76669e134da4647c629eabd8d57da29314070439`
- `firestore.rules` SHA `c7d2c9c9a8069058f72492b677c4371395eaddfe`
- `backend-check.yml` SHA `af16c2e7b2c8418a89c257ea10cc445fc35103b2`
- `static.yml` SHA `4728face32481d750f716024f8f555adf5e1cd9c`

The project alias in `.firebaserc` is `quizspark-65dbd`.

The branch `firebase.json` configures:
- Cloud Functions source directory `functions`
- Firestore rules file `firestore.rules`
- Firestore indexes file `firestore.indexes.json`
- Auth and Firestore emulator ports

It does not configure Firebase Hosting, Firebase Storage rules, or an automated Firebase deployment target.

The backend workflow:
- runs backend syntax checks and unit tests
- runs Auth and Firestore Emulator integration tests
- validates JSON configuration
- runs on backend branch pushes and pull requests targeting `main` for selected backend paths

It contains no `firebase deploy` command and no step that deploys functions, Firestore rules, indexes, or Storage rules. A passing workflow therefore proves only the configured checks passed, not that any Firebase service was deployed or is active.

## Confirmed deployment boundary

The public website deployment mechanism is GitHub Pages. The backend branch contains Firebase project configuration and backend code, but repository configuration alone does not deploy it. No Firebase deployment automation was found in the inspected workflows.

The presence of `.firebaserc` naming `quizspark-65dbd` is not proof that the branch has authenticated to, or changed, that project. The presence of `firestore.rules` is not proof those rules are deployed.

## Live Firebase Console checks still required

These checks cannot be completed from repository source alone. Before release, an authorized project owner should inspect the Firebase Console / Google Cloud Console for project `quizspark-65dbd` and record the actual current state:

1. **Firestore Rules:** deployed rules text/version, publish time, and whether it matches the intended reviewed rules.
2. **Firestore Indexes:** deployed composite indexes and any missing-index errors.
3. **Authentication:** enabled sign-in providers, authorized domains, email/password settings, Google OAuth configuration, account recovery and deletion behavior.
4. **Cloud Functions:** deployed function names, regions, runtime versions, environment configuration, logs and errors. Confirm whether any functions exist at all.
5. **Billing:** current plan and billing-account linkage. Cloud Functions deployment may require Blaze and billing approval; do not upgrade or deploy paid resources without explicit owner approval.
6. **App Check:** registered web app, provider configuration, enforcement status for Firestore, Authentication and callable Functions where supported.
7. **Storage:** bucket existence, deployed Storage rules, access policy, object inventory and whether any user data is stored there.
8. **Authorized domains and API keys:** verify expected web domains and API restrictions; never publish secret service credentials in repository documentation.
9. **Monitoring and abuse controls:** budget alerts, quotas, error monitoring, rate limits and abuse response process. Budget alerts are notifications, not guaranteed spending caps.
10. **Data lifecycle:** backups/exports, retention, deletion, analytics and third-party processing settings.

Do not paste service-account private keys, OAuth client secrets, passwords, billing identifiers, or user personal data into chat or GitHub issues. If evidence is shared for review, redact sensitive values.

## Release blockers

- The currently deployed Firestore rules have not been independently verified.
- No Firebase deployment workflow was found; backend deployment status cannot be established from GitHub Actions configuration.
- Actual deployed Functions, App Check enforcement, Auth provider settings, Storage rules and billing linkage remain unknown.
- The draft rules still allow broad authenticated reads of player documents and reviews, and admin access is not server-enforced for the existing dashboards.
- The backend feature set remains unmerged and has known unfinished production requirements documented in the other release-readiness audits.

## Recommended next action

Perform a read-only live-console inspection first. Capture the deployed Firestore rules and service inventory, without changing settings. Compare that evidence against the repository audits before approving any deployment. Do not deploy the draft backend or modify billing as part of this audit.

## Change record

Documentation only. No production source, GitHub Pages deployment, Firebase setting, security rule, function, database record, or billing configuration was changed.
