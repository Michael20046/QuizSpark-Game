"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
const { deleteAccountRecords } = require("./account-deletion");

test("Firebase Emulator: removes caller-owned records and preserves unrelated/shared data", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST, "Auth emulator must be running");

  const projectId = process.env.GCLOUD_PROJECT || "demo-quizspark";
  const app = initializeApp({ projectId }, "account-deletion-emulator-test");
  const auth = getAuth(app);
  const db = getFirestore(app);
  let uid;
  let otherUid;
  const fixturePaths = [];

  async function seed(path, data) {
    fixturePaths.push(path);
    await db.doc(path).set(data);
  }

  try {
    const user = await auth.createUser({
      email: "emulator-account-delete@example.test",
      password: "test-password-123",
    });
    uid = user.uid;

    const otherUser = await auth.createUser({
      email: "emulator-account-keep@example.test",
      password: "test-password-123",
    });
    otherUid = otherUser.uid;

    await seed(`players/${uid}`, { name: "Deleting Account", points: 42 });
    await seed(`reviews/${uid}`, { uid, rating: 5, comment: "Delete this review" });
    await seed(`players/${otherUid}`, { name: "Other Account", points: 99 });
    await seed(`reviews/${otherUid}`, { uid: otherUid, rating: 4, comment: "Keep this review" });

    // Simple account-owned and relationship records must be removed.
    await seed("quizAttempts/delete-attempt", { uid, status: "completed" });
    await seed("quizAttempts/keep-attempt", { uid: otherUid, status: "completed" });
    await seed(`quizRewardLedger/${uid}_delete-attempt`, { uid, points: 8 });
    await seed(`quizRewardLedger/${otherUid}_keep-attempt`, { uid: otherUid, points: 9 });
    await seed(`friendRequests/${uid}_${otherUid}`, { fromUid: uid, toUid: otherUid, status: "pending" });
    await seed(`friendRequests/${otherUid}_${uid}`, { fromUid: otherUid, toUid: uid, status: "pending" });
    await seed(`friendRequests/${otherUid}_someone-else`, { fromUid: otherUid, toUid: "someone-else", status: "pending" });
    await seed(`friendships/${[uid, otherUid].sort().join("_")}`, { memberUids: [uid, otherUid].sort() });
    await seed("friendships/unrelated-pair", { memberUids: ["person-a", "person-b"] });
    await seed(`userBlocks/${uid}_${otherUid}`, { blockerUid: uid, blockedUid: otherUid });
    await seed(`userBlocks/${otherUid}_${uid}`, { blockerUid: otherUid, blockedUid: uid });
    await seed(`userBlocks/${otherUid}_someone-else`, { blockerUid: otherUid, blockedUid: "someone-else" });
    await seed("notifications/delete-recipient", { recipientUid: uid, actorUid: otherUid });
    await seed("notifications/delete-actor", { recipientUid: otherUid, actorUid: uid });
    await seed("notifications/keep-notification", { recipientUid: otherUid, actorUid: "someone-else" });

    // Shared catalogue content and policy-sensitive social data are untouched.
    await seed("quizQuestionBank/shared-question", {
      category: "General Knowledge", difficulty: "Beginner",
      question: "Shared test question", options: ["A", "B", "C", "D"],
      correctIndex: 0, active: true,
    });
    await seed("connectReports/retained-report", {
      reporterUid: uid, targetUid: otherUid, status: "open",
    });
    await seed("directConversations/shared-conversation/messages/retained-message", {
      senderUid: uid, text: "Policy-sensitive message",
    });

    assert.deepEqual(await deleteAccountRecords(uid, { db, auth }), { success: true });

    await assert.rejects(auth.getUser(uid), (error) => error.code === "auth/user-not-found");
    for (const path of [
      `players/${uid}`, `reviews/${uid}`,
      "quizAttempts/delete-attempt", `quizRewardLedger/${uid}_delete-attempt`,
      `friendRequests/${uid}_${otherUid}`, `friendRequests/${otherUid}_${uid}`,
      `friendships/${[uid, otherUid].sort().join("_")}`,
      `userBlocks/${uid}_${otherUid}`, `userBlocks/${otherUid}_${uid}`,
      "notifications/delete-recipient", "notifications/delete-actor",
    ]) {
      assert.equal((await db.doc(path).get()).exists, false, path + " should be deleted");
    }

    for (const path of [
      `players/${otherUid}`, `reviews/${otherUid}`,
      "quizAttempts/keep-attempt", `quizRewardLedger/${otherUid}_keep-attempt`,
      `friendRequests/${otherUid}_someone-else`, "friendships/unrelated-pair",
      `userBlocks/${otherUid}_someone-else`, "notifications/keep-notification",
      "quizQuestionBank/shared-question", "connectReports/retained-report",
      "directConversations/shared-conversation/messages/retained-message",
    ]) {
      assert.equal((await db.doc(path).get()).exists, true, path + " should remain");
    }
    assert.equal((await auth.getUser(otherUid)).uid, otherUid);
  } finally {
    if (uid) await auth.deleteUser(uid).catch(() => {});
    if (otherUid) await auth.deleteUser(otherUid).catch(() => {});
    for (const path of fixturePaths) await db.doc(path).delete().catch(() => {});
    await deleteApp(app);
  }
});
