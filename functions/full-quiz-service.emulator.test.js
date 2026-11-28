"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { submitFullQuizAttempt } = require("./full-quiz-service");

class TestHttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const ATTEMPT_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ATTEMPT_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ATTEMPT_C = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

async function seedAttempt(db, id, uid, mode, date = null) {
  await db.collection("quizAttempts").doc(id).set({
    uid, mode, category: mode === "standard" ? "General Knowledge" : null,
    difficulty: mode === "standard" ? "Beginner" : null,
    date, status: "open", questionIds: ["q1"], answerKey: { q1: 2 },
    expiresAt: Date.now() + 60_000
  });
}

test("Firestore Emulator: concurrent daily tournament attempts award only once", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const projectId = process.env.GCLOUD_PROJECT || "demo-quizspark";
  const app = initializeApp({ projectId }, "full-quiz-concurrency-emulator-test");
  const db = getFirestore(app);
  const uid = "full-quiz-tournament-concurrency";
  const date = "2026-11-28";
  try {
    await db.collection("players").doc(uid).set({
      points: 0, gamesPlayed: 0, correctAnswers: 0
    });
    await seedAttempt(db, ATTEMPT_A, uid, "tournament", date);
    await seedAttempt(db, ATTEMPT_B, uid, "tournament", date);

    const submit = (attemptId) => submitFullQuizAttempt({
      db, uid, data: { attemptId, answers: { q1: 2 } },
      now: Date.now, HttpsError: TestHttpsError
    });
    const results = await Promise.all([submit(ATTEMPT_A), submit(ATTEMPT_B)]);
    assert.equal(results.filter((result) => result.points === 10).length, 1);
    assert.equal(results.filter((result) => result.alreadyEntered).length, 1);

    const player = (await db.collection("players").doc(uid).get()).data();
    assert.equal(player.points, 10);
    assert.equal(player.gamesPlayed, 1);
    assert.equal(player.correctAnswers, 1);
    assert.equal(player.dailyTournamentDate, date);

    const ledger = await db.collection("quizRewardLedger").where("uid", "==", uid).get();
    assert.equal(ledger.size, 1);
    const attempts = await Promise.all([ATTEMPT_A, ATTEMPT_B].map((id) => db.collection("quizAttempts").doc(id).get()));
    assert.ok(attempts.every((snap) => snap.data().status === "completed"));
  } finally {
    await Promise.all([
      db.collection("players").doc(uid).delete(),
      ...[ATTEMPT_A, ATTEMPT_B].map((id) => db.collection("quizAttempts").doc(id).delete()),
      ...[ATTEMPT_A, ATTEMPT_B].map((id) => db.collection("quizRewardLedger").doc(uid + "_" + id).delete())
    ]);
    await deleteApp(app);
  }
});

test("Firestore Emulator: simultaneous submissions of one standard attempt award only once", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const projectId = process.env.GCLOUD_PROJECT || "demo-quizspark";
  const app = initializeApp({ projectId }, "full-quiz-same-attempt-emulator-test");
  const db = getFirestore(app);
  const uid = "full-quiz-same-attempt-concurrency";
  try {
    await db.collection("players").doc(uid).set({
      points: 5, gamesPlayed: 0, correctAnswers: 0,
      quizLevelStats: { attempts: 0, correct: 0, total: 0 }
    });
    await seedAttempt(db, ATTEMPT_C, uid, "standard");
    const submit = () => submitFullQuizAttempt({
      db, uid, data: { attemptId: ATTEMPT_C, answers: { q1: 2 } },
      now: Date.now, HttpsError: TestHttpsError
    });
    const [first, second] = await Promise.all([submit(), submit()]);
    assert.deepEqual(first, second);
    assert.equal(first.points, 10);
    const player = (await db.collection("players").doc(uid).get()).data();
    assert.equal(player.points, 15);
    assert.equal(player.gamesPlayed, 1);
    assert.equal(player.correctAnswers, 1);
    assert.equal(player.quizLevelStats.attempts, 1);
    assert.equal((await db.collection("quizRewardLedger").where("uid", "==", uid).get()).size, 1);
  } finally {
    await Promise.all([
      db.collection("players").doc(uid).delete(),
      db.collection("quizAttempts").doc(ATTEMPT_C).delete(),
      db.collection("quizRewardLedger").doc(uid + "_" + ATTEMPT_C).delete()
    ]);
    await deleteApp(app);
  }
});
