# Account deletion: abuse-report and privacy-retention audit

Status: source-code audit and design notes only. No report records, privacy-policy text, production data, Firestore rules, billing, or deployed services are changed by this document.

## Report data confirmed in source

The `reportConnectMember` callable writes one document to `connectReports/{reportId}` with these fields:

- `reporterUid`: account that submitted the report;
- `targetUid`: account being reported;
- `category`: one of `harassment`, `spam`, `inappropriate-content`, `impersonation`, or `other`;
- `details`: optional user-entered description, trimmed and limited to 500 characters;
- `status`: initially `open`;
- `createdAt`: timestamp.

The source currently contains report creation, but this review did not find a report-review/moderation workflow or a defined retention schedule. The deletion helper currently leaves reports untouched. The report collection is not included in its deletion queries.

## Privacy-policy comparison

The current `privacy.html` describes information used for security, abuse investigation and privacy requests. It says information is retained as reasonably needed and that some information may be retained for legal, security or legitimate operational reasons. It does not specifically explain:
- what a member report contains;
- how reports are reviewed or who may access them;
- how long reports are retained;
- how deletion of the reporter or reported account affects an open or closed report;
- how a report may be retained while account profile data is erased.

This is a documentation gap to resolve before the new Connect/report feature is launched. The current privacy page should not be silently treated as approval for an indefinite report-retention period.

## Recommended policy for review (not yet approved)

1. Retain a report only for a defined, limited period needed to investigate safety issues, appeals and repeat abuse.
2. Restrict report access to specifically authorized moderators/admins; ordinary users must not be able to read the report collection.
3. When the reporter deletes their account, remove direct account identifiers from the report where feasible, while retaining only the minimum report record needed for a still-open investigation or a documented retention obligation.
4. When the reported account deletes their account, do not automatically erase an open report or evidence needed to resolve it. Remove or replace direct identifiers when the retention purpose ends.
5. Define separate retention durations for open reports, resolved reports and records subject to a documented legal hold. The durations must be chosen by the service owner with applicable legal requirements in mind; this audit does not invent a period.
6. Do not retain message bodies or other conversation content in a report unless the reporting flow explicitly collects that evidence, tells the user what is submitted, and the retention/access rules cover it.
7. Log moderation access and status changes without copying report details into general application logs.

## Technical work required after approval

- Implement moderator-only report listing and status-update endpoints with server-side authorization; a browser-only admin UID check is not sufficient.
- Add retention metadata (for example, a review status, resolution timestamp, retention-until timestamp, and deletion/anonymization status) only after the policy is finalized.
- Add deletion behavior for both `reporterUid` and `targetUid` that respects open investigations and the approved schedule.
- Add tests for reporter deletion, target deletion, open and resolved reports, restricted access, expiry processing, and retries.
- Ensure ordinary users cannot query report documents directly through Firestore rules.
- Update the Privacy Policy and, where appropriate, the in-product report notice before enabling reporting for users.

## Release boundary

Do not claim reports are moderated, securely reviewed, or automatically purged on a defined schedule until the workflow, authorization, retention job, tests and policy are implemented and verified. Do not delete reports as part of account deletion until the retention policy is approved. This audit does not make the Connect feature production-ready.
