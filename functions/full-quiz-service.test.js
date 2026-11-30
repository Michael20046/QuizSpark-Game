"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { BANK } = require("./quiz-catalogue");
const { levelUnlocks, todayUtc, startFullQuizAttempt, getFullQuizAttempt } = require("./full-quiz-service");

class HttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

function fakeStartDb(profile = { quizLevelStats: { attempts: 0, correct: 0, total: 0 } }) {
  const stored = new Map();
  return {
    stored,
    collection(name) {
      return { doc(id) {
        return {
          async get() {
            const value = name === "players" ? profile : stored.get(name + "/" + id);
            return { exists: Boolean(value), data: () => value };
          },
          async create(value) {
            const key = name + "/" + id;
            if (stored.has(key)) throw new Error("already exists");
            stored.set(key, value);
          }
        };
      } };
    }
  };
}

test("level progression matches the website thresholds", () => {
  assert.deepEqual(levelUnlocks(), { Beginner: true, Intermediate: false, Advanced: false, Expert: false });
  assert.equal(levelUnlocks({ attempts: 1, correct: 6, total: 10 }).Intermediate, true);
  assert.equal(levelUnlocks({ attempts: 3, correct: 7, total: 10 }).Advanced, true);
  assert.equal(levelUnlocks({ attempts: 5, correct: 8, total: 10 }).Expert, true);
  assert.equal(levelUnlocks({ attempts: 5, correct: 79, total: 100 }).Expert, false);
});

test("UTC tournament date is stable", () => {
  assert.equal(todayUtc(Date.parse("2026-11-28T23:59:00Z")), "2026-11-28");
  assert.equal(todayUtc(Date.parse("2026-11-29T00:01:00Z")), "2026-11-29");
});

test("standard quiz start validates category, difficulty and question count", async () => {
  const db = fakeStartDb();
  await assert.rejects(
    startFullQuizAttempt({ db, uid: "u1", data: { mode: "standard", category: "Unknown", difficulty: "Beginner", questionCount: 5 }, HttpsError }),
    (error) => error.code === "invalid-argument"
  );
  await assert.rejects(
    startFullQuizAttempt({ db, uid: "u1", data: { mode: "standard", category: "General Knowledge", difficulty: "Expert", questionCount: 5 }, HttpsError }),
    (error) => error.code === "failed-precondition"
  );
  const result = await startFullQuizAttempt({
    db, uid: "u1",
    data: { mode: "standard", category: Object.keys(BANK)[0], difficulty: "Beginner", questionCount: 5 },
    now: () => Date.parse("2026-11-28T12:00:00Z"), randomUUID: () => "11111111-1111-4111-8111-111111111111",
    randomInt: (max) => max - 1, HttpsError
  });
  assert.equal(result.questions.length, 5);
  assert.ok(result.questions.every((q) => q.id && q.question && q.options.length === 4));
  assert.ok(result.questions.every((q) => !Object.hasOwn(q, "correctIndex") && !Object.hasOwn(q, "answer")));
  const attempt = db.stored.get("quizAttempts/" + result.attemptId);
  assert.equal(attempt.uid, "u1");
  assert.equal(Object.keys(attempt.answerKey).length, 5);
});

test("unauthenticated starts are rejected", async () => {
  await assert.rejects(
    startFullQuizAttempt({ db: fakeStartDb(), uid: null, data: { mode: "tournament" }, HttpsError }),
    (error) => error.code === "unauthenticated"
  );
});

test("quiz resume returns server questions and progress without answer keys", async () => {
  const db = fakeStartDb();
  db.stored.set("quizAttempts/11111111-1111-4111-8111-111111111111", {
    uid: "u1", mode: "standard", category: "General Knowledge", difficulty: "Beginner",
    status: "open", expiresAt: Date.now() + 60000,
    questionIds: ["q1", "q2"], questions: [
      { id: "q1", question: "First?", options: ["A", "B", "C", "D"] },
      { id: "q2", question: "Second?", options: ["A", "B", "C", "D"] }
    ], answerKey: { q1: 1, q2: 2 }, correctAnswers: { q1: true }, guesses: { q2: [0, 3] }
  });
  const result = await getFullQuizAttempt({
    db, uid: "u1", data: { attemptId: "11111111-1111-4111-8111-111111111111" }, HttpsError
  });
  assert.deepEqual(result.correctQuestionIds, ["q1"]);
  assert.deepEqual(result.triedGuesses.q2, [0, 3]);
  assert.equal(result.questions.length, 2);
  assert.ok(!JSON.stringify(result).includes("answerKey"));
  await assert.rejects(
    getFullQuizAttempt({ db, uid: "u2", data: { attemptId: "11111111-1111-4111-8111-111111111111" }, HttpsError }),
    (error) => error.code === "permission-denied"
  );
});
