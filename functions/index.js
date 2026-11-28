"use strict";

/*
 * QuizSpark backend foundation.
 *
 * IMPORTANT:
 * - This file is a preparation scaffold and is NOT deployed.
 * - The current site does not yet call this function.
 * - Before deployment, audit every Firestore collection, subcollection,
 *   Storage object and external record associated with an account.
 * - This initial deletion routine only knows about players/{uid} and
 *   reviews/{uid}, based on the current client-code audit.
 */

const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { deleteAccountRecords } = require("./account-deletion");
const { hasRecentAuthentication } = require("./account-deletion-policy");

initializeApp();

const db = getFirestore();
const auth = getAuth();

exports.deleteMyAccount = onCall(
  { region: "us-central1" },
  async (request) => {
    const uid = request.auth && request.auth.uid;
    if (!uid) {
      throw new HttpsError("unauthenticated", "Please sign in first.");
    }

    // Require a recent sign-in. The client must reauthenticate immediately
    // before calling this function.
    const authTime = request.auth.token.auth_time;
    if (!hasRecentAuthentication(authTime, Date.now() / 1000, 300)) {
      throw new HttpsError(
        "failed-precondition",
        "Please sign in again before deleting your account."
      );
    }

    // Delete only records confirmed by the current code audit.
    await deleteAccountRecords(uid, { db, auth });

    return { success: true };
  }
);

const crypto = require("node:crypto");
const {
  ATTEMPT_TTL_MS,
  validateStartRequest,
  validateAnswers,
  scoreAttempt,
  isAttemptExpired
} = require("./quiz-engine");

function shuffled(items) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Pilot only: General Knowledge / Beginner. The answer key remains in the
// server-only catalogue and is never returned by startQuizAttempt.
exports.startQuizAttempt = onCall({ region: "us-central1" }, async (request) => {
  const uid = request.auth && request.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");

  const config = validateStartRequest(request.data);
  if (!config) {
    throw new HttpsError("invalid-argument", "This pilot supports General Knowledge at Beginner difficulty, with 1–5 questions.");
  }

  // Correct answers live only in this Admin-SDK-only Firestore collection.
  // Never commit answer keys to this public repository.
  const catalogueSnap = await db.collection("quizQuestionBank")
    .where("category", "==", config.category)
    .where("difficulty", "==", config.difficulty)
    .where("active", "==", true)
    .limit(100)
    .get();
  const eligible = catalogueSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    .filter((q) => typeof q.question === "string"
      && Array.isArray(q.options) && q.options.length === 4
      && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3);
  if (eligible.length < config.questionCount) {
    throw new HttpsError("failed-precondition", "The approved quiz catalogue is not ready yet.");
  }

  const selected = shuffled(eligible).slice(0, config.questionCount);
  const attemptId = crypto.randomUUID();
  const issuedAt = Date.now();
  const expiresAt = issuedAt + ATTEMPT_TTL_MS;

  await db.collection("quizAttempts").doc(attemptId).create({
    uid,
    status: "open",
    category: config.category,
    difficulty: config.difficulty,
    questionIds: selected.map((q) => q.id),
    issuedAt,
    expiresAt
  });

  return {
    attemptId,
    expiresAt,
    questions: selected.map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options.slice()
    }))
  };
});

exports.submitQuizAttempt = onCall({ region: "us-central1" }, async (request) => {
  const uid = request.auth && request.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");

  const attemptId = request.data && request.data.attemptId;
  const answers = request.data && request.data.answers;
  if (typeof attemptId !== "string" || !/^[0-9a-f-]{36}$/i.test(attemptId)) {
    throw new HttpsError("invalid-argument", "A valid quiz attempt ID is required.");
  }

  const attemptRef = db.collection("quizAttempts").doc(attemptId);
  const ledgerRef = db.collection("quizRewardLedger").doc(uid + "_" + attemptId);
  const playerRef = db.collection("players").doc(uid);

  const result = await db.runTransaction(async (tx) => {
    const attemptSnap = await tx.get(attemptRef);
    if (!attemptSnap.exists) throw new HttpsError("not-found", "Quiz attempt not found.");
    const attempt = attemptSnap.data();
    if (attempt.uid !== uid) throw new HttpsError("permission-denied", "This quiz attempt belongs to another account.");

    if (attempt.status === "completed") {
      return attempt.result;
    }
    if (attempt.status !== "open" || isAttemptExpired(attempt.expiresAt)) {
      throw new HttpsError("deadline-exceeded", "This quiz attempt has expired. Please start a new quiz.");
    }

    const questionIds = Array.isArray(attempt.questionIds) ? attempt.questionIds : [];
    if (!validateAnswers(answers, questionIds)) {
      throw new HttpsError("invalid-argument", "Submit one valid answer for every question.");
    }

    const questionRefs = questionIds.map((id) => db.collection("quizQuestionBank").doc(id));
    const questionSnaps = [];
    for (const ref of questionRefs) questionSnaps.push(await tx.get(ref));
    const questions = questionSnaps.map((snap) => snap.exists ? ({
      id: snap.id,
      correctIndex: snap.data().correctIndex
    }) : null);
    if (questions.some((q) => !q || !Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3)) {
      throw new HttpsError("failed-precondition", "The approved question set is unavailable.");
    }
    const score = scoreAttempt(questions, answers);

    // All reads precede writes. The transaction makes the reward one-time.
    const ledgerSnap = await tx.get(ledgerRef);
    const playerSnap = await tx.get(playerRef);
    if (ledgerSnap.exists) {
      const previous = ledgerSnap.data().result;
      tx.update(attemptRef, { status: "completed", result: previous });
      return previous;
    }
    if (!playerSnap.exists) throw new HttpsError("failed-precondition", "Player profile not found.");

    const player = playerSnap.data();
    const stats = player.quizLevelStats && typeof player.quizLevelStats === "object"
      ? player.quizLevelStats : {};
    const resultData = {
      points: score.points,
      correct: score.correct,
      total: score.total,
      category: attempt.category,
      difficulty: attempt.difficulty
    };

    tx.create(ledgerRef, {
      uid,
      attemptId,
      points: score.points,
      correct: score.correct,
      total: score.total,
      createdAt: Date.now(),
      result: resultData
    });
    tx.update(playerRef, {
      points: (Number(player.points) || 0) + score.points,
      gamesPlayed: (Number(player.gamesPlayed) || 0) + 1,
      correctAnswers: (Number(player.correctAnswers) || 0) + score.correct,
      quizLevelStats: {
        attempts: (Number(stats.attempts) || 0) + 1,
        correct: (Number(stats.correct) || 0) + score.correct,
        total: (Number(stats.total) || 0) + score.total
      },
      updatedAt: Date.now()
    });
    tx.update(attemptRef, { status: "completed", result: resultData, completedAt: Date.now() });
    return resultData;
  });

  return { success: true, ...result };
});
