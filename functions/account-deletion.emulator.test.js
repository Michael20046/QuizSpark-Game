"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
const { deleteAccountRecords } = require("./account-deletion");

test("Firebase Emulator: deletes the caller's Auth user and audited Firestore records", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST, "Auth emulator must be running");

  const projectId = process.env.GCLOUD_PROJECT || "demo-quizspark";
  const app = initializeApp({ projectId }, "account-deletion-emulator-test");
  const auth = getAuth(app);
  const db = getFirestore(app);
  let uid;

  try {
    const user = await auth.createUser({
      email: "emulator-account-delete@example.test",
      password: "test-password-123",
    });
    uid = user.uid;

    await db.collection("players").doc(uid).set({ name: "Emulator Test", points: 42 });
    await db.collection("reviews").doc(uid).set({ uid, rating: 5, comment: "Test" });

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
  } finally {
    if (uid) {
      await auth.deleteUser(uid).catch(() => {});
    }
    await deleteApp(app);
  }
});
