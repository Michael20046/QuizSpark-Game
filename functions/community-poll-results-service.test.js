"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { getCommunityPollResults } = require("./community-poll-results-service");
const { communityQuestionForDate } = require("./community-poll-service");

class FakeDb {
  constructor(votes, players) { this.votes = votes; this.players = players; }
  collection(name) {
    const rows = name === "communityPollVotes" ? this.votes : this.players;
    return { where: (field, op, value) => ({
      get: async () => ({ docs: rows.filter((row) => row.data[field] === value).map((row) => ({
        id: row.id, data: () => row.data
      })) })
    }) };
  }
}
class TestHttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

test("results return aggregate counts only and deduplicate migrated votes", async () => {
  const pollDate = "2026-11-28";
  const [a, b, c] = communityQuestionForDate(pollDate).options;
  const db = new FakeDb([
    { id: pollDate + "_u1", data: { pollDate, choice: a } },
    { id: pollDate + "_u2", data: { pollDate, choice: b } },
    { id: pollDate + "_bad", data: { pollDate, choice: "not-listed" } }
  ], [
    { id: "u1", data: { communityPollDate: pollDate, communityPollChoice: c } },
    { id: "u3", data: { communityPollDate: pollDate, communityPollChoice: a, email: "private@example.com" } }
  ]);
  const result = await getCommunityPollResults({
    db, uid: "signed-in", data: { pollDate }, HttpsError: TestHttpsError,
    now: () => Date.parse("2026-11-28T12:00:00Z")
  });
  assert.deepEqual(result, {
    pollDate, options: [a, b, c], counts: { [a]: 1, [b]: 1, [c]: 0 }, totalVotes: 2
  });
  assert.equal(JSON.stringify(result).includes("private@example.com"), false);
  assert.equal(JSON.stringify(result).includes("u1"), false);
});

test("results require authentication and reject invalid dates", async () => {
  const db = new FakeDb([], []);
  await assert.rejects(
    getCommunityPollResults({ db, uid: null, data: {}, HttpsError: TestHttpsError }),
    (error) => error.code === "unauthenticated"
  );
  await assert.rejects(
    getCommunityPollResults({
      db, uid: "u1", data: { pollDate: "2026-02-30" }, HttpsError: TestHttpsError,
      now: () => Date.parse("2026-11-28T12:00:00Z")
    }),
    (error) => error.code === "invalid-argument"
  );
});

test("results reject a date outside the current-day window", async () => {
  const db = new FakeDb([], []);
  await assert.rejects(
    getCommunityPollResults({
      db, uid: "u1", data: { pollDate: "2026-10-01" }, HttpsError: TestHttpsError,
      now: () => Date.parse("2026-11-28T12:00:00Z")
    }),
    (error) => error.code === "invalid-argument"
  );
});
