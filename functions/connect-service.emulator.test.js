"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { sendFriendRequest, respondToFriendRequest, createConnectGroup, joinConnectGroup, blockConnectMember, unblockConnectMember, reportConnectMember, removeConnectGroupMember, listPublicConnectGroups, listConnectFriends, listConnectFriendRequests, listConnectNotifications, markConnectNotificationRead } = require("./connect-service");
class TestHttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }

test("Connect friend requests and group membership use authenticated, idempotent flows", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "connect-emulator-test");
  const db = getFirestore(app);
  const alice = "connect-alice", bob = "connect-bob", stranger = "connect-stranger";
  const groupId = "32345678-1234-4234-8234-123456789abc";
  const now = Date.now();
  const error = code => e => e.code === code;
  try {
    await Promise.all([alice, bob, stranger].map(uid => db.collection("players").doc(uid).set({ displayName: uid })));
    await assert.rejects(sendFriendRequest({ db, uid: null, data: { toUid: bob }, HttpsError: TestHttpsError }), error("unauthenticated"));
    await assert.rejects(sendFriendRequest({ db, uid: alice, data: { toUid: alice }, HttpsError: TestHttpsError }), error("invalid-argument"));
    await assert.rejects(sendFriendRequest({ db, uid: alice, data: { toUid: "missing-user" }, HttpsError: TestHttpsError }), error("not-found"));
    await sendFriendRequest({ db, uid: alice, data: { toUid: bob }, now: () => now, HttpsError: TestHttpsError });
    await assert.rejects(sendFriendRequest({ db, uid: alice, data: { toUid: bob }, now: () => now, HttpsError: TestHttpsError }), error("already-exists"));
    await assert.rejects(respondToFriendRequest({ db, uid: stranger, data: { fromUid: alice, decision: "accept" }, HttpsError: TestHttpsError }), error("not-found"));
    assert.deepEqual(await respondToFriendRequest({ db, uid: bob, data: { fromUid: alice, decision: "accept" }, now: () => now, HttpsError: TestHttpsError }), { success: true, status: "accepted" });
    assert.equal((await db.collection("friendships").doc("connect-alice_connect-bob").get()).exists, true);
    await assert.rejects(sendFriendRequest({ db, uid: bob, data: { toUid: alice }, HttpsError: TestHttpsError }), error("already-exists"));
    assert.deepEqual(await createConnectGroup({ db, uid: alice, data: { name: "Biology Study Circle", description: "Revision notes" }, now: () => now, randomUUID: () => groupId, HttpsError: TestHttpsError }), { success: true, groupId });
    const group = db.collection("connectGroups").doc(groupId);
    assert.equal((await group.collection("members").doc(alice).get()).data().role, "owner");
    assert.deepEqual(await joinConnectGroup({ db, uid: bob, data: { groupId }, now: () => now, HttpsError: TestHttpsError }), { success: true, status: "joined" });
    assert.deepEqual(await joinConnectGroup({ db, uid: bob, data: { groupId }, now: () => now, HttpsError: TestHttpsError }), { success: true, status: "already-member" });
    await group.collection("members").doc(bob).update({ uid: "forged-member" });
    await assert.rejects(
      joinConnectGroup({ db, uid: bob, data: { groupId }, now: () => now, HttpsError: TestHttpsError }),
      error("failed-precondition")
    );
    await group.collection("members").doc(bob).update({ uid: bob });
    assert.equal((await group.get()).data().memberCount, 2);
    assert.equal((await group.collection("members").doc(bob).get()).exists, true);
    await group.collection("members").doc(stranger).set({ uid: stranger, role: "moderator", joinedAt: now, status: "active" });
    await group.collection("members").doc(bob).update({ role: "moderator" });
    await group.update({ memberCount: 3 });
    await group.collection("members").doc(stranger).update({ uid: "forged-actor" });
    await assert.rejects(
      removeConnectGroupMember({ db, uid: stranger, data: { groupId, targetUid: bob }, HttpsError: TestHttpsError }),
      error("permission-denied")
    );
    await group.collection("members").doc(stranger).update({ uid: stranger });
    await group.collection("members").doc(bob).update({ uid: "forged-target" });
    await assert.rejects(
      removeConnectGroupMember({ db, uid: alice, data: { groupId, targetUid: bob }, HttpsError: TestHttpsError }),
      error("failed-precondition")
    );
    await group.collection("members").doc(bob).update({ uid: bob });
    await assert.rejects(
      removeConnectGroupMember({ db, uid: stranger, data: { groupId, targetUid: bob }, HttpsError: TestHttpsError }),
      error("permission-denied")
    );
    await assert.rejects(
      removeConnectGroupMember({ db, uid: stranger, data: { groupId, targetUid: alice }, HttpsError: TestHttpsError }),
      error("failed-precondition")
    );
    await assert.rejects(joinConnectGroup({ db, uid: stranger, data: { groupId: "bad-id" }, HttpsError: TestHttpsError }), error("invalid-argument"));
    await assert.deepEqual(await blockConnectMember({ db, uid: alice, data: { targetUid: bob }, now: () => now, HttpsError: TestHttpsError }), { success: true, status: "blocked" });
    await assert.rejects(sendFriendRequest({ db, uid: bob, data: { toUid: alice }, HttpsError: TestHttpsError }), error("permission-denied"));
    await assert.deepEqual(await unblockConnectMember({ db, uid: alice, data: { targetUid: bob }, HttpsError: TestHttpsError }), { success: true, status: "unblocked" });
    const report = await reportConnectMember({ db, uid: alice, data: { targetUid: bob, category: "spam", details: "Repeated unwanted links" }, now: () => now, randomUUID: () => "report-emulator-001", HttpsError: TestHttpsError });
    assert.equal(report.status, "open");
    assert.equal((await db.collection("connectReports").doc("report-emulator-001").get()).data().targetUid, bob);
    await assert.rejects(
      reportConnectMember({ db, uid: alice, data: { targetUid: alice, category: "spam" }, HttpsError: TestHttpsError }),
      error("invalid-argument")
    );
    await assert.rejects(
      reportConnectMember({ db, uid: alice, data: { targetUid: bob, category: "spam", details: 42 }, HttpsError: TestHttpsError }),
      error("invalid-argument")
    );
    await assert.rejects(
      reportConnectMember({ db, uid: alice, data: { targetUid: bob, category: "spam", details: "x".repeat(501) }, HttpsError: TestHttpsError }),
      error("invalid-argument")
    );
    await assert.rejects(
      reportConnectMember({ db, uid: alice, data: { targetUid: "missing-report-target", category: "spam" }, HttpsError: TestHttpsError }),
      error("not-found")
    );
    await assert.deepEqual(await removeConnectGroupMember({ db, uid: alice, data: { groupId, targetUid: bob }, now: () => now, HttpsError: TestHttpsError }), { success: true, status: "removed" });
    assert.equal((await group.collection("members").doc(bob).get()).data().status, "removed");
    assert.equal((await group.get()).data().memberCount, 2);
  } finally {
    const group = db.collection("connectGroups").doc(groupId);
    await Promise.all([
      group.collection("members").doc(alice).delete().catch(() => {}),
      group.collection("members").doc(bob).delete().catch(() => {}),
      group.collection("members").doc(stranger).delete().catch(() => {}),
      group.delete().catch(() => {}),
      db.collection("friendRequests").doc("connect-alice_connect-bob").delete().catch(() => {}),
      db.collection("friendships").doc("connect-alice_connect-bob").delete().catch(() => {}),
      db.collection("userBlocks").doc("connect-alice_connect-bob").delete().catch(() => {}),
      db.collection("connectReports").doc("report-emulator-001").delete().catch(() => {}),
      ...[alice, bob, stranger].map(uid => db.collection("players").doc(uid).delete())
    ]);
    await deleteApp(app);
  }
});


