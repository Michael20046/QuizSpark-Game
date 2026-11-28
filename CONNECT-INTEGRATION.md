# QuizSpark Connect frontend integration

The callable-function client adapter is in `connect-client.mjs`.

## Initialize it

The main QuizSpark page already initializes Firebase `app` and `auth`. Import the adapter from the page's JavaScript module:

```js
import { createConnectClient } from "./connect-client.mjs";

const connect = createConnectClient(app, auth);
connect.onAuthStateChanged(user => {
  // Show Connect only for a signed-in account.
});
```

## Available methods

- Friends: `listFriends()`, `listFriendRequests()`, `sendFriendRequest({ toUid })`, `respondToFriendRequest({ requestId, decision })`
- Groups: `listPublicGroups({ limit })`, `createGroup({ name, description, visibility })`, `joinGroup({ groupId })`
- Direct messages: `listDirectMessages({ otherUid })`, `sendDirectMessage({ otherUid, text })`
- Group messages: `listGroupMessages({ groupId })`, `sendGroupMessage({ groupId, text })`
- Notifications: `listNotifications({ limit })`, `markNotificationRead({ notificationId })`
- Safety: `blockMember({ targetUid })`, `unblockMember({ targetUid })`, `reportMember({ targetUid, reason, details })`, `removeGroupMember({ groupId, memberUid })`

Every method requires an authenticated Firebase user. Firebase callable requests carry the user's auth token automatically. The adapter deliberately avoids direct client access to protected Connect Firestore collections.

## Deployment status

This is frontend integration code on the `backend-foundation` draft branch. The callable functions are not deployed, and the live website does not import this adapter. Deploying Cloud Functions requires the Firebase Blaze plan and explicit billing approval. Do not merge this branch or change production Firestore rules until the complete frontend flow has been reviewed and tested.
