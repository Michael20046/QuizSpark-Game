"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { hasRecentAuthentication } = require("./account-deletion-policy");

test("accepts authentication exactly now", () => {
  assert.equal(hasRecentAuthentication(1_800_000_000, 1_800_000_000), true);
});

test("accepts authentication at the five-minute boundary", () => {
  assert.equal(hasRecentAuthentication(1_800_000_000, 1_800_000_300), true);
});

test("rejects authentication older than five minutes", () => {
  assert.equal(hasRecentAuthentication(1_800_000_000, 1_800_000_301), false);
});

test("rejects future authentication timestamps", () => {
  assert.equal(hasRecentAuthentication(1_800_000_010, 1_800_000_000), false);
});

test("rejects missing, malformed and non-positive timestamps", () => {
  for (const value of [undefined, null, "", "not-a-time", 0, -1]) {
    assert.equal(hasRecentAuthentication(value, 1_800_000_000), false);
  }
});

test("rejects invalid clock and policy inputs", () => {
  assert.equal(hasRecentAuthentication(1_800_000_000, NaN), false);
  assert.equal(hasRecentAuthentication(1_800_000_000, 1_800_000_010, -1), false);
});
