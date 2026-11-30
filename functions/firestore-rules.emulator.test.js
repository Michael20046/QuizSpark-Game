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
    const admin = testEnv.authenticatedContext("NtzGfpCFHFODJuZ5sl8GeyxK4Br2").firestore();

    // New profiles may be created only with zero rewards and an exact safe schema.
    const initialProfile = {
      name: "Alice",
      country: "Canada",
      points: 0,
      gamesPlayed: 0,
      correctAnswers: 0,
      lessonsCompleted: [],
      lessonQuizzesCompleted: [],
      createdAt: new Date()
    };
    await assertSucceeds(setDoc(doc(alice, "players/rules-alice"), initialProfile));
    await assertFails(updateDoc(doc(alice, "players/rules-alice"), { points: 1500 }));
    await assertFails(updateDoc(doc(alice, "players/rules-alice"), { name: "Changed Name" }));
    await assertFails(setDoc(doc(bob, "players/rules-bob"), {
      ...initialProfile, points: 999
    }));
    await assertFails(setDoc(doc(bob, "players/rules-bob"), {
      ...initialProfile, isAdmin: true
    }));
    await assertFails(getDoc(doc(bob, "players/rules-alice")));
    await assertFails(getDocs(collection(bob, "players")));
    // The administrator can read the dashboard dataset; ordinary users cannot.
    await assertSucceeds(getDoc(doc(admin, "players/rules-alice")));
    await assertSucceeds(getDocs(collection(admin, "players")));
    await assertFails(getDoc(doc(anonymous, "players/rules-alice")));
    await assertFails(setDoc(doc(bob, "players/rules-alice"), initialProfile));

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
