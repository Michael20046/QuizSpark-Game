"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { communityQuestionForDate, isValidDate, submitCommunityPollVote } = require("./community-poll-service");

class FakeDb {
  constructor(player = { communityPollDate: null }) {
    this.player = player;
    this.votes = new Map();
    this.reads = 0;
    this.writes = [];
  }
  collection(name) {
    return { doc: (id) => ({ name, id }) };
  }
  async runTransaction(callback) {
    const transaction = {
      get: async (ref) => {
        this.reads++;
        if (ref.name === "players") return { exists: !!this.player, data: () => this.player };
        return { exists: this.votes.has(ref.id) };
      },
      create: (ref, value) => { this.votes.set(ref.id, value); this.writes.push(["create", ref, value]); },
      update: (ref, value) => { this.player = { ...this.player, ...value }; this.writes.push(["update", ref, value]); }
    };
    return callback(transaction);
  }
}

class TestHttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

test("daily poll options are derived from the same date-based schedule", () => {
  const question = communityQuestionForDate("2026-11-28");
  assert.ok(question);
  assert.equal(question.options.length, 3);
  assert.equal(communityQuestionForDate("2026-02-30"), null);
});

test("vote requires authentication and a valid allowed answer", async () => {
  const db = new FakeDb();
  await assert.rejects(
    submitCommunityPollVote({ db, uid: null, data: {}, HttpsError: TestHttpsError }),
    (error) => error.code === "unauthenticated"
  );
  await assert.rejects(
    submitCommunityPollVote({ db, uid: "u1", data: { pollDate: "2026-11-28", choice: "not an option" }, HttpsError: TestHttpsError, now: () => Date.parse("2026-11-28T12:00:00Z") }),
    (error) => error.code === "invalid-argument"
  );
  assert.equal(db.reads, 0);
});

test("vote is stored once per user and updates legacy profile fields atomically", async () => {
  const db = new FakeDb({});
  const pollDate = "2026-11-28";
  const choice = communityQuestionForDate(pollDate).options[0];
  const result = await submitCommunityPollVote({
    db, uid: "u1", data: { pollDate, choice }, HttpsError: TestHttpsError,
    serverTimestamp: () => "SERVER_TIME",
    now: () => Date.parse("2026-11-28T12:00:00Z")
  });
  assert.deepEqual(result, { success: true, pollDate });
  assert.equal(db.votes.get(pollDate + "_u1").choice, choice);
  assert.equal(db.votes.get(pollDate + "_u1").createdAt, "SERVER_TIME");
  assert.equal(db.player.communityPollDate, pollDate);
  assert.equal(db.player.communityPollChoice, choice);
  await assert.rejects(
    submitCommunityPollVote({
      db, uid: "u1", data: { pollDate, choice }, HttpsError: TestHttpsError,
      now: () => Date.parse("2026-11-28T12:00:00Z")
    }),
    (error) => error.code === "already-exists"
  );
});

test("legacy vote prevents a second vote during migration", async () => {
  const db = new FakeDb({ communityPollDate: "2026-11-28" });
  const choice = communityQuestionForDate("2026-11-28").options[0];
  await assert.rejects(
    submitCommunityPollVote({
      db, uid: "u2", data: { pollDate: "2026-11-28", choice }, HttpsError: TestHttpsError,
      now: () => Date.parse("2026-11-28T12:00:00Z")
    }),
    (error) => error.code === "already-exists"
  );
  assert.equal(db.votes.size, 0);
});

test("invalid calendar dates are rejected", () => {
  assert.equal(isValidDate("2026-02-30"), false);
  assert.equal(isValidDate("2026-11-28"), true);
});
