# Account deletion: required test matrix

Status: audit/design only. This document does not change the live website, Firebase data, Firestore rules, or deployed services.

The current `deleteAccountRecords` helper deletes only `players/{uid}` and `reviews/{uid}`, then deletes the Firebase Auth user. Existing unit tests cover that limited sequence and its failure/retry paths. The current emulator test verifies only those two documents and the Auth user. This is not complete account erasure.

## Required coverage before deployment

| Area | Seed / setup | Required assertion |
|---|---|---|
| Authentication | No caller, wrong UID, stale `auth_time`, recent `auth_time` | Reject unauthenticated, cross-account, or stale requests; only the authenticated UID is eligible. |
| Profile and review | `players/{uid}`, `reviews/{uid}` | Both are removed; a different user's documents remain unchanged. |
| Quiz records | `quizAttempts` documents owned by UID; `quizRewardLedger` records owned by UID | All account-owned attempt and ledger records are removed; shared `quizQuestionBank` content remains. |
| Friend data | Incoming/outgoing `friendRequests`, `friendships`, `userBlocks` involving UID | Account's relationship records are removed or safely rewritten according to the final policy; unrelated users' records remain valid. |
| Notifications | `notifications` addressed to/from UID | Account-linked notifications are removed; no other user's notifications are accidentally deleted. |
| Direct messages | `directConversations/{id}` parent and nested `messages` where UID is a member or sender | Apply an approved retention/anonymization policy; handle nested messages explicitly because deleting a Firestore parent does not cascade. |
| Groups | `connectGroups/{id}/members/{uid}`; groups owned by UID | Remove membership; transfer ownership or archive groups under a defined rule; maintain accurate member counts. |
| Group messages | Nested messages authored by UID | Apply approved retention/anonymization policy; preserve other members' access only where policy permits. |
| Reports | `connectReports` where UID is reporter or target | Apply a documented safety/legal retention rule with restricted access; do not silently erase evidence needed for an active report. |
| Partial failures | Inject failure after each collection/batch and before Auth deletion | Deletion job is durable, retryable and idempotent; Auth is not removed before required cleanup is safely completed or durably queued. |
| Scale | More records than one Firestore batch can hold | Chunk work safely; resume from durable progress without exceeding batch limits or skipping records. |
| Local browser data | Account-scoped localStorage keys and device-level preferences | Clear only the deleting account's scoped data; preserve unrelated accounts and general preferences unless the user explicitly chooses a full device-data reset. |
| Observability | Successful, failed and retried deletion | Record minimal operational status without logging message bodies, tokens, passwords or unnecessary personal data. |

## Policy decisions required

1. **Messages:** choose whether messages authored by a deleted account are deleted for everyone, or retained for the other participant/group with the sender identity replaced by a neutral label. The implementation must follow the published retention policy.
2. **Groups:** define what happens when the deleting account owns a group (transfer to an eligible moderator/member, or archive/delete the group).
3. **Reports:** define a limited retention period and authorized reviewer access for abuse reports.
4. **Device data:** explain that deleting server data cannot remotely erase browser storage on every device; provide a safe local cleanup flow.

## Release gate

Do not deploy the deletion callable or advertise account deletion as complete until:
- the policy decisions above are approved and reflected in the privacy policy;
- the deletion workflow covers every confirmed account-linked collection and nested subcollection;
- emulator tests prove cross-user isolation, nested cleanup, failure recovery, retry safety and large-account behavior;
- the user-facing reauthentication and confirmation flow is connected and tested;
- the branch conflict is resolved and the full CI suite passes;
- Firebase billing/deployment approval is obtained separately.

Shared question-bank content is not user-owned data and must not be deleted as part of an individual account-erasure request.
