"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { createQuizAttempt, submitQuizAttempt } = require("./quiz-attempts");

class TestHttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

test("Firestore Emulator: protects answers, scores once, and rejects invalid access", async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "Firestore emulator must be running");
  const projectId = process.env.GCLOUD_PROJECT || "demo-quizspark";
  const app = initializeApp({ projectId }, "quiz-attempt-emulator-test");
  const db = getFirestore(app);
  const uid = "quiz-emulator-player";
  const otherUid = "another-emulator-player";
  const fixedNow = Date.now();
  const attemptId = "12345678-1234-4234-8234-123456789abc";
  try {
    await db.collection("quizQuestionBank").doc("q1").set({
      active: true, category: "General Knowledge", difficulty: "Beginner",
      question: "Which planet is known as the Red Planet?",
      options: ["Earth", "Mars", "Venus", "Jupiter"], correctIndex: 1
    });
    await db.collection("players").doc(uid).set({ points: 5, gamesPlayed: 0, correctAnswers: 0 });
    await db.collection("players").doc(otherUid).set({ points: 0, gamesPlayed: 0, correctAnswers: 0 });

    const issued = await createQuizAttempt({
      db, uid, data: { category: "General Knowledge", difficulty: "Beginner", questionCount: 1 },
      now: () => fixedNow, randomUUID: () => attemptId, randomInt: () => 0, HttpsError: TestHttpsError
    });
    assert.equal(issued.questions.length, 1);
    assert.equal(Object.prototype.hasOwnProperty.call(issued.questions[0], "correctIndex"), false);
    const stored = (await db.collection("quizAttempts").doc(attemptId).get()).data();
    assert.deepEqual(stored.answerKey, { q1: 1 });

    await assert.rejects(
      submitQuizAttempt({ db, uid: otherUid, data: { attemptId, answers: { q1: 1 } }, now: () => fixedNow, HttpsError: TestHttpsError }),
      (error) => error.code === "permission-denied"
    );
    await assert.rejects(
      submitQuizAttempt({ db, uid, data: { attemptId, answers: {} }, now: () => fixedNow, HttpsError: TestHttpsError }),
      (error) => error.code === "invalid-argument"
    );

    const [first, concurrent] = await Promise.all([
      submitQuizAttempt({ db, uid, data: { attemptId, answers: { q1: 1 } }, now: () => fixedNow, HttpsError: TestHttpsError }),
      submitQuizAttempt({ db, uid, data: { attemptId, answers: { q1: 1 } }, now: () => fixedNow, HttpsError: TestHttpsError })
    ]);
    assert.deepEqual(first, { points: 10, correct: 1, total: 1, category: "General Knowledge", difficulty: "Beginner" });
    assert.deepEqual(concurrent, first);
    const player = (await db.collection("players").doc(uid).get()).data();
    assert.equal(player.points, 15);
    assert.equal(player.gamesPlayed, 1);
    assert.equal(player.correctAnswers, 1);
    assert.equal((await db.collection("quizRewardLedger").doc(uid + "_" + attemptId).get()).exists, true);

    const replay = await submitQuizAttempt({
      db, uid, data: { attemptId, answers: { q1: 0 } }, now: () => fixedNow, HttpsError: TestHttpsError
    });
    assert.deepEqual(replay, first);
    assert.equal((await db.collection("players").doc(uid).get()).data().points, 15);

    const expiredId = "22345678-1234-4234-8234-123456789abc";
    await db.collection("quizAttempts").doc(expiredId).set({
      uid, status: "open", category: "General Knowledge", difficulty: "Beginner",
      questionIds: ["q1"], answerKey: { q1: 1 }, expiresAt: fixedNow - 1
    });
    await assert.rejects(
      submitQuizAttempt({ db, uid, data: { attemptId: expiredId, answers: { q1: 1 } }, now: () => fixedNow, HttpsError: TestHttpsError }),
      (error) => error.code === "deadline-exceeded"
    );
    assert.equal((await db.collection("players").doc(uid).get()).data().points, 15);
  } finally {
    await Promise.all([
      db.collection("quizQuestionBank").doc("q1").delete(),
      db.collection("players").doc(uid).delete(),
      db.collection("players").doc(otherUid).delete(),
      db.collection("quizAttempts").doc(attemptId).delete(),
      db.collection("quizAttempts").doc("22345678-1234-4234-8234-123456789abc").delete(),
      db.collection("quizRewardLedger").doc(uid + "_" + attemptId).delete()
    ]);
    await deleteApp(app);
  }
});
