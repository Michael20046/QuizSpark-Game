import test from "node:test";
import assert from "node:assert/strict";
import { createAccountStorage } from "../account-storage.mjs";

function memoryStorage() {
  const values = new Map();
  return {
    values,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

test("account data is isolated between two users on one browser profile", () => {
  const storage = memoryStorage();
  let uid = "user-A";
  const account = createAccountStorage(storage, () => uid);
  account.set("story-bookmarks", '[{"page":2}]');
  uid = "user-B";
  assert.equal(account.get("story-bookmarks"), null);
  account.set("story-bookmarks", '[{"page":8}]');
  uid = "user-A";
  assert.equal(account.get("story-bookmarks"), '[{"page":2}]');
  uid = "user-B";
  assert.equal(account.get("story-bookmarks"), '[{"page":8}]');
});

test("sign-out blocks account storage access and sign-in restores only that account", () => {
  const storage = memoryStorage();
  let uid = "reader-1";
  const account = createAccountStorage(storage, () => uid);
  account.set("private-notes", "private");
  uid = null;
  assert.equal(account.get("private-notes"), null);
  assert.equal(account.set("private-notes", "not saved"), false);
  uid = "reader-1";
  assert.equal(account.get("private-notes"), "private");
});

test("legacy unscoped values are not imported or exposed", () => {
  const storage = memoryStorage();
  storage.setItem("quizspark-story-thoughts-v1", '{"book":"legacy private note"}');
  const account = createAccountStorage(storage, () => "new-user");
  assert.equal(account.get("quizspark-story-thoughts-v1"), null);
  assert.equal(storage.getItem("quizspark-story-thoughts-v1"), '{"book":"legacy private note"}');
});

test("malformed stored JSON is returned unchanged for caller validation", () => {
  const storage = memoryStorage();
  const account = createAccountStorage(storage, () => "reader");
  account.set("reading-history", "{broken");
  assert.equal(account.get("reading-history"), "{broken");
});

test("storage quota and access failures fail closed without throwing", () => {
  const failing = {
    getItem() { throw new Error("blocked"); },
    setItem() { throw new Error("quota"); },
    removeItem() { throw new Error("blocked"); }
  };
  const account = createAccountStorage(failing, () => "reader");
  assert.equal(account.get("notes"), null);
  assert.equal(account.set("notes", "x"), false);
  assert.equal(account.remove("notes"), false);
});

test("missing and blank user identifiers never access shared storage", () => {
  const storage = memoryStorage();
  const account = createAccountStorage(storage, () => " ");
  assert.equal(account.key("bookmarks"), null);
  assert.equal(account.get("bookmarks"), null);
  assert.equal(account.set("bookmarks", "[]"), false);
  assert.equal(storage.values.size, 0);
});
