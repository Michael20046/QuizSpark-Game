"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { deleteAccountRecords } = require("./account-deletion");

function makeDependencies({ failBatch = false, failAuth = false } = {}) {
  const deletedPaths = [];
  const authDeleted = [];
  let batchCommitted = false;
  const db = {
    collection(name) {
      return { doc(uid) { return { path: name + "/" + uid }; } };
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
  return { db, auth, deletedPaths, authDeleted, get batchCommitted() { return batchCommitted; } };
}

test("deletes both audited Firestore documents before deleting Auth user", async () => {
  const deps = makeDependencies();
  assert.deepEqual(await deleteAccountRecords("user-123", deps), { success: true });
  assert.deepEqual(deps.deletedPaths, ["players/user-123", "reviews/user-123"]);
  assert.deepEqual(deps.authDeleted, ["user-123"]);
});

test("does not delete Auth account when Firestore batch fails", async () => {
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

test("retry after Auth failure safely repeats Firestore deletes then deletes Auth", async () => {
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
  assert.equal(deps.deletedPaths.length, 4);
  assert.deepEqual(deps.authDeleted, ["user-123"]);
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
