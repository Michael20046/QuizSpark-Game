# Account deletion: message-data audit

Status: read-only audit and design notes. No message content is deleted, retained by a new rule, or rewritten by this document. No production services or data are changed.

## Direct conversations

The messaging service derives a conversation document ID by sorting the two participant UIDs and joining them with an underscore. A conversation is stored at:

- `directConversations/{conversationId}`
- `directConversations/{conversationId}/messages/{messageId}`

The parent document stores:
- `memberUids`: the two participant UIDs;
- `lastMessageAt`;
- `lastMessageSenderUid`;
- `lastMessagePreview` (up to 120 characters of the latest message);
- `updatedAt`.

Each message stores:
- `senderUid`;
- `text` (up to 2,000 characters);
- `createdAt`.

The current list endpoint returns the latest 50 messages in chronological display order. It does not currently apply a deleted-account display-name transformation.

## Group conversations

Group data is stored at:
- `connectGroups/{groupId}`
- `connectGroups/{groupId}/members/{uid}`
- `connectGroups/{groupId}/messages/{messageId}`

Each group message stores `senderUid`, `text`, and `createdAt`. The group parent stores `lastMessageAt`, `lastMessageSenderUid`, and `lastMessagePreview`. The current group message endpoint returns the latest 50 messages to active members.

## Deletion implications

Deleting only the conversation or group parent does not cascade-delete its nested message documents. A complete deletion implementation must explicitly enumerate and process nested messages, and must consider parent metadata and membership records.

A direct-message deletion policy affects the other participant, not just the deleting account. A group-message policy affects every remaining group member. Therefore message-body retention or erasure must not be selected implicitly by a backend helper.

If a future approved policy retains messages but anonymizes their author, the implementation would need to consistently handle:
- each message's `senderUid`;
- direct-conversation `memberUids` and latest-sender metadata;
- group-message sender IDs and group latest-sender metadata;
- previews that may contain personal information;
- UI rendering for a neutral deleted-account label;
- search, export, moderation and report workflows, if those are added.

If a future policy deletes message bodies, the implementation must also handle nested message documents, conversation/group previews and latest-message metadata, and prove that remaining participants see a coherent conversation rather than broken or misleading state.

## Safe current boundary

The current account-deletion helper does not delete direct conversations, direct messages, group messages, or abuse reports. This is intentional pending an approved retention policy and an end-to-end design. It must not be described as complete account erasure yet.

## Tests required after policy approval

- Direct conversation where deleting user sent messages and received messages.
- Conversation where the other participant remains active and can still access permitted history.
- Group where deleting user authored messages and other members remain.
- Last-message preview and sender metadata after anonymization or deletion.
- Multiple message pages (more than the 50-message display limit).
- Large nested collections requiring multiple batches.
- Retry after a partial nested-message cleanup.
- Reports referencing a message or either participant, according to the approved report-retention policy.
