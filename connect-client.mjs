import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

/**
 * Client adapter for QuizSpark Connect callable functions.
 * All Connect reads/writes go through authenticated callable functions;
 * this module intentionally does not access protected Firestore collections.
 */
export function createConnectClient(app, auth) {
  if (!app || !auth) throw new TypeError("A Firebase app and Auth instance are required.");
  const functions = getFunctions(app, "us-central1");

  const call = (name) => {
    const callable = httpsCallable(functions, name);
    return async (payload = {}) => {
      if (!auth.currentUser) {
        const error = new Error("Please sign in to use QuizSpark Connect.");
        error.code = "unauthenticated";
        throw error;
      }
      const result = await callable(payload);
      return result.data;
    };
  };

  return Object.freeze({
    onAuthStateChanged: (callback) => onAuthStateChanged(auth, callback),
    sendFriendRequest: call("sendFriendRequest"),
    respondToFriendRequest: async ({ fromUid, decision }) => call("respondToFriendRequest")({ fromUid, decision }),
    listFriends: call("listConnectFriends"),
    listFriendRequests: call("listConnectFriendRequests"),
    createGroup: call("createConnectGroup"),
    joinGroup: call("joinConnectGroup"),
    listPublicGroups: call("listPublicConnectGroups"),
    sendDirectMessage: async ({ toUid, text }) => call("sendDirectMessage")({ toUid, text }),
    listDirectMessages: async ({ otherUid }) => call("listDirectMessages")({ otherUid }),
    sendGroupMessage: call("sendGroupMessage"),
    listGroupMessages: call("listGroupMessages"),
    listNotifications: call("listConnectNotifications"),
    markNotificationRead: call("markConnectNotificationRead"),
    blockMember: call("blockConnectMember"),
    unblockMember: call("unblockConnectMember"),
    reportMember: call("reportConnectMember"),
    removeGroupMember: async ({ groupId, targetUid }) => call("removeConnectGroupMember")({ groupId, targetUid })
  });
}
