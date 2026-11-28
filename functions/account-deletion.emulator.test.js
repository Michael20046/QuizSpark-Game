"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
const { deleteAccountRecords } = require("./account-deletion");

test("Firebase Emulator: deletes only the caller's audited records and Auth user", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST, "Auth emulator must be running");

  const projectId = process.env.GCLOUD_PROJECT || "demo-quizspark";
  const app = initializeApp({ projectId }, "account-deletion-emulator-test");
  const auth = getAuth(app);
  const db = getFirestore(app);
  let uid;
  let otherUid;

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

    await db.collection("players").doc(uid).set({ name: "Deleting Account", points: 42 });
    await db.collection("reviews").doc(uid).set({ uid, rating: 5, comment: "Delete this review" });
    await db.collection("players").doc(otherUid).set({ name: "Other Account", points: 99 });
    await db.collection("reviews").doc(otherUid).set({ uid: otherUid, rating: 4, comment: "Keep this review" });

    // Shared catalogue content is not owned by an individual account.
    await db.collection("quizQuestionBank").doc("shared-question").set({
      category: "General Knowledge",
      difficulty: "Beginner",
      question: "Shared test question",
      options: ["A", "B", "C", "D"],
      correctIndex: 0,
      active: true,
    });

    assert.deepEqual(
      await deleteAccountRecords(uid, { db, auth }),
      { success: true }
    );

    await assert.rejects(
      auth.getUser(uid),
      (error) => error.code === "auth/user-not-found"
    );
    assert.equal((await db.collection("players").doc(uid).get()).exists, false);
    assert.equal((await db.collection("reviews").doc(uid).get()).exists, false);

    // A deletion request must never erase another member's profile or review.
    assert.equal((await db.collection("players").doc(otherUid).get()).exists, true);
    assert.equal((await db.collection("reviews").doc(otherUid).get()).exists, true);
    assert.equal((await auth.getUser(otherUid)).uid, otherUid);

    // Shared quiz content remains available after an individual account deletion.
    const sharedQuestion = await db.collection("quizQuestionBank").doc("shared-question").get();
    assert.equal(sharedQuestion.exists, true);
    assert.equal(sharedQuestion.get("question"), "Shared test question");
  } finally {
    if (uid) {
      await auth.deleteUser(uid).catch(() => {});
      await db.collection("players").doc(uid).delete().catch(() => {});
      await db.collection("reviews").doc(uid).delete().catch(() => {});
    }
    if (otherUid) {
      await auth.deleteUser(otherUid).catch(() => {});
      await db.collection("players").doc(otherUid).delete().catch(() => {});
      await db.collection("reviews").doc(otherUid).delete().catch(() => {});
    }
    await db.collection("quizQuestionBank").doc("shared-question").delete().catch(() => {});
    await deleteApp(app);
  }
});
