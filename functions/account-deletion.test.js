"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { deleteAccountRecords, deleteMatchingDocuments, DELETE_PAGE_SIZE } = require("./account-deletion");

function makeDependencies({ failBatch = false, failAuth = false, failQuery = false } = {}) {
  const deletedPaths = [];
  const authDeleted = [];
  const queryFilters = [];
  let batchCommitted = false;
  const db = {
    collection(name) {
      return {
        doc(uid) { return { path: name + "/" + uid }; },
        where(field, operator, value) {
          queryFilters.push({ collection: name, field, operator, value });
          return {
            limit() {
              return {
                async get() {
                  if (failQuery) throw new Error("firestore query failed");
                  return { empty: true, docs: [], size: 0 };
                }
              };
            }
          };
        }
      };
    },
    collectionGroup(name) {
      return {
        where(field, operator, value) {
          queryFilters.push({ collection: name, field, operator, value });
          return { async get() {
            if (failQuery) throw new Error("firestore query failed");
            return { docs: [], size: 0 };
          }};
        }
      };
    },
    async runTransaction(callback) {
      const tx = { get: async () => ({ exists: false }), update() {} };
      return callback(tx);
    },
    batch() {
      const paths = [];
      return {
        delete(ref) { paths.push(ref.path); },
        async commit() {
          if (failBatch) throw new Error("firestore batch failed");
          deletedPaths.push(...paths);
          batchCommitted = true;
        }
      };
    }
  };
  const auth = {
    async deleteUser(uid) {
      if (failAuth) throw new Error("auth deletion failed");
      authDeleted.push(uid);
    }
  };
  return {
    db, auth, deletedPaths, authDeleted, queryFilters,
    get batchCommitted() { return batchCommitted; }
  };
}

test("cleans account-owned collections before profile, review and Auth deletion", async () => {
  const deps = makeDependencies();
  assert.deepEqual(await deleteAccountRecords("user-123", deps), { success: true });
  assert.deepEqual(deps.deletedPaths, ["players/user-123", "reviews/user-123"]);
  assert.deepEqual(deps.authDeleted, ["user-123"]);
  assert.deepEqual(deps.queryFilters, [
    { collection: "connectGroups", field: "ownerUid", operator: "==", value: "user-123" },
    { collection: "members", field: "uid", operator: "==", value: "user-123" },
    { collection: "quizAttempts", field: "uid", operator: "==", value: "user-123" },
    { collection: "quizRewardLedger", field: "uid", operator: "==", value: "user-123" },
    { collection: "friendRequests", field: "fromUid", operator: "==", value: "user-123" },
    { collection: "friendRequests", field: "toUid", operator: "==", value: "user-123" },
    { collection: "friendships", field: "memberUids", operator: "array-contains", value: "user-123" },
    { collection: "userBlocks", field: "blockerUid", operator: "==", value: "user-123" },
    { collection: "userBlocks", field: "blockedUid", operator: "==", value: "user-123" },
    { collection: "notifications", field: "recipientUid", operator: "==", value: "user-123" },
    { collection: "notifications", field: "actorUid", operator: "==", value: "user-123" }
  ]);
});

test("does not change any account data when the user still owns a group", async () => {
  const deps = makeDependencies();
  deps.db.collection = (name) => ({
    doc(uid) { return { path: name + "/" + uid }; },
    where(field, operator, value) {
      deps.queryFilters.push({ collection: name, field, operator, value });
      return { limit() { return { async get() {
        return name === "connectGroups"
          ? { empty: false, docs: [{ id: "owned-group" }] }
          : { empty: true, docs: [] };
      }}; }};
    }
  });
  await assert.rejects(deleteAccountRecords("user-123", deps), (error) => error.code === "failed-precondition");
  assert.deepEqual(deps.deletedPaths, []);
  assert.deepEqual(deps.authDeleted, []);
});

test("does not delete Auth account when an account-data query fails", async () => {
  const deps = makeDependencies({ failQuery: true });
  await assert.rejects(deleteAccountRecords("user-123", deps), /firestore query failed/);
  assert.deepEqual(deps.authDeleted, []);
  assert.deepEqual(deps.deletedPaths, []);
});

test("does not delete Auth account when profile batch fails", async () => {
  const deps = makeDependencies({ failBatch: true });
  await assert.rejects(deleteAccountRecords("user-123", deps), /firestore batch failed/);
  assert.deepEqual(deps.authDeleted, []);
  assert.deepEqual(deps.deletedPaths, []);
});

test("leaves Auth account available for retry when Auth deletion fails", async () => {
  const deps = makeDependencies({ failAuth: true });
  await assert.rejects(deleteAccountRecords("user-123", deps), /auth deletion failed/);
  assert.deepEqual(deps.deletedPaths, ["players/user-123", "reviews/user-123"]);
  assert.deepEqual(deps.authDeleted, []);
});

test("retry after Auth failure safely repeats Firestore cleanup then deletes Auth", async () => {
  const deps = makeDependencies();
  const auth = {
    calls: 0,
    async deleteUser(uid) {
      this.calls += 1;
      if (this.calls === 1) throw new Error("temporary auth outage");
      deps.authDeleted.push(uid);
    }
  };
  const retryable = { db: deps.db, auth };
  await assert.rejects(deleteAccountRecords("user-123", retryable), /temporary auth outage/);
  assert.deepEqual(await deleteAccountRecords("user-123", retryable), { success: true });
  assert.deepEqual(deps.authDeleted, ["user-123"]);
});

test("deletes query results in bounded batches until no matches remain", async () => {
  const deleted = [];
  let remaining = DELETE_PAGE_SIZE + 2;
  const query = {
    limit(size) {
      assert.equal(size, DELETE_PAGE_SIZE);
      return {
        async get() {
          const count = Math.min(size, remaining);
          const docs = Array.from({ length: count }, (_, index) => ({
            ref: { path: "records/" + (remaining - index) }
          }));
          remaining -= count;
          return { empty: count === 0, docs };
        }
      };
    }
  };
  const db = {
    batch() {
      const paths = [];
      return {
        delete(ref) { paths.push(ref.path); },
        async commit() { deleted.push(...paths); }
      };
    }
  };
  assert.equal(await deleteMatchingDocuments(db, query), DELETE_PAGE_SIZE + 2);
  assert.equal(deleted.length, DELETE_PAGE_SIZE + 2);
});

test("rejects missing UID before touching services", async () => {
  const deps = makeDependencies();
  await assert.rejects(deleteAccountRecords("", deps), /authenticated UID/);
  assert.deepEqual(deps.deletedPaths, []);
  assert.deepEqual(deps.authDeleted, []);
});

test("rejects missing service dependencies", async () => {
  await assert.rejects(deleteAccountRecords("user-123", {}), /dependencies are required/);
});