test("Connect listing callables return only relevant public groups, friends, and pending requests", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "connect-list-emulator-test");
  const db = getFirestore(app);
  const alice = "list-alice", bob = "list-bob", carol = "list-carol";
  const groupId = "52345678-1234-4234-8234-123456789abc";
  const HttpsError = TestHttpsError;
  try {
    await Promise.all([
      db.collection("players").doc(alice).set({ displayName: "Alice" }),
      db.collection("players").doc(bob).set({ displayName: "Bob" }),
      db.collection("players").doc(carol).set({ displayName: "Carol" }),
      db.collection("friendships").doc("list-alice_list-bob").set({ memberUids: [alice, bob] }),
      db.collection("friendships").doc("malformed-friendship").set({ memberUids: [alice, bob, carol] }),
      db.collection("friendRequests").doc("list-carol_list-alice").set({ fromUid: carol, toUid: alice, status: "pending", createdAt: 100, expiresAt: Date.now() + 24 * 60 * 60 * 1000 }),
      db.collection("friendRequests").doc("list-alice_list-carol").set({ fromUid: alice, toUid: carol, status: "pending", createdAt: 101, expiresAt: Date.now() + 24 * 60 * 60 * 1000 }),
      db.collection("connectGroups").doc(groupId).set({ name: "Study Circle", description: "Biology", ownerUid: bob, visibility: "public", status: "active", memberCount: 2, createdAt: 200 })
    ]);
    const groups = await listPublicConnectGroups({ db, uid: alice, data: { limit: 10 }, HttpsError });
    assert.equal(groups.groups.length, 1);
    assert.equal(groups.groups[0].name, "Study Circle");
    assert.equal(groups.groups[0].isMember, false);
    await db.collection("connectGroups").doc(groupId).collection("members").doc(alice).set({
      uid: "forged-alice", role: "member", status: "active"
    });
    const malformedMembershipListing = await listPublicConnectGroups({ db, uid: alice, data: { limit: 10 }, HttpsError });
    assert.equal(malformedMembershipListing.groups[0].isMember, false);
    await db.collection("connectGroups").doc(groupId).collection("members").doc(alice).delete();

    const friends = await listConnectFriends({ db, uid: alice, HttpsError });
    assert.deepEqual(friends.friends.map(friend => friend.uid), [bob]);

    const requests = await listConnectFriendRequests({ db, uid: alice, HttpsError });
    assert.deepEqual(requests.incoming.map(request => request.uid), [carol]);
    assert.deepEqual(requests.outgoing.map(request => request.uid), [carol]);

    await db.collection("userBlocks").doc(alice + "_" + bob).set({ blockerUid: alice, blockedUid: bob });
    const filteredFriends = await listConnectFriends({ db, uid: alice, HttpsError });
    assert.equal(filteredFriends.friends.length, 0);
    await assert.rejects(listConnectFriends({ db, uid: null, HttpsError }), e => e.code === "unauthenticated");
  } finally {
    await Promise.all([
      db.collection("connectGroups").doc(groupId).delete().catch(() => {}),
      db.collection("friendships").doc("list-alice_list-bob").delete().catch(() => {}),
      db.collection("friendships").doc("malformed-friendship").delete().catch(() => {}),
      db.collection("friendRequests").doc("list-carol_list-alice").delete().catch(() => {}),
      db.collection("friendRequests").doc("list-alice_list-carol").delete().catch(() => {}),
      db.collection("userBlocks").doc("list-alice_list-bob").delete().catch(() => {}),
      ...[alice, bob, carol].map(uid => db.collection("players").doc(uid).delete().catch(() => {}))
    ]);
    await deleteApp(app);
  }
});


