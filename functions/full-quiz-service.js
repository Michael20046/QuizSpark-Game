"use strict";

const crypto = require("node:crypto");
const { BANK, buildQuestionPool, buildTournamentQuestions } = require("./quiz-catalogue");
const { ATTEMPT_TTL_MS, POINTS_PER_CORRECT, validateAnswers, isAttemptExpired } = require("./quiz-engine");

const LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"];
const COUNTS = [5, 10];

function levelUnlocks(stats = {}) {
  const attempts = Number(stats.attempts) || 0;
  const correct = Number(stats.correct) || 0;
  const total = Number(stats.total) || 0;
  const average = total > 0 ? correct / total : 0;
  return {
    Beginner: true,
    Intermediate: attempts >= 1 && average >= 0.60,
    Advanced: attempts >= 3 && average >= 0.70,
    Expert: attempts >= 5 && average >= 0.80
  };
}

function shuffle(items, randomInt = crypto.randomInt) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function publicQuestion(question) {
  return { id: question.id, question: question.question, options: question.options.slice() };
}

function prepareQuestions(items, randomInt) {
  return items.map((item) => {
    const options = shuffle([item.correct, ...item.wrong], randomInt);
    return {
      id: item.id,
      question: item.question,
      options,
      correctIndex: options.indexOf(item.correct)
    };
  });
}

function todayUtc(now) {
  return new Date(now).toISOString().slice(0, 10);
}

async function startFullQuizAttempt({
  db, uid, data, now = Date.now, randomUUID = crypto.randomUUID,
  randomInt = crypto.randomInt, HttpsError
}) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new HttpsError("invalid-argument", "Choose a quiz mode and settings.");
  }

  const mode = data.mode || "standard";
  if (mode !== "standard" && mode !== "tournament") {
    throw new HttpsError("invalid-argument", "Unsupported quiz mode.");
  }

  const issuedAt = now();
  const date = mode === "tournament" ? todayUtc(issuedAt) : null;
  let category, difficulty, questions;

  if (mode === "standard") {
    category = data.category;
    difficulty = data.difficulty;
    const questionCount = data.questionCount === undefined ? 10 : data.questionCount;
    if (!Object.prototype.hasOwnProperty.call(BANK, category) ||
        !LEVELS.includes(difficulty) || !COUNTS.includes(questionCount)) {
      throw new HttpsError("invalid-argument", "Choose a valid category, difficulty and question count.");
    }
    const playerSnap = await db.collection("players").doc(uid).get();
    if (!playerSnap.exists) throw new HttpsError("failed-precondition", "Player profile not found.");
    const stats = playerSnap.data().quizLevelStats || {};
    if (!levelUnlocks(stats)[difficulty]) {
      throw new HttpsError("failed-precondition", "Complete more standard quizzes with the required accuracy to unlock this level.");
    }
    const pool = buildQuestionPool(category, difficulty);
    if (pool.length < questionCount) throw new HttpsError("failed-precondition", "There are not enough approved questions for this quiz.");
    const selected = shuffle(pool, randomInt).slice(0, questionCount);
    questions = prepareQuestions(selected, randomInt);
  } else {
    const playerSnap = await db.collection("players").doc(uid).get();
    if (!playerSnap.exists) throw new HttpsError("failed-precondition", "Player profile not found.");
    if (playerSnap.data().dailyTournamentDate === date) {
      throw new HttpsError("already-exists", "You have already completed today's tournament.");
    }
    questions = buildTournamentQuestions(date).map((q) => ({
      id: q.id, question: q.question, options: q.options.slice(), correctIndex: q.correctIndex
    }));
    if (questions.length !== 5 || questions.some((q) => q.options.length !== 4 || q.correctIndex < 0)) {
      throw new HttpsError("failed-precondition", "Today's tournament questions are not ready.");
    }
  }

  const attemptId = randomUUID();
  const expiresAt = issuedAt + ATTEMPT_TTL_MS;
  await db.collection("quizAttempts").doc(attemptId).create({
    uid, mode, category: category || null, difficulty: difficulty || null, date,
    status: "open", questionIds: questions.map((q) => q.id),
    answerKey: Object.fromEntries(questions.map((q) => [q.id, q.correctIndex])),
    questions: questions.map(publicQuestion), issuedAt, expiresAt
  });
  return { attemptId, mode, date, expiresAt, questions: questions.map(publicQuestion) };
}


