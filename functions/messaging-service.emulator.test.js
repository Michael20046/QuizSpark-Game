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
    const blockRef = db.collection("userBlocks").doc(bob + "_" + alice);
    await blockRef.set({ blockerUid: bob, blockedUid: alice });
    await assert.rejects(sendDirectMessage({ db, uid: alice, data: { toUid: bob, text: "Again" }, HttpsError: TestHttpsError }), error("permission-denied"));
    await assert.rejects(listDirectMessages({ db, uid: alice, data: { otherUid: bob }, HttpsError: TestHttpsError }), error("permission-denied"));
    await assert.rejects(listDirectMessages({ db, uid: bob, data: { otherUid: alice }, HttpsError: TestHttpsError }), error("permission-denied"));
    assert.equal((await db.collection("directConversations").doc(friendshipId).collection("messages").get()).size, 1);
    await blockRef.delete();
    const historyAfterUnblock = await listDirectMessages({ db, uid: alice, data: { otherUid: bob }, HttpsError: TestHttpsError });
    assert.equal(historyAfterUnblock.messages.length, 1);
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


test("message history validates conversation ownership and returns only safe message fields", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "messaging-history-integrity-test");
  const db = getFirestore(app);
  const alice = "history-alice", bob = "history-bob", mallory = "history-mallory";
  const conversationId = [alice, bob].sort().join("_");
  const conversationRef = db.collection("directConversations").doc(conversationId);
  const friendshipRef = db.collection("friendships").doc(conversationId);
  const groupId = "52345678-1234-4234-8234-123456789abc";
  const groupRef = db.collection("connectGroups").doc(groupId);
  const error = code => e => e.code === code;
  try {
    await friendshipRef.set({ memberUids: [alice, bob].sort() });
    await conversationRef.set({ memberUids: [alice, mallory].sort() });
    await assert.rejects(
      sendDirectMessage({ db, uid: alice, data: { toUid: bob, text: "Do not overwrite a foreign conversation" }, HttpsError: TestHttpsError }),
      error("permission-denied")
    );
    await assert.rejects(
      listDirectMessages({ db, uid: bob, data: { otherUid: alice }, HttpsError: TestHttpsError }),
      error("permission-denied")
    );

    await conversationRef.set({ memberUids: [alice, bob].sort() });
    await conversationRef.collection("messages").doc("valid").set({
      senderUid: alice, text: "A valid message", createdAt: new Date(1000), privateExtra: "must not be returned"
    });
    await conversationRef.collection("messages").doc("spoofed").set({
      senderUid: mallory, text: "A forged sender", createdAt: new Date(2000), secret: "must not be returned"
    });
    const history = await listDirectMessages({ db, uid: bob, data: { otherUid: alice }, HttpsError: TestHttpsError });
    assert.equal(history.messages.length, 1);
    assert.deepEqual(Object.keys(history.messages[0]).sort(), ["createdAt", "id", "senderUid", "text"]);
    assert.equal(history.messages[0].text, "A valid message");

    await groupRef.set({ status: "active", memberCount: 1 });
    await groupRef.collection("members").doc(alice).set({ uid: alice, role: "owner", status: "active" });
    await groupRef.collection("members").doc(mallory).set({ uid: "someone-else", role: "member", status: "removed" });
    await groupRef.collection("messages").doc("group-valid").set({
      senderUid: alice, text: "Group message", createdAt: new Date(3000), privateExtra: "must not be returned"
    });
    await groupRef.collection("messages").doc("group-malformed").set({
      senderUid: "", text: "Malformed sender", createdAt: new Date(4000)
    });
    await groupRef.collection("messages").doc("group-unknown-sender").set({
      senderUid: "unknown-sender", text: "No membership record exists", createdAt: new Date(5000)
    });
    await groupRef.collection("messages").doc("group-mismatched-membership").set({
      senderUid: mallory, text: "Membership UID does not match document ID", createdAt: new Date(6000)
    });
    const groupHistory = await listGroupMessages({ db, uid: alice, data: { groupId }, HttpsError: TestHttpsError });
    assert.equal(groupHistory.messages.length, 1);
    assert.deepEqual(Object.keys(groupHistory.messages[0]).sort(), ["createdAt", "id", "senderUid", "text"]);
    await groupRef.collection("members").doc(alice).update({ uid: "forged-viewer" });
    await assert.rejects(
      listGroupMessages({ db, uid: alice, data: { groupId }, HttpsError: TestHttpsError }),
      error("permission-denied")
    );
  } finally {
    await Promise.all([
      ...["valid", "spoofed"].map(id => conversationRef.collection("messages").doc(id).delete().catch(() => {})),
      conversationRef.delete().catch(() => {}),
      friendshipRef.delete().catch(() => {}),
      groupRef.collection("members").doc(alice).delete().catch(() => {}),
      groupRef.collection("members").doc(mallory).delete().catch(() => {}),
      ...["group-valid", "group-malformed", "group-unknown-sender", "group-mismatched-membership"].map(id => groupRef.collection("messages").doc(id).delete().catch(() => {})),
      groupRef.delete().catch(() => {})
    ]);
    await deleteApp(app);
  }
});


