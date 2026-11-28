"use strict";

const crypto = require("node:crypto");
const {
  ATTEMPT_TTL_MS,
  validateStartRequest,
  validateAnswers,
  scoreAttempt,
  isAttemptExpired
} = require("./quiz-engine");

function shuffled(items, randomInt = crypto.randomInt) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

async function createQuizAttempt({ db, uid, data, now = Date.now, randomUUID = crypto.randomUUID, randomInt = crypto.randomInt, HttpsError }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  const config = validateStartRequest(data);
  if (!config) throw new HttpsError("invalid-argument", "This pilot supports General Knowledge at Beginner difficulty, with 1–5 questions.");

  const catalogueSnap = await db.collection("quizQuestionBank")
    .where("active", "==", true).limit(100).get();
  const eligible = catalogueSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    .filter((q) => q.category === config.category && q.difficulty === config.difficulty
      && typeof q.question === "string" && Array.isArray(q.options)
      && q.options.length === 4 && q.options.every((option) => typeof option === "string")
      && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3);
  if (eligible.length < config.questionCount) {
    throw new HttpsError("failed-precondition", "The approved quiz catalogue is not ready yet.");
  }

  const selected = shuffled(eligible, randomInt).slice(0, config.questionCount);
  const attemptId = randomUUID();
  const issuedAt = now();
  const expiresAt = issuedAt + ATTEMPT_TTL_MS;
  await db.collection("quizAttempts").doc(attemptId).create({
    uid, status: "open", category: config.category, difficulty: config.difficulty,
    questionIds: selected.map((q) => q.id),
    answerKey: Object.fromEntries(selected.map((q) => [q.id, q.correctIndex])),
    issuedAt, expiresAt
  });
  return {
    attemptId, expiresAt,
    questions: selected.map((q) => ({ id: q.id, question: q.question, options: q.options.slice() }))
  };
}

async function submitQuizAttempt({ db, uid, data, now = Date.now, HttpsError }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  const attemptId = data && data.attemptId;
  const answers = data && data.answers;
  if (typeof attemptId !== "string" || !/^[0-9a-f-]{36}$/i.test(attemptId)) {
    throw new HttpsError("invalid-argument", "A valid quiz attempt ID is required.");
  }

  const attemptRef = db.collection("quizAttempts").doc(attemptId);
  const ledgerRef = db.collection("quizRewardLedger").doc(uid + "_" + attemptId);
  const playerRef = db.collection("players").doc(uid);

  return db.runTransaction(async (tx) => {
    const attemptSnap = await tx.get(attemptRef);
    if (!attemptSnap.exists) throw new HttpsError("not-found", "Quiz attempt not found.");
    const attempt = attemptSnap.data();
    if (attempt.uid !== uid) throw new HttpsError("permission-denied", "This quiz attempt belongs to another account.");
    if (attempt.status === "completed") return attempt.result;
    if (attempt.status !== "open" || isAttemptExpired(attempt.expiresAt, now())) {
      throw new HttpsError("deadline-exceeded", "This quiz attempt has expired. Please start a new quiz.");
    }

    const questionIds = Array.isArray(attempt.questionIds) ? attempt.questionIds : [];
    if (!validateAnswers(answers, questionIds)) {
      throw new HttpsError("invalid-argument", "Submit one valid answer for every question.");
    }
    const answerKey = attempt.answerKey;
    if (!answerKey || questionIds.some((id) =>
      !Number.isInteger(answerKey[id]) || answerKey[id] < 0 || answerKey[id] > 3
    )) {
      throw new HttpsError("failed-precondition", "The approved answer key is unavailable.");
    }
    const score = scoreAttempt(questionIds.map((id) => ({ id, correctIndex: answerKey[id] })), answers);

    const ledgerSnap = await tx.get(ledgerRef);
    const playerSnap = await tx.get(playerRef);
    if (ledgerSnap.exists) {
      const previous = ledgerSnap.data().result;
      tx.update(attemptRef, { status: "completed", result: previous });
      return previous;
    }
    if (!playerSnap.exists) throw new HttpsError("failed-precondition", "Player profile not found.");

    const player = playerSnap.data();
    const stats = player.quizLevelStats && typeof player.quizLevelStats === "object" ? player.quizLevelStats : {};
    const result = { points: score.points, correct: score.correct, total: score.total, category: attempt.category, difficulty: attempt.difficulty };
    tx.create(ledgerRef, { uid, attemptId, points: score.points, correct: score.correct, total: score.total, createdAt: now(), result });
    tx.update(playerRef, {
      points: (Number(player.points) || 0) + score.points,
      gamesPlayed: (Number(player.gamesPlayed) || 0) + 1,
      correctAnswers: (Number(player.correctAnswers) || 0) + score.correct,
      quizLevelStats: { attempts: (Number(stats.attempts) || 0) + 1, correct: (Number(stats.correct) || 0) + score.correct, total: (Number(stats.total) || 0) + score.total },
      updatedAt: now()
    });
    tx.update(attemptRef, { status: "completed", result, completedAt: now() });
    return result;
  });
}

module.exports = { createQuizAttempt, submitQuizAttempt };
