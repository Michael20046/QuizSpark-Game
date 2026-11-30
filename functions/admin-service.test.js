"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { ADMIN_UID, requireAdmin, getAdminDashboardData } = require("./admin-service");

class HttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

test("admin authorization rejects missing and ordinary accounts", () => {
  assert.throws(() => requireAdmin(null, HttpsError), error => error.code === "unauthenticated");
  assert.throws(() => requireAdmin("ordinary-player", HttpsError), error => error.code === "permission-denied");
  assert.doesNotThrow(() => requireAdmin(ADMIN_UID, HttpsError));
});

test("dashboard data is not read before admin authorization succeeds", async () => {
  let reads = 0;
  const db = { collection() { reads += 1; throw new Error("database must not be read"); } };
  await assert.rejects(
    getAdminDashboardData({ db, uid: "ordinary-player", HttpsError }),
    error => error.code === "permission-denied"
  );
  assert.equal(reads, 0);
});

test("authorized admin receives player and review records for the existing dashboard", async () => {
  const makeSnapshot = documents => ({
    docs: documents.map(({ id, data }) => ({ id, data: () => data }))
  });
  const db = {
    collection(name) {
      return { get: async () => name === "players"
        ? makeSnapshot([{ id: "p1", data: { name: "Player", points: 20 } }])
        : makeSnapshot([{ id: "r1", data: { rating: 5, comment: "Great" } }]) };
    }
  };
  const result = await getAdminDashboardData({ db, uid: ADMIN_UID, HttpsError });
  assert.deepEqual(result.players, [{ id: "p1", name: "Player", points: 20 }]);
  assert.deepEqual(result.reviews, [{ id: "r1", rating: 5, comment: "Great" }]);
});
