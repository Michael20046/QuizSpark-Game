"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { getLeaderboard, getTournamentStandings } = require("./public-read-service");

class FakeHttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

function fakeDb(rows) {
  const state = { collectionName: null, filters: [], ordering: null, max: null };
  const query = {
    where(field, op, value) { state.filters.push([field, op, value]); return query; },
    orderBy(field, direction) { state.ordering = [field, direction]; return query; },
    limit(value) { state.max = value; return query; },
    async get() {
      let selected = rows.filter((row) => state.filters.every(([field, op, value]) => op === "==" && row[field] === value));
      if (state.ordering) {
        const [field, direction] = state.ordering;
        selected.sort((a, b) => direction === "desc" ? (Number(b[field]) || 0) - (Number(a[field]) || 0) : (Number(a[field]) || 0) - (Number(b[field]) || 0));
      }
      return { forEach(fn) { selected.slice(0, state.max || selected.length).forEach((row, i) => fn({ id: String(i), data: () => row })); } };
    }
  };
  return { collection(name) { state.collectionName = name; return query; }, state };
}

test("leaderboard requires sign-in and returns only display name and points", async () => {
  const db = fakeDb([
    { name: "  Ada   Lovelace ", points: 30, email: "secret@example.com", country: "Private" },
    { name: "Grace", points: 50, email: "hidden@example.com" }
  ]);
  await assert.rejects(() => getLeaderboard({ db, uid: null, HttpsError: FakeHttpsError }), { code: "unauthenticated" });
  const result = await getLeaderboard({ db, uid: "signed-in", HttpsError: FakeHttpsError });
  assert.deepEqual(result.entries, [
    { displayName: "Grace", points: 50 },
    { displayName: "Ada Lovelace", points: 30 }
  ]);
  assert.equal(db.state.collectionName, "players");
  assert.equal(db.state.max, 20);
});

test("tournament standings require sign-in, validate date and expose only ranking fields", async () => {
  const db = fakeDb([
    { name: "A", dailyTournamentDate: "2026-11-28", dailyTournamentScore: 40, dailyTournamentCorrect: 4, email: "private" },
    { name: "B", dailyTournamentDate: "2026-11-28", dailyTournamentScore: 50, dailyTournamentCorrect: 5, country: "private" },
    { name: "Other day", dailyTournamentDate: "2026-11-27", dailyTournamentScore: 100, dailyTournamentCorrect: 5 }
  ]);
  await assert.rejects(() => getTournamentStandings({ db, uid: null, data: { date: "2026-11-28" }, HttpsError: FakeHttpsError }), { code: "unauthenticated" });
  await assert.rejects(() => getTournamentStandings({ db, uid: "u", data: { date: "today" }, HttpsError: FakeHttpsError }), { code: "invalid-argument" });
  const result = await getTournamentStandings({ db, uid: "u", data: { date: "2026-11-28" }, HttpsError: FakeHttpsError });
  assert.deepEqual(result.entries, [
    { displayName: "B", score: 50, correct: 5 },
    { displayName: "A", score: 40, correct: 4 }
  ]);
  assert.deepEqual(db.state.filters, [["dailyTournamentDate", "==", "2026-11-28"]]);
});
