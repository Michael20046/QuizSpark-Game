"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { completeLesson } = require("./lesson-completion-service");
class HttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }
function makeDb(player) {
  const store = { ...player };
  const ref = { id: "u1" };
  const db = {
    collection(name) { assert.equal(name, "players"); return { doc(uid) { assert.equal(uid, "u1"); return ref; } }; },
    async runTransaction(fn) {
      return fn({
        get: async () => ({ exists: true, data: () => ({ ...store }) }),
        update: (_ref, patch) => Object.assign(store, patch)
      });
    }
  };
  return { db, store };
}
test("requires a signed-in player", async () => {
  const { db } = makeDb({});
  await assert.rejects(completeLesson({ db, uid: null, data: { lessonId: "math1" }, HttpsError }), e => e.code === "unauthenticated");
});
test("rejects unknown lesson identifiers", async () => {
  const { db } = makeDb({ lessonsCompleted: [] });
  await assert.rejects(completeLesson({ db, uid: "u1", data: { lessonId: "made-up" }, HttpsError }), e => e.code === "invalid-argument");
});
test("records a valid lesson once without changing points", async () => {
  const { db, store } = makeDb({ lessonsCompleted: [], points: 25 });
  const first = await completeLesson({ db, uid: "u1", data: { lessonId: "math1" }, HttpsError });
  const second = await completeLesson({ db, uid: "u1", data: { lessonId: "math1" }, HttpsError });
  assert.equal(first.completed, true);
  assert.equal(second.completed, false);
  assert.deepEqual(store.lessonsCompleted, ["math1"]);
  assert.equal(store.points, 25);
});
test("preserves other completed lessons", async () => {
  const { db, store } = makeDb({ lessonsCompleted: ["eng1"] });
  await completeLesson({ db, uid: "u1", data: { lessonId: "math1" }, HttpsError });
  assert.deepEqual(store.lessonsCompleted, ["eng1", "math1"]);
});
