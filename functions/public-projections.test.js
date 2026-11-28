"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  cleanDisplayName,
  buildPublicProfile,
  buildLeaderboardEntry,
  buildTournamentEntry
} = require("./public-projections");

test("display names are normalized and bounded", () => {
  assert.equal(cleanDisplayName("  Quiz   Spark  "), "Quiz Spark");
  assert.equal(cleanDisplayName("x".repeat(60)).length, 40);
  assert.equal(cleanDisplayName(null), "");
});

test("public profile projection exposes only an approved display name", () => {
  const result = buildPublicProfile({
    name: "  Alice  ",
    email: "alice@example.com",
    uid: "private-uid",
    country: "Private country",
    points: 999,
    correctAnswers: 50,
    storyReadingRewards: ["secret"]
  });
  assert.deepEqual(result, { displayName: "Alice" });
  assert.equal(Object.hasOwn(result, "email"), false);
  assert.equal(Object.hasOwn(result, "uid"), false);
  assert.equal(Object.hasOwn(result, "country"), false);
  assert.equal(Object.hasOwn(result, "points"), false);
});

test("leaderboard projection includes only display name and valid nonnegative points", () => {
  assert.deepEqual(buildLeaderboardEntry({
    name: "Bob", points: 125, email: "bob@example.com",
    correctAnswers: 80, quizLevelStats: { attempts: 9 }
  }), { displayName: "Bob", points: 125 });
  assert.equal(buildLeaderboardEntry({ name: "Bob", points: -1 }), null);
  assert.equal(buildLeaderboardEntry({ name: "Bob", points: 1.5 }), null);
  assert.equal(buildLeaderboardEntry({ name: "Bob", points: "not-a-number" }), null);
});

test("tournament projection includes only display name, score and correct count", () => {
  assert.deepEqual(buildTournamentEntry({
    name: "Cara", dailyTournamentScore: 90, dailyTournamentCorrect: 9,
    email: "cara@example.com", country: "Private"
  }), { displayName: "Cara", score: 90, correct: 9 });
  assert.equal(buildTournamentEntry({
    name: "Cara", dailyTournamentScore: 90, dailyTournamentCorrect: -1
  }), null);
});

test("projection builders reject missing display names", () => {
  assert.equal(buildPublicProfile({ email: "hidden@example.com" }), null);
  assert.equal(buildLeaderboardEntry({ points: 20 }), null);
  assert.equal(buildTournamentEntry({
    dailyTournamentScore: 10, dailyTournamentCorrect: 1
  }), null);
});
