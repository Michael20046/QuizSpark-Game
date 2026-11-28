"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { BANK, buildQuestionPool, buildTournamentQuestions, fnvHash } = require("./quiz-catalogue");

test("server catalogue contains the full existing quiz categories", () => {
  assert.deepEqual(Object.keys(BANK), [
    "General Knowledge", "Mathematics", "English", "Science", "Sports",
    "Funny Questions", "Riddles", "Story Questions", "Business & Money",
    "Technology", "Who Is Richest?", "Life Skills"
  ]);
  for (const [category, questions] of Object.entries(BANK)) {
    assert.ok(questions.length >= 5, category + " should have a useful question pool");
    for (const question of questions) {
      assert.equal(typeof question[0], "string");
      assert.equal(typeof question[1], "string");
      assert.equal(question[2].length, 3);
    }
  }
});

test("standard question pools mirror the existing difficulty expansion rules", () => {
  for (const category of Object.keys(BANK)) {
    const beginner = buildQuestionPool(category, "Beginner");
    const intermediate = buildQuestionPool(category, "Intermediate");
    const advanced = buildQuestionPool(category, "Advanced");
    const expert = buildQuestionPool(category, "Expert");
    assert.equal(beginner.length, Math.min(10, BANK[category].length));
    assert.ok(intermediate.length >= beginner.length);
    assert.ok(advanced.length >= intermediate.length);
    assert.ok(expert.length >= advanced.length);
    assert.equal(new Set(advanced.map((q) => q.id)).size, advanced.length);
  }
});

test("tournament selection is stable by date and returns hidden answer keys separately", () => {
  const first = buildTournamentQuestions("2026-11-28");
  const again = buildTournamentQuestions("2026-11-28");
  const tomorrow = buildTournamentQuestions("2026-11-29");
  assert.equal(first.length, 5);
  assert.deepEqual(first, again);
  assert.notDeepEqual(first, tomorrow);
  for (const question of first) {
    assert.equal(question.options.length, 4);
    assert.ok(question.correctIndex >= 0 && question.correctIndex < 4);
  }
});

test("hash helper is deterministic", () => {
  assert.equal(fnvHash("quizspark"), fnvHash("quizspark"));
  assert.notEqual(fnvHash("quizspark"), fnvHash("quizspark2"));
});
