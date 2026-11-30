"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildCommunityPollAggregate } = require("./community-poll-aggregate");

test("poll aggregate returns only allowed option counts and total", () => {
  const result = buildCommunityPollAggregate([
    { uid: "private-a", pollDate: "2026-11-28", choice: "A" },
    { uid: "private-b", pollDate: "2026-11-28", choice: "B" },
    { uid: "private-c", pollDate: "2026-11-28", choice: "A" },
    { uid: "old-vote", pollDate: "2026-11-27", choice: "B" },
    { uid: "invalid-vote", pollDate: "2026-11-28", choice: "unlisted" }
  ], "2026-11-28", ["A", "B"]);

  assert.deepEqual(result, {
    pollDate: "2026-11-28",
    counts: { A: 2, B: 1 },
    totalVotes: 3
  });
  assert.equal(JSON.stringify(result).includes("private-a"), false);
  assert.equal(Object.hasOwn(result, "voters"), false);
});

test("poll aggregate ignores malformed vote records and non-array input", () => {
  assert.deepEqual(
    buildCommunityPollAggregate([null, {}, { pollDate: "2026-11-28", choice: "A" }], "2026-11-28", ["A"]),
    { pollDate: "2026-11-28", counts: { A: 1 }, totalVotes: 1 }
  );
  assert.deepEqual(
    buildCommunityPollAggregate(null, "2026-11-28", ["A"]),
    { pollDate: "2026-11-28", counts: { A: 0 }, totalVotes: 0 }
  );
});

test("poll aggregate rejects invalid dates and option definitions", () => {
  assert.throws(() => buildCommunityPollAggregate([], "today", ["A"]), TypeError);
  assert.throws(() => buildCommunityPollAggregate([], "2026-11-28", []), TypeError);
  assert.throws(() => buildCommunityPollAggregate([], "2026-11-28", ["A", "A"]), TypeError);
});
