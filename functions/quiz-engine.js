"use strict";

const MAX_QUESTIONS = 5;
const ATTEMPT_TTL_MS = 15 * 60 * 1000;
const POINTS_PER_CORRECT = 10;

function validateStartRequest(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const category = data.category;
  const difficulty = data.difficulty;
  const count = data.questionCount === undefined ? MAX_QUESTIONS : data.questionCount;
  if (category !== "General Knowledge" || difficulty !== "Beginner") return null;
  if (!Number.isInteger(count) || count < 1 || count > MAX_QUESTIONS) return null;
  return { category, difficulty, questionCount: count };
}

function validateAnswers(answers, questionIds) {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return false;
  const keys = Object.keys(answers);
  if (keys.length !== questionIds.length) return false;
  if (!questionIds.every((id) => Object.prototype.hasOwnProperty.call(answers, id))) return false;
  return questionIds.every((id) => Number.isInteger(answers[id]) && answers[id] >= 0 && answers[id] <= 3);
}

function scoreAttempt(questions, answers) {
  const correct = questions.reduce((total, q) => total + (answers[q.id] === q.correctIndex ? 1 : 0), 0);
  return { correct, total: questions.length, points: correct * POINTS_PER_CORRECT };
}

function isAttemptExpired(expiresAt, now = Date.now()) {
  const expiry = typeof expiresAt === "number" ? expiresAt : expiresAt && typeof expiresAt.toMillis === "function" ? expiresAt.toMillis() : NaN;
  return !Number.isFinite(expiry) || now > expiry;
}

module.exports = {
  MAX_QUESTIONS,
  ATTEMPT_TTL_MS,
  POINTS_PER_CORRECT,
  validateStartRequest,
  validateAnswers,
  scoreAttempt,
  isAttemptExpired
};
