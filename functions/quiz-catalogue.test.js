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

test("daily tournament matches the original browser selection and option rotation", () => {
  function originalTournament(date) {
    const pool = [];
    Object.entries(BANK).forEach(([category, items]) => {
      (items || []).forEach((item) => {
        if (Array.isArray(item) && item.length >= 3) pool.push({ category, item });
      });
    });
    const hash = (value) => {
      let h = 2166136261;
      for (let i = 0; i < value.length; i += 1) {
        h ^= value.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    };
    pool.sort((a, b) => hash(date + "|" + a.item[0]) - hash(date + "|" + b.item[0]));
    return pool.slice(0, 5).map(({ category, item }) => {
      const options = [item[1], ...(item[2] || [])].slice(0, 4);
      const shift = hash(date + "|" + item[0] + "|options") % options.length;
      const rotated = options.slice(shift).concat(options.slice(0, shift));
      return { category, question: item[0], options: rotated, correctIndex: rotated.indexOf(item[1]) };
    });
  }

  for (const date of ["2026-01-01", "2026-06-15", "2026-11-28", "2026-12-31"]) {
    const expected = originalTournament(date);
    const actual = buildTournamentQuestions(date).map(({ category, question, options, correctIndex }) =>
      ({ category, question, options, correctIndex })
    );
    assert.deepEqual(actual, expected, "tournament behavior must remain unchanged for " + date);
  }
});
