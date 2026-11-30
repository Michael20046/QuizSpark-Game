# Account-linked data inventory (backend branch audit)

Status: source-code inventory only, not a deletion implementation. Reviewed on the `backend-foundation` branch. This document does not change production data, rules, billing, or deployment.

## Firestore records confirmed in backend source

| Collection / path | Account linkage observed | Deletion implications |
|---|---|---|
| `players/{uid}` | Document ID is the Auth UID; stores player profile and aggregates. | Delete only the authenticated account's document after all dependent flows are migrated. |
| `reviews/{uid}` | Document ID and `uid` field identify the author. | Delete the matching account review. |
| `quizAttempts/{attemptId}` | `uid` field identifies attempt owner; includes answers/answer key and result. | Query and delete only attempts whose `uid` equals the deleting UID. |
| `quizRewardLedger/{uid}_{attemptId}` | Document ID begins with UID; document also stores `uid`. | Delete only ledger records owned by UID. Keep shared catalogue content. |
| `quizQuestionBank/{questionId}` | Shared question content; no per-user owner field in the pilot. | Preserve; it is not account-owned data. |
| `friendRequests/{fromUid_toUid}` | `fromUid` and `toUid` identify both parties; status may be pending, accepted, declined or expired. | Remove or safely close every request where either party is UID. |
| `friendships/{sortedUidA_sortedUidB}` | `memberUids` array contains both participants. | Remove relationship records containing UID; do not touch unrelated pairs. |
| `userBlocks/{blockerUid_blockedUid}` | `blockerUid` and `blockedUid` identify both parties; ID is directional. | Remove records where UID is either blocker or blocked. |
| `notifications/{notificationId}` | `recipientUid` and `actorUid`; notification may be addressed to another user but created by the deleting account. | Remove notifications where UID is recipient or actor, according to the approved retention policy. |
| `connectReports/{reportId}` | `reporterUid`, `targetUid`, category, details and status. | Do not automatically erase. Requires a documented safety/report retention policy and restricted access. |
| `connectGroups/{groupId}` | `ownerUid` identifies group owner; group has status and member count. | Owner departure requires an explicit transfer, archive or group-deletion policy. |
| `connectGroups/{groupId}/members/{uid}` | Membership document ID and `uid` field identify member; role may be owner/moderator/member; status active/removed. | Remove or mark membership removed; update counts transactionally; handle owner role separately. |
| `connectGroups/{groupId}/messages/{messageId}` | `senderUid` identifies author; text is visible to group members. | Apply approved message retention/anonymization policy; deleting a group parent does not cascade. |
| `directConversations/{conversationId}` | `memberUids` array; last-message metadata includes sender UID and preview. | Conversation metadata is shared by participants; cannot simply delete the parent without a recipient-retention decision. |
| `directConversations/{conversationId}/messages/{messageId}` | `senderUid`, text and timestamp. | Apply approved message retention/anonymization policy; explicitly process nested messages. |

## Important implementation details

- Direct conversation IDs are the two UIDs sorted and joined with an underscore.
- Friendship IDs use the same sorted-pair convention.
- Friend request IDs are directional: `fromUid_toUid`.
- Block IDs are directional: `blockerUid_blockedUid`.
- Group membership is a subcollection; messages are another subcollection under the same group.
- Firestore document deletion does not recursively delete subcollection documents.
- Group owner membership is created with role `owner`; ordinary joins create role `member`. A group owner cannot be removed through the current member-removal callable.
- Direct-message conversation parent fields include `memberUids`, `lastMessageAt`, `lastMessageSenderUid`, `lastMessagePreview` and `updatedAt`.
- Group parent fields include `ownerUid`, `memberCount`, `status`, `lastMessageSenderUid` and `lastMessagePreview`.

## Not yet verified by this source review

This backend source inventory does not establish whether the production project also contains account-linked Firebase Storage objects, Analytics exports, crash logs, support records, backups, or other external processors. The live website's localStorage keys and all browser-side Firestore paths require a separate complete audit. Do not describe account erasure as complete until those sources and their retention behavior are verified.

## Safe next implementation order

1. Add owner-scoped deletion queries and emulator fixtures for quiz attempts, reward ledger, friend requests, friendships, blocks and notifications.
2. Add retry-safe paginated/batched processing and a durable deletion job before processing an unbounded account.
3. Keep reports under a separately approved retention rule.
4. Do not delete or rewrite messages, group parents, or group ownership until retention and ownership policies are approved.
5. Delete the Firebase Auth user only after all required cleanup is complete or durably queued with a reliable retry mechanism.