async function getFullQuizAttempt({ db, uid, data, now = Date.now, HttpsError }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  const attemptId = data && data.attemptId;
  if (typeof attemptId !== "string" || !/^[0-9a-f-]{36}$/i.test(attemptId)) {
    throw new HttpsError("invalid-argument", "A valid quiz attempt ID is required.");
  }
  const snap = await db.collection("quizAttempts").doc(attemptId).get();
  if (!snap.exists) throw new HttpsError("not-found", "Quiz attempt not found.");
  const attempt = snap.data();
  if (attempt.uid !== uid) throw new HttpsError("permission-denied", "This quiz attempt belongs to another account.");
  if (attempt.status !== "open" || isAttemptExpired(attempt.expiresAt, now())) {
    throw new HttpsError("deadline-exceeded", "This quiz attempt has expired. Please start a new quiz.");
  }
  if (!Array.isArray(attempt.questions) || !Array.isArray(attempt.questionIds) ||
      attempt.questions.length !== attempt.questionIds.length) {
    throw new HttpsError("failed-precondition", "Saved quiz questions are unavailable.");
  }
  return {
    attemptId, mode: attempt.mode, date: attempt.date || null,
    category: attempt.category || null, difficulty: attempt.difficulty || null,
    expiresAt: attempt.expiresAt,
    questions: attempt.questions.map(publicQuestion),
    correctQuestionIds: Object.keys(attempt.correctAnswers || {}).filter((id) => attempt.correctAnswers[id] === true),
    triedGuesses: attempt.guesses || {}
  };
}

async function recordFullQuizAnswer({ db, uid, data, now = Date.now, HttpsError }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  const attemptId = data && data.attemptId;
  const questionId = data && data.questionId;
  const selectedIndex = data && data.selectedIndex;
  if (typeof attemptId !== "string" || !/^[0-9a-f-]{36}$/i.test(attemptId) ||
      typeof questionId !== "string" || !Number.isInteger(selectedIndex) ||
      selectedIndex < 0 || selectedIndex > 3) {
    throw new HttpsError("invalid-argument", "A valid attempt, question and answer choice are required.");
  }
  const attemptRef = db.collection("quizAttempts").doc(attemptId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(attemptRef);
    if (!snap.exists) throw new HttpsError("not-found", "Quiz attempt not found.");
    const attempt = snap.data();
    if (attempt.uid !== uid) throw new HttpsError("permission-denied", "This quiz attempt belongs to another account.");
    if (attempt.status !== "open" || isAttemptExpired(attempt.expiresAt, now())) {
      throw new HttpsError("deadline-exceeded", "This quiz attempt has expired. Please start a new quiz.");
    }
    if (!Array.isArray(attempt.questionIds) || !attempt.questionIds.includes(questionId)) {
      throw new HttpsError("invalid-argument", "That question is not part of this quiz.");
    }
    const answerKey = attempt.answerKey || {};
    if (!Number.isInteger(answerKey[questionId]) || answerKey[questionId] < 0 || answerKey[questionId] > 3) {
      throw new HttpsError("failed-precondition", "The server answer key is unavailable.");
    }
    const correctAnswers = attempt.correctAnswers || {};
    if (Object.prototype.hasOwnProperty.call(correctAnswers, questionId)) {
      return { isCorrect: true, completed: true };
    }
    const guesses = attempt.guesses || {};
    const tried = Array.isArray(guesses[questionId]) ? guesses[questionId] : [];
    if (tried.includes(selectedIndex)) {
      throw new HttpsError("already-exists", "That answer choice has already been tried.");
    }
    if (selectedIndex === answerKey[questionId]) {
      correctAnswers[questionId] = true;
      tx.update(attemptRef, { correctAnswers, guesses });
      return { isCorrect: true, completed: true };
    }
    guesses[questionId] = [...tried, selectedIndex];
    tx.update(attemptRef, { guesses });
    return { isCorrect: false, completed: false, tried: guesses[questionId] };
  });
}