test("group history preserves valid removed-member messages but rejects invalid sender memberships", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "messaging-removed-sender-test");
  const db = getFirestore(app);
  const groupId = "62345678-1234-4234-8234-123456789abc";
  const groupRef = db.collection("connectGroups").doc(groupId);
  const viewer = "removed-history-viewer";
  const formerMember = "removed-history-former";
  const badRole = "removed-history-bad-role";
  const badStatus = "removed-history-bad-status";
  const error = code => e => e.code === code;
  try {
    await groupRef.set({ status: "active", memberCount: 2 });
    await Promise.all([
      groupRef.collection("members").doc(viewer).set({ uid: viewer, role: "owner", status: "active" }),
      groupRef.collection("members").doc(formerMember).set({ uid: formerMember, role: "member", status: "removed" }),
      groupRef.collection("members").doc(badRole).set({ uid: badRole, role: "superadmin", status: "removed" }),
      groupRef.collection("members").doc(badStatus).set({ uid: badStatus, role: "member", status: "banned" })
    ]);
    await Promise.all([
      groupRef.collection("messages").doc("active-message").set({ senderUid: viewer, text: "Current member", createdAt: new Date(1000) }),
      groupRef.collection("messages").doc("former-message").set({ senderUid: formerMember, text: "Message from before removal", createdAt: new Date(2000) }),
      groupRef.collection("messages").doc("bad-role-message").set({ senderUid: badRole, text: "Invalid role", createdAt: new Date(3000) }),
      groupRef.collection("messages").doc("bad-status-message").set({ senderUid: badStatus, text: "Invalid status", createdAt: new Date(4000) }),
      groupRef.collection("messages").doc("unknown-message").set({ senderUid: "no-membership", text: "Unknown sender", createdAt: new Date(5000) })
    ]);
    const result = await listGroupMessages({ db, uid: viewer, data: { groupId }, HttpsError: TestHttpsError });
    assert.deepEqual(result.messages.map(message => message.id), ["active-message", "former-message"]);
    assert.equal(result.messages[1].text, "Message from before removal");
    await groupRef.collection("members").doc(viewer).update({ status: "removed" });
    await assert.rejects(
      listGroupMessages({ db, uid: viewer, data: { groupId }, HttpsError: TestHttpsError }),
      error("permission-denied")
    );
  } finally {
    await Promise.all([
      ...[viewer, formerMember, badRole, badStatus].map(uid => groupRef.collection("members").doc(uid).delete().catch(() => {})),
      ...["active-message", "former-message", "bad-role-message", "bad-status-message", "unknown-message"].map(id => groupRef.collection("messages").doc(id).delete().catch(() => {})),
      groupRef.delete().catch(() => {})
    ]);
    await deleteApp(app);
  }
});
