"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { sendDirectMessage, sendGroupMessage, listDirectMessages, listGroupMessages } = require("./messaging-service");
class TestHttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }

test("Connect messaging requires accepted friendship or active group membership", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "messaging-emulator-test");
  const db = getFirestore(app);
  const alice = "message-alice", bob = "message-bob", stranger = "message-stranger";
  const friendshipId = [alice, bob].sort().join("_");
  const groupId = "42345678-1234-4234-8234-123456789abc";
  const error = code => e => e.code === code;
  try {
    await db.collection("friendships").doc(friendshipId).set({ memberUids: [alice, bob].sort() });
    await assert.rejects(sendDirectMessage({ db, uid: null, data: { toUid: bob, text: "Hello" }, HttpsError: TestHttpsError }), error("unauthenticated"));
    await assert.rejects(sendDirectMessage({ db, uid: stranger, data: { toUid: bob, text: "Hello" }, HttpsError: TestHttpsError }), error("permission-denied"));
    const direct = await sendDirectMessage({ db, uid: alice, data: { toUid: bob, text: " Hello there " }, now: () => 1000, randomUUID: () => "direct-message-1", HttpsError: TestHttpsError });
    assert.equal(direct.success, true);
    assert.equal((await db.collection("directConversations").doc(friendshipId).collection("messages").doc("direct-message-1").get()).data().text, "Hello there");
    const history = await listDirectMessages({ db, uid: bob, data: { otherUid: alice }, HttpsError: TestHttpsError });
    assert.equal(history.messages.length, 1);
    await assert.rejects(listDirectMessages({ db, uid: stranger, data: { otherUid: alice }, HttpsError: TestHttpsError }), error("permission-denied"));
    await db.collection("userBlocks").doc(bob + "_" + alice).set({ blockerUid: bob, blockedUid: alice });
    await assert.rejects(sendDirectMessage({ db, uid: alice, data: { toUid: bob, text: "Again" }, HttpsError: TestHttpsError }), error("permission-denied"));
    const group = db.collection("connectGroups").doc(groupId);
    await group.set({ status: "active", visibility: "public", memberCount: 1 });
    await group.collection("members").doc(alice).set({ uid: alice, role: "owner", status: "active" });
    await assert.rejects(sendGroupMessage({ db, uid: stranger, data: { groupId, text: "Not a member" }, HttpsError: TestHttpsError }), error("permission-denied"));
    const sent = await sendGroupMessage({ db, uid: alice, data: { groupId, text: "Welcome to the group" }, now: () => 2000, randomUUID: () => "group-message-1", HttpsError: TestHttpsError });
    assert.equal(sent.success, true);
    assert.equal((await group.collection("messages").doc("group-message-1").get()).data().senderUid, alice);
    const groupHistory = await listGroupMessages({ db, uid: alice, data: { groupId }, HttpsError: TestHttpsError });
    assert.equal(groupHistory.messages.length, 1);
    await assert.rejects(listGroupMessages({ db, uid: stranger, data: { groupId }, HttpsError: TestHttpsError }), error("permission-denied"));
    await assert.rejects(sendGroupMessage({ db, uid: alice, data: { groupId, text: " ".repeat(1) }, HttpsError: TestHttpsError }), error("invalid-argument"));
  } finally {
    const group = db.collection("connectGroups").doc(groupId);
    await Promise.all([
      group.collection("members").doc(alice).delete().catch(() => {}),
      group.collection("messages").doc("group-message-1").delete().catch(() => {}),
      group.delete().catch(() => {}),
      db.collection("friendships").doc(friendshipId).delete().catch(() => {}),
      db.collection("userBlocks").doc(bob + "_" + alice).delete().catch(() => {}),
      db.collection("directConversations").doc(friendshipId).collection("messages").doc("direct-message-1").delete().catch(() => {}),
      db.collection("directConversations").doc(friendshipId).delete().catch(() => {})
    ]);
    await deleteApp(app);
  }
});

test("direct messaging rejects colliding conversation IDs for different UID pairs", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "messaging-collision-test");
  const db = getFirestore(app);
  const error = code => e => e.code === code;
  // ["a_b", "c"] and ["a", "b_c"] both produced "a_b_c" under
  // the legacy underscore-joined conversation ID.
  const collisionRef = db.collection("friendships").doc("a_b_c");
  try {
    await collisionRef.set({ memberUids: ["a", "b_c"] });
    await assert.rejects(
      sendDirectMessage({ db, uid: "a_b", data: { toUid: "c", text: "Must not enter another pair's chat" }, HttpsError: TestHttpsError }),
      error("permission-denied")
    );
    await assert.rejects(
      listDirectMessages({ db, uid: "a_b", data: { otherUid: "c" }, HttpsError: TestHttpsError }),
      error("permission-denied")
    );
    assert.equal((await db.collection("directConversations").doc("a_b_c").get()).exists, false);
  } finally {
    await collisionRef.delete().catch(() => {});
    await deleteApp(app);
  }
});