async function submitFullQuizAttempt({ db, uid, data, now = Date.now, HttpsError }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  const attemptId = data && data.attemptId;
  if (typeof attemptId !== "string" || !/^[0-9a-f-]{36}$/i.test(attemptId)) {
    throw new HttpsError("invalid-argument", "A valid quiz attempt ID is required.");
  }

  const attemptRef = db.collection("quizAttempts").doc(attemptId);
  const playerRef = db.collection("players").doc(uid);
  const ledgerRef = db.collection("quizRewardLedger").doc(uid + "_" + attemptId);

  return db.runTransaction(async (tx) => {
    const attemptSnap = await tx.get(attemptRef);
    if (!attemptSnap.exists) throw new HttpsError("not-found", "Quiz attempt not found.");
    const attempt = attemptSnap.data();
    if (attempt.uid !== uid) throw new HttpsError("permission-denied", "This quiz attempt belongs to another account.");
    if (attempt.status === "completed") return attempt.result;
    if (attempt.status !== "open" || isAttemptExpired(attempt.expiresAt, now())) {
      throw new HttpsError("deadline-exceeded", "This quiz attempt has expired. Please start a new quiz.");
    }
    const ids = Array.isArray(attempt.questionIds) ? attempt.questionIds : [];
    if (!ids.length) throw new HttpsError("failed-precondition", "This quiz attempt has no questions.");
    const answerKey = attempt.answerKey || {};
    if (ids.some((id) => !Number.isInteger(answerKey[id]) || answerKey[id] < 0 || answerKey[id] > 3)) {
      throw new HttpsError("failed-precondition", "The server answer key is unavailable.");
    }

    const correctAnswers = attempt.correctAnswers || {};
    if (!ids.every((id) => correctAnswers[id] === true)) {
      throw new HttpsError("failed-precondition", "Answer every question before submitting the quiz.");
    }

    const ledgerSnap = await tx.get(ledgerRef);
    const playerSnap = await tx.get(playerRef);
    if (!playerSnap.exists) throw new HttpsError("failed-precondition", "Player profile not found.");
    if (ledgerSnap.exists) {
      const prior = ledgerSnap.data().result;
      tx.update(attemptRef, { status: "completed", result: prior });
      return prior;
    }

    const player = playerSnap.data();
    const correct = ids.reduce((n, id) => n + (correctAnswers[id] === true ? 1 : 0), 0);
    const points = correct * POINTS_PER_CORRECT;
    const duplicateTournament = attempt.mode === "tournament" && player.dailyTournamentDate === attempt.date;
    const result = {
      mode: attempt.mode, date: attempt.date || null, category: attempt.category || null,
      difficulty: attempt.difficulty || null, correct, total: ids.length,
      points: duplicateTournament ? 0 : points,
      alreadyEntered: Boolean(duplicateTournament)
    };

    if (!duplicateTournament) {
      const update = {
        points: (Number(player.points) || 0) + points,
        gamesPlayed: (Number(player.gamesPlayed) || 0) + 1,
        correctAnswers: (Number(player.correctAnswers) || 0) + correct,
        updatedAt: now()
      };
      if (attempt.mode === "standard") {
        const stats = player.quizLevelStats && typeof player.quizLevelStats === "object" ? player.quizLevelStats : {};
        update.quizLevelStats = {
          attempts: (Number(stats.attempts) || 0) + 1,
          correct: (Number(stats.correct) || 0) + correct,
          total: (Number(stats.total) || 0) + ids.length
        };
      } else if (attempt.mode === "tournament") {
        update.dailyTournamentDate = attempt.date;
        update.dailyTournamentScore = points;
        update.dailyTournamentCorrect = correct;
        update.dailyTournamentUpdatedAt = now();
      } else {
        throw new HttpsError("failed-precondition", "Unknown attempt mode.");
      }
      tx.update(playerRef, update);
      tx.create(ledgerRef, { uid, attemptId, result, createdAt: now() });
    }

    tx.update(attemptRef, { status: "completed", result, completedAt: now() });
    return result;
  });
}

module.exports = {
  LEVELS, COUNTS, levelUnlocks, shuffle, prepareQuestions, todayUtc,
  startFullQuizAttempt, getFullQuizAttempt, recordFullQuizAnswer, submitFullQuizAttempt
};