test("Connect notifications are private to recipients and can be marked read", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "connect-notification-emulator-test");
  const db = getFirestore(app);
  const alice = "notify-alice", bob = "notify-bob";
  try {
    await Promise.all([
      db.collection("players").doc(alice).set({ displayName: "Alice" }),
      db.collection("players").doc(bob).set({ displayName: "Bob" })
    ]);
    await sendFriendRequest({ db, uid: alice, data: { toUid: bob }, HttpsError: TestHttpsError });
    const inbox = await listConnectNotifications({ db, uid: bob, data: {}, HttpsError: TestHttpsError });
    assert.equal(inbox.notifications.length, 1);
    assert.equal(inbox.notifications[0].type, "friend_request");
    assert.equal(inbox.notifications[0].read, false);
    assert.equal("recipientUid" in inbox.notifications[0], false);
    assert.equal("actorUid" in inbox.notifications[0], false);
    const notificationId = inbox.notifications[0].id;
    await assert.rejects(markConnectNotificationRead({ db, uid: alice, data: { notificationId }, HttpsError: TestHttpsError }), e => e.code === "not-found");
    assert.deepEqual(await markConnectNotificationRead({ db, uid: bob, data: { notificationId }, HttpsError: TestHttpsError }), { success: true, status: "read" });
    const refreshed = await listConnectNotifications({ db, uid: bob, data: {}, HttpsError: TestHttpsError });
    assert.equal(refreshed.notifications[0].read, true);
    assert.equal((await listConnectNotifications({ db, uid: alice, data: {}, HttpsError: TestHttpsError })).notifications.length, 0);
  } finally {
    const requests = await db.collection("friendRequests").where("fromUid", "==", alice).get();
    const notifications = await db.collection("notifications").where("recipientUid", "in", [alice, bob]).get();
    await Promise.all([
      ...requests.docs.map(doc => doc.ref.delete()),
      ...notifications.docs.map(doc => doc.ref.delete()),
      db.collection("players").doc(alice).delete().catch(() => {}),
      db.collection("players").doc(bob).delete().catch(() => {})
    ]);
    await deleteApp(app);
  }
});


