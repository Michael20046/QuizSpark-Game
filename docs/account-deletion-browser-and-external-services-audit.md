# Account deletion: browser storage and external services audit

Status: source inspection only, based on `main` `index.html` and `privacy.html`. No production code, user data, Firebase settings, or deployed services were changed.

## Browser-local data

The live page uses browser `localStorage` extensively (39 references in the inspected source). Confirmed account-scoped keys include:
- `quizspark-quiz-history-v1-{uid}`
- `quizspark_quiz_{uid}` (saved quiz draft)
- `quizspark-tournament-entry-v1-{uid}-{date}`

Other local keys store story progress, reading history/streaks, completed stories, bookmarks, favourites, private story thoughts, interactive-story progress, reader voice and display preferences. Several are device-wide rather than scoped to a user. The inspected page has no `localStorage.clear()` call.

Deletion design:
- Remove only keys that can be reliably attributed to the deleting UID.
- Preserve general reader preferences and shared-device data unless the user explicitly chooses a full device-data clear.
- Do not claim that server-side account deletion clears browser data on other devices.
- Add a post-deletion cleanup step on the current device only after the server confirms completion; make it safe if local cleanup fails.

## External services and SDKs visible in source

- Firebase Authentication and Cloud Firestore are initialized for project `quizspark-65dbd`.
- Google Analytics 4 is loaded through Google Tag Manager's gtag script with measurement ID `G-95HWM1FE69`; the page sends at least a `quiz_complete` event through its analytics helper.
- Google AdSense script is loaded with publisher client ID `ca-pub-2631012541843607`.
- Firebase configuration contains a Storage bucket name, but this source inspection found no Firebase Storage SDK import, upload, or object-delete operation in `index.html`.
- Contact link points to `mj1311407@gmail.com`.

## Limits of this audit

This is a static source inspection, not a review of the live Firebase console, Google Analytics property, AdSense account, billing account, Google Play account, email inbox, or provider retention settings. It does not establish what data those providers currently hold, whether analytics events include personal data, or what deletion APIs/retention settings are enabled. No crash-reporting SDK or support-ticket integration was identified in the inspected HTML, but that does not prove none exists elsewhere.

## Required follow-up before a complete deletion claim

1. Confirm Firebase Auth and Firestore are the only active account databases; inspect deployed functions and all collections in the actual project.
2. Review Analytics event parameters and provider retention settings; do not send email, UID, or other direct identifiers in analytics.
3. Review AdSense/Google publisher disclosures and consent requirements for the jurisdictions served; distinguish advertising cookies/device identifiers from account profile data.
4. Check Firebase Storage contents and any other Google Cloud services in the project, even though the current page does not upload files through the Storage SDK.
5. Decide how support emails are handled and whether requests/complaints must be retained.
6. Provide a clear explanation that browser-local reading preferences and progress on other devices may remain until cleared there.
7. Update the Privacy Policy to accurately identify analytics, advertising, Firebase processing, local storage, report retention and deletion limitations before enabling new account features.

## Release boundary

Do not state that all personal data is erased from every provider/device until provider settings, data stores, backups and legal retention obligations are verified. This audit does not authorize changes to analytics, AdSense, Firebase, or the live privacy policy.
