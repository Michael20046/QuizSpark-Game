"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { recordFullQuizAnswer, submitFullQuizAttempt } = require("./full-quiz-service");

class HttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

function fakeDb(seed = {}) {
  const records = new Map(Object.entries(seed));
  const ref = (collection, id) => ({
    key: collection + "/" + id,
    get() { const value = records.get(this.key); return Promise.resolve({ exists: value !== undefined, data: () => value }); },
    create(value) {
      if (records.has(this.key)) throw new Error("already exists");
      records.set(this.key, structuredClone(value));
    }
  });
  return {
    records,
    collection(name) { return { doc(id) { return ref(name, id); } }; },
    async runTransaction(callback) {
      const tx = {
        async get(documentRef) {
          const value = records.get(documentRef.key);
          return { exists: value !== undefined, data: () => value };
        },
        update(documentRef, patch) {
          const current = records.get(documentRef.key);
          if (!current) throw new Error("missing document " + documentRef.key);
          records.set(documentRef.key, { ...current, ...structuredClone(patch) });
        },
        create(documentRef, value) {
          if (records.has(documentRef.key)) throw new Error("already exists");
          records.set(documentRef.key, structuredClone(value));
        }
      };
      return callback(tx);
    }
  };
}

function seedAttempt(overrides = {}) {
  return {
    uid: "player-1", mode: "standard", category: "General Knowledge",
    difficulty: "Beginner", date: null, status: "open",
    questionIds: ["q1", "q2", "q3"],
    answerKey: { q1: 1, q2: 2, q3: 3 },
    correctAnswers: { q1: true, q2: true, q3: true },
    expiresAt: 2000,
    ...overrides
  };
}

function seedPlayer(overrides = {}) {
  return { points: 40, gamesPlayed: 2, correctAnswers: 5, quizLevelStats: { attempts: 2, correct: 12, total: 20 }, ...overrides };
}

const validAnswers = { q1: 1, q2: 0, q3: 3 };


test("answer choices are checked and recorded by the server", async () => {
  const db = fakeDb({
    "quizAttempts/11111111-1111-4111-8111-111111111111": seedAttempt({ correctAnswers: {}, guesses: {} })
  });
  const args = {
    db, uid: "player-1",
    data: { attemptId: "11111111-1111-4111-8111-111111111111", questionId: "q1", selectedIndex: 0 },
    now: () => 1000, HttpsError
  };
  const wrong = await recordFullQuizAnswer(args);
  assert.equal(wrong.isCorrect, false);
  assert.deepEqual(wrong.tried, [0]);
  await assert.rejects(recordFullQuizAnswer(args), (error) => error.code === "already-exists");
  const correct = await recordFullQuizAnswer({ ...args, data: { ...args.data, selectedIndex: 1 } });
  assert.equal(correct.isCorrect, true);
  const stored = db.records.get("quizAttempts/11111111-1111-4111-8111-111111111111");
  assert.equal(stored.correctAnswers.q1, true);
  assert.deepEqual(stored.guesses.q1, [0]);
});

test("submit scores on the server and updates the player once", async () => {
  const db = fakeDb({
    "quizAttempts/11111111-1111-4111-8111-111111111111": seedAttempt(),
    "players/player-1": seedPlayer()
  });
  const result = await submitFullQuizAttempt({
    db, uid: "player-1", data: { attemptId: "11111111-1111-4111-8111-111111111111" },
    now: () => 1000, HttpsError
  });
  assert.equal(result.correct, 3);
  assert.equal(result.total, 3);
  assert.equal(result.points, 30);
  assert.equal(db.records.get("players/player-1").points, 70);
  assert.equal(db.records.get("players/player-1").gamesPlayed, 3);
  assert.equal(db.records.get("players/player-1").correctAnswers, 8);
  assert.equal(db.records.get("players/player-1").quizLevelStats.attempts, 3);
  assert.ok(db.records.has("quizRewardLedger/player-1_11111111-1111-4111-8111-111111111111"));
});

test("replaying a completed attempt does not award points twice", async () => {
  const db = fakeDb({
    "quizAttempts/11111111-1111-4111-8111-111111111111": seedAttempt(),
    "players/player-1": seedPlayer()
  });
  const args = {
    db, uid: "player-1", data: { attemptId: "11111111-1111-4111-8111-111111111111" },
    now: () => 1000, HttpsError
  };
  const first = await submitFullQuizAttempt(args);
  const second = await submitFullQuizAttempt(args);
  assert.deepEqual(second, first);
  assert.equal(db.records.get("players/player-1").points, 70);
  assert.equal(db.records.get("players/player-1").gamesPlayed, 3);
});

test("submission rejects another player's attempt", async () => {
  const db = fakeDb({
    "quizAttempts/11111111-1111-4111-8111-111111111111": seedAttempt(),
    "players/player-2": seedPlayer()
  });
  await assert.rejects(submitFullQuizAttempt({
    db, uid: "player-2", data: { attemptId: "11111111-1111-4111-8111-111111111111", answers: validAnswers },
    now: () => 1000, HttpsError
  }), (error) => error.code === "permission-denied");
});

