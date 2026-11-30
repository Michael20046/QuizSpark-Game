"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  STORY_PAGE_COUNTS,
  validatePage,
  startStoryPageRead,
  completeStoryPageRead
} = require("./story-reading-service");

class HttpsError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function makeDb(player) {
  const players = new Map([["u1", { ...player }]]);
  const sessions = new Map();
  const db = {
    collection(name) {
      const map = name === "players" ? players : sessions;
      return { doc(id) { return { id }; } };
    }
  };
  db.runTransaction = async (fn) => fn({
    get: async (ref) => {
      const map = ref.id.startsWith("u1_") ? sessions : players;
      const value = map.get(ref.id);
      return { exists: !!value, data: () => value && ({ ...value }) };
    },
    create: (ref, value) => sessions.set(ref.id, { ...value }),
    update: (ref, value) => players.set(ref.id, { ...players.get(ref.id), ...value }),
    delete: (ref) => sessions.delete(ref.id)
  });
  return { db, players, sessions };
}

const storyId = "the-map-of-small-stars";

test("catalogue includes every current book with its exact page count", () => {
  assert.equal(Object.keys(STORY_PAGE_COUNTS).length, 36);
  assert.equal(STORY_PAGE_COUNTS[storyId], 52);
  assert.equal(STORY_PAGE_COUNTS["the-boy-in-lagos"], 20);
  assert.equal(STORY_PAGE_COUNTS["the-kente-weavers-map"], 3);
  assert.equal(validatePage("unknown", 0), false);
  for (const [id, count] of Object.entries(STORY_PAGE_COUNTS)) {
    assert.equal(validatePage(id, 0), true);
    assert.equal(validatePage(id, count - 1), true);
    assert.equal(validatePage(id, count), false);
  }
});

test("requires authentication and known story pages", async () => {
  const { db } = makeDb({});
  await assert.rejects(
    startStoryPageRead({ db, uid: null, data: { storyId, pageIndex: 0 }, HttpsError }),
    (error) => error.code === "unauthenticated"
  );
  await assert.rejects(
    startStoryPageRead({ db, uid: "u1", data: { storyId: "unknown", pageIndex: 0 }, HttpsError }),
    (error) => error.code === "invalid-argument"
  );
});

test("enforces a server-recorded 20-second reading interval", async () => {
  let now = 100000;
  const { db, players } = makeDb({ points: 0, storyReadingRewards: [] });
  await startStoryPageRead({ db, uid: "u1", data: { storyId, pageIndex: 0 }, HttpsError, now: () => now });
  await assert.rejects(
    completeStoryPageRead({ db, uid: "u1", data: { storyId, pageIndex: 0 }, HttpsError, now: () => now }),
    (error) => error.code === "failed-precondition"
  );
  now += 20000;
  const result = await completeStoryPageRead({
    db, uid: "u1", data: { storyId, pageIndex: 0 }, HttpsError, now: () => now
  });
  assert.equal(result.pointsAwarded, 2);
  assert.equal(players.get("u1").points, 2);
});

test("prevents parallel page sessions from producing rapid reward farming", async () => {
  let now = 200000;
  const { db, players } = makeDb({ points: 0, storyReadingRewards: [] });
  await startStoryPageRead({ db, uid: "u1", data: { storyId, pageIndex: 0 }, HttpsError, now: () => now });
  await startStoryPageRead({ db, uid: "u1", data: { storyId, pageIndex: 1 }, HttpsError, now: () => now });
  now += 20000;
  const first = await completeStoryPageRead({
    db, uid: "u1", data: { storyId, pageIndex: 0 }, HttpsError, now: () => now
  });
  assert.equal(first.pointsAwarded, 2);
  await assert.rejects(
    completeStoryPageRead({ db, uid: "u1", data: { storyId, pageIndex: 1 }, HttpsError, now: () => now }),
    (error) => error.code === "resource-exhausted"
  );
  now += 20000;
  const second = await completeStoryPageRead({
    db, uid: "u1", data: { storyId, pageIndex: 1 }, HttpsError, now: () => now
  });
  assert.equal(second.pointsAwarded, 2);
  assert.equal(players.get("u1").points, 4);
});

test("awards the actual final page and book completion once", async () => {
  let now = 50000;
  const finalPage = STORY_PAGE_COUNTS[storyId] - 1;
  const { db, players } = makeDb({ points: 0, storyReadingRewards: [] });
  await startStoryPageRead({ db, uid: "u1", data: { storyId, pageIndex: finalPage }, HttpsError, now: () => now });
  now += 20000;
  const first = await completeStoryPageRead({
    db, uid: "u1", data: { storyId, pageIndex: finalPage }, HttpsError, now: () => now
  });
  assert.equal(first.pointsAwarded, 12);
  await startStoryPageRead({ db, uid: "u1", data: { storyId, pageIndex: finalPage }, HttpsError, now: () => now });
  now += 20000;
  const second = await completeStoryPageRead({
    db, uid: "u1", data: { storyId, pageIndex: finalPage }, HttpsError, now: () => now
  });
  assert.equal(second.pointsAwarded, 0);
  assert.equal(players.get("u1").points, 12);
});

test("recognises the Larry and Adesola story reward pages", async () => {
  let now = 70000;
  const { db, players } = makeDb({ points: 0, storyReadingRewards: [] });
  await startStoryPageRead({
    db, uid: "u1", data: { storyId: "the-boy-in-lagos", pageIndex: 19 }, HttpsError, now: () => now
  });
  now += 20000;
  const result = await completeStoryPageRead({
    db, uid: "u1", data: { storyId: "the-boy-in-lagos", pageIndex: 19 }, HttpsError, now: () => now
  });
  assert.equal(result.pointsAwarded, 12);
  assert.equal(players.get("u1").points, 12);
});
