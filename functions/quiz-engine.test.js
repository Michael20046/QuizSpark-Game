"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  validateStartRequest, validateAnswers, scoreAttempt, isAttemptExpired
} = require("./quiz-engine");

test("accepts only the currently supported pilot quiz configuration", () => {
  assert.deepEqual(validateStartRequest({ category: "General Knowledge", difficulty: "Beginner", questionCount: 5 }), {
    category: "General Knowledge", difficulty: "Beginner", questionCount: 5
  });
  assert.equal(validateStartRequest({ category: "Mathematics", difficulty: "Beginner" }), null);
  assert.equal(validateStartRequest({ category: "General Knowledge", difficulty: "Expert" }), null);
  assert.equal(validateStartRequest({ category: "General Knowledge", difficulty: "Beginner", questionCount: 99 }), null);
});

test("requires one valid answer for every issued question and no extras", () => {
  const ids = ["q1", "q2"];
  assert.equal(validateAnswers({ q1: 0, q2: 3 }, ids), true);
  assert.equal(validateAnswers({ q1: 0 }, ids), false);
  assert.equal(validateAnswers({ q1: 0, q2: 3, extra: 1 }, ids), false);
  assert.equal(validateAnswers({ q1: 9, q2: 3 }, ids), false);
  assert.equal(validateAnswers({ q1: "0", q2: 3 }, ids), false);
});

test("calculates score only from server-held answer keys", () => {
  const questions = [{ id: "q1", correctIndex: 2 }, { id: "q2", correctIndex: 0 }];
  assert.deepEqual(scoreAttempt(questions, { q1: 2, q2: 1 }), { correct: 1, total: 2, points: 10 });
});

test("rejects expired or malformed attempt expiry values", () => {
  assert.equal(isAttemptExpired(Date.now() - 1), true);
  assert.equal(isAttemptExpired(Date.now() + 10000), false);
  assert.equal(isAttemptExpired("tomorrow"), true);
});