test("submission rejects expired attempts and malformed answers", async () => {
  const expiredDb = fakeDb({
    "quizAttempts/11111111-1111-4111-8111-111111111111": seedAttempt({ expiresAt: 999 }),
    "players/player-1": seedPlayer()
  });
  await assert.rejects(submitFullQuizAttempt({
    db: expiredDb, uid: "player-1",
    data: { attemptId: "11111111-1111-4111-8111-111111111111", answers: validAnswers },
    now: () => 1000, HttpsError
  }), (error) => error.code === "deadline-exceeded");

  const invalidDb = fakeDb({
    "quizAttempts/11111111-1111-4111-8111-111111111111": seedAttempt({ correctAnswers: {} }),
    "players/player-1": seedPlayer()
  });
  await assert.rejects(submitFullQuizAttempt({
    db: invalidDb, uid: "player-1",
    data: { attemptId: "11111111-1111-4111-8111-111111111111" },
    now: () => 1000, HttpsError
  }), (error) => error.code === "failed-precondition");
});

test("daily tournament duplicate entry receives no second reward", async () => {
  const db = fakeDb({
    "quizAttempts/11111111-1111-4111-8111-111111111111": seedAttempt({
      mode: "tournament", category: null, difficulty: null, date: "2026-11-28",
      questionIds: ["q1", "q2", "q3"], answerKey: { q1: 1, q2: 2, q3: 3 },
      correctAnswers: { q1: true, q2: true, q3: true }
    }),
    "players/player-1": seedPlayer({ dailyTournamentDate: "2026-11-28" })
  });
  const result = await submitFullQuizAttempt({
    db, uid: "player-1",
    data: { attemptId: "11111111-1111-4111-8111-111111111111", answers: validAnswers },
    now: () => 1000, HttpsError
  });
  assert.equal(result.alreadyEntered, true);
  assert.equal(result.points, 0);
  assert.equal(db.records.get("players/player-1").points, 40);
});


test("answer recording rejects unauthenticated, foreign, expired and invalid requests", async () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const base = { uid: "player-1", data: { attemptId: id, questionId: "q1", selectedIndex: 1 }, HttpsError };
  await assert.rejects(recordFullQuizAnswer({ ...base, db: fakeDb() }), (error) => error.code === "not-found");
  const seeded = (overrides = {}) => fakeDb({
    ["quizAttempts/" + id]: seedAttempt({ correctAnswers: {}, ...overrides })
  });
  await assert.rejects(recordFullQuizAnswer({ ...base, uid: null, db: seeded(), now: () => 1000 }), (error) => error.code === "unauthenticated");
  await assert.rejects(recordFullQuizAnswer({ ...base, uid: "player-2", db: seeded(), now: () => 1000 }), (error) => error.code === "permission-denied");
  await assert.rejects(recordFullQuizAnswer({ ...base, db: seeded({ expiresAt: 999 }), now: () => 1000 }), (error) => error.code === "deadline-exceeded");
  await assert.rejects(recordFullQuizAnswer({ ...base, db: seeded(), now: () => 1000, data: { ...base.data, selectedIndex: 4 } }), (error) => error.code === "invalid-argument");
  await assert.rejects(recordFullQuizAnswer({ ...base, db: seeded(), now: () => 1000, data: { ...base.data, questionId: "not-in-quiz" } }), (error) => error.code === "invalid-argument");
});

test("submission refuses to award an incomplete quiz or a missing profile", async () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const args = { uid: "player-1", data: { attemptId: id }, now: () => 1000, HttpsError };
  const incomplete = fakeDb({
    ["quizAttempts/" + id]: seedAttempt({ correctAnswers: { q1: true, q2: true } }),
    "players/player-1": seedPlayer()
  });
  await assert.rejects(submitFullQuizAttempt({ ...args, db: incomplete }), (error) => error.code === "failed-precondition");
  assert.equal(incomplete.records.get("players/player-1").points, 40);

  const noProfile = fakeDb({ ["quizAttempts/" + id]: seedAttempt() });
  await assert.rejects(submitFullQuizAttempt({ ...args, db: noProfile }), (error) => error.code === "failed-precondition");
});

test("a completed daily tournament awards points and records the UTC date once", async () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const db = fakeDb({
    ["quizAttempts/" + id]: seedAttempt({
      mode: "tournament", category: null, difficulty: null, date: "2026-11-28"
    }),
    "players/player-1": seedPlayer()
  });
  const result = await submitFullQuizAttempt({
    db, uid: "player-1", data: { attemptId: id }, now: () => 1000, HttpsError
  });
  assert.equal(result.points, 30);
  const player = db.records.get("players/player-1");
  assert.equal(player.points, 70);
  assert.equal(player.dailyTournamentDate, "2026-11-28");
  assert.equal(player.dailyTournamentScore, 30);
  assert.equal(player.dailyTournamentCorrect, 3);
  assert.equal(db.records.get("quizAttempts/" + id).status, "completed");
});