test("Connect block and unblock reject colliding composite IDs", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "connect-block-collision-test");
  const db = getFirestore(app);
  const collisionRef = db.collection("userBlocks").doc("a_b_c");
  const error = code => e => e.code === code;
  try {
    await db.collection("players").doc("c").set({ displayName: "C" });
    await collisionRef.set({ blockerUid: "a", blockedUid: "b_c", createdAt: Date.now() });
    await assert.rejects(
      blockConnectMember({ db, uid: "a_b", data: { targetUid: "c" }, HttpsError: TestHttpsError }),
      error("already-exists")
    );
    await assert.rejects(
      unblockConnectMember({ db, uid: "a_b", data: { targetUid: "c" }, HttpsError: TestHttpsError }),
      error("permission-denied")
    );
    assert.deepEqual((await collisionRef.get()).data(), { blockerUid: "a", blockedUid: "b_c", createdAt: (await collisionRef.get()).data().createdAt });
  } finally {
    await Promise.all([
      collisionRef.delete().catch(() => {}),
      db.collection("players").doc("c").delete().catch(() => {})
    ]);
    await deleteApp(app);
  }
});




test("Connect rejects friend requests with missing or malformed expiry data", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "connect-request-expiry-test");
  const db = getFirestore(app);
  const fromUid = "expiry-sender", toUid = "expiry-recipient";
  const requestRef = db.collection("friendRequests").doc(fromUid + "_" + toUid);
  try {
    await requestRef.set({ fromUid, toUid, status: "pending" });
    await assert.rejects(
      respondToFriendRequest({ db, uid: toUid, data: { fromUid, decision: "accept" }, HttpsError: TestHttpsError }),
      e => e.code === "failed-precondition"
    );
    assert.equal((await requestRef.get()).data().status, "pending");
    const listed = await listConnectFriendRequests({ db, uid: toUid, HttpsError: TestHttpsError });
    assert.equal(listed.incoming.length, 0);
  } finally {
    await requestRef.delete().catch(() => {});
    await deleteApp(app);
  }
});


test("Connect friend-request and friendship composite IDs reject collisions", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "connect-friend-collision-test");
  const db = getFirestore(app);
  const requestRef = db.collection("friendRequests").doc("a_b_c");
  const friendshipRef = db.collection("friendships").doc("a_b_c");
  const error = code => e => e.code === code;
  try {
    await db.collection("players").doc("c").set({ displayName: "C" });
    await requestRef.set({ fromUid: "a", toUid: "b_c", status: "pending" });
    await assert.rejects(
      sendFriendRequest({ db, uid: "a_b", data: { toUid: "c" }, HttpsError: TestHttpsError }),
      error("already-exists")
    );
    assert.deepEqual((await requestRef.get()).data(), { fromUid: "a", toUid: "b_c", status: "pending" });

    await requestRef.set({ fromUid: "a_b", toUid: "c", status: "pending", expiresAt: Date.now() + 60000 });
    await friendshipRef.set({ memberUids: ["a", "b_c"] });
    await assert.rejects(
      respondToFriendRequest({ db, uid: "c", data: { fromUid: "a_b", decision: "accept" }, HttpsError: TestHttpsError }),
      error("already-exists")
    );
    assert.deepEqual((await friendshipRef.get()).data(), { memberUids: ["a", "b_c"] });
    assert.equal((await requestRef.get()).data().status, "pending");
  } finally {
    await Promise.all([
      requestRef.delete().catch(() => {}),
      friendshipRef.delete().catch(() => {}),
      db.collection("friendRequests").doc("c_a_b").delete().catch(() => {}),
      db.collection("userBlocks").doc("c_a_b").delete().catch(() => {}),
      db.collection("userBlocks").doc("a_b_c").delete().catch(() => {}),
      db.collection("players").doc("c").delete().catch(() => {})
    ]);
    await deleteApp(app);
  }
});


test("Recorded Connect group owner regains owner role if membership is restored", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || "demo-quizspark" }, "connect-owner-restore-test");
  const db = getFirestore(app);
  const ownerUid = "restore-owner";
  const groupId = "62345678-1234-4234-8234-123456789abc";
  const groupRef = db.collection("connectGroups").doc(groupId);
  try {
    await createConnectGroup({
      db, uid: ownerUid, data: { name: "Owner Restore", description: "" },
      randomUUID: () => groupId, HttpsError: TestHttpsError
    });
    await groupRef.collection("members").doc(ownerUid).delete();
    const result = await joinConnectGroup({
      db, uid: ownerUid, data: { groupId }, HttpsError: TestHttpsError
    });
    assert.deepEqual(result, { success: true, status: "owner-restored" });
    assert.equal((await groupRef.collection("members").doc(ownerUid).get()).data().role, "owner");
  } finally {
    await Promise.all([
      groupRef.collection("members").doc(ownerUid).delete().catch(() => {}),
      groupRef.delete().catch(() => {})
    ]);
    await deleteApp(app);
  }
});
