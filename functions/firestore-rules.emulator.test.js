"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} = require("@firebase/rules-unit-testing");
const {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  getDocs,
  collection
} = require("firebase/firestore");

test("Firestore client rules protect private player records and deny Connect data", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const testEnv = await initializeTestEnvironment({
    projectId: process.env.GCLOUD_PROJECT || "demo-quizspark",
    firestore: {
      rules: fs.readFileSync(path.join(__dirname, "../firestore.rules"), "utf8")
    }
  });

  try {
    const alice = testEnv.authenticatedContext("rules-alice").firestore();
    const bob = testEnv.authenticatedContext("rules-bob").firestore();
    const anonymous = testEnv.unauthenticatedContext().firestore();

    // Existing signed-in player profile behavior remains available.
    await assertSucceeds(setDoc(doc(alice, "players/rules-alice"), {
      uid: "rules-alice",
      points: 10,
      displayName: "Alice"
    }));
    await assertSucceeds(updateDoc(doc(alice, "players/rules-alice"), { points: 15 }));
    await assertFails(getDoc(doc(bob, "players/rules-alice")));
    await assertFails(getDocs(collection(bob, "players")));
    await assertFails(getDoc(doc(anonymous, "players/rules-alice")));
    await assertFails(setDoc(doc(bob, "players/rules-alice"), { points: 999 }));

    // Reviews are limited to the owner's UID and valid bounded fields.
    await assertSucceeds(setDoc(doc(alice, "reviews/rules-alice"), {
      uid: "rules-alice",
      rating: 5,
      comment: "Helpful learning experience"
    }));
    await assertFails(setDoc(doc(bob, "reviews/rules-bob"), {
      uid: "rules-alice",
      rating: 5,
      comment: "Impersonated review"
    }));
    await assertFails(setDoc(doc(alice, "reviews/rules-alice"), {
      uid: "rules-alice",
      rating: 6,
      comment: "Invalid rating"
    }));

    // Connect collections and nested messages are callable-backend only.
    const deniedPaths = [
      "friendRequests/request-1",
      "friendships/alice_bob",
      "userBlocks/alice_bob",
      "connectReports/report-1",
      "directConversations/alice_bob",
      "directConversations/alice_bob/messages/message-1",
      "connectGroups/group-1",
      "connectGroups/group-1/members/rules-alice",
      "connectGroups/group-1/messages/message-1"
    ];
    for (const documentPath of deniedPaths) {
      const reference = doc(alice, documentPath);
      await assertFails(getDoc(reference));
      await assertFails(setDoc(reference, { probe: true }));
    }
  } finally {
    await testEnv.cleanup();
  }
});
