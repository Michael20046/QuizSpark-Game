# QuizSpark Connect data-retention inventory

## Purpose

This inventory records what the current backend stores and what the current account-deletion helper does not remove. It is a technical inventory, not an approved retention policy. Do not infer that retained data may be kept indefinitely or that it has already been anonymized.

## Current data locations and behavior

| Data | Firestore location | Identity/content fields | Current deletion-helper behavior |
|---|---|---|---|
| Direct messages | `directConversations/{pairId}/messages/{messageId}` | `senderUid`, `text`, `createdAt` | Not deleted or anonymized |
| Direct conversation summary | `directConversations/{pairId}` | `memberUids`, `lastMessageSenderUid`, `lastMessagePreview`, timestamps | Not deleted or anonymized |
| Group messages | `connectGroups/{groupId}/messages/{messageId}` | `senderUid`, `text`, `createdAt` | Not deleted or anonymized |
| Abuse reports | `connectReports/{reportId}` | `reporterUid`, `targetUid`, `category`, `details`, `status`, `createdAt` | Not deleted or anonymized |
| Group membership | `connectGroups/{groupId}/members/{uid}` | `uid`, `role`, `status`, join/removal timestamps | Non-owner membership is marked removed; group ownership blocks deletion |

The current helper also removes account-owned profiles, reviews, quiz attempts, reward-ledger entries, friend requests, friendships, blocks and notifications. It does not recursively delete Firestore subcollections.

## Privacy consequences requiring a product decision

- A deleted account's direct and group messages can remain readable to other authorized conversation or group members.
- A direct conversation summary can retain a message preview and the sender UID even when the message document remains.
- A report can retain both reporter and reported-member UIDs, as well as report details.
- Deleting a profile document does not itself anonymize UIDs embedded in other documents.
- Removing a member from a group changes membership state; it does not erase that member's earlier messages.

## Required policy choices before enabling deletion

1. Decide whether messages are erased, replaced with a neutral tombstone, or retained for a documented and time-limited safety/legal purpose.
2. If messages are retained, decide whether sender identity is replaced with a stable neutral label, how conversation summaries are scrubbed, and what participants are told.
3. Decide whether reports are retained, redacted, or anonymized when the reporter or reported member deletes an account; specify the minimum fields and retention period.
4. Define who may access retained reports and audit records, and how access is logged.
5. Define retention periods, expiry jobs, exception handling and user-facing deletion confirmation.
6. Include every nested collection and any future Connect data in a maintained deletion inventory.

## Release safeguards

- Keep `deleteMyAccount` fail-closed until the policy is approved and a durable, resumable deletion workflow is implemented.
- Do not delete Firebase Auth identity before every required data stage completes.
- Test deletion of both message participants, group senders, report submitters and reported members.
- Test conversation summary scrubbing, group ownership transfer/closure, retries, partial failures and batch pagination.
- Do not claim that account deletion is available or complete while retained data behavior remains unresolved.
- This document and the development branch do not authorize production deployment, billing changes, production data deletion or admin-dashboard changes.
