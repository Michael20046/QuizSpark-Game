"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const adapter = read("connect-client.mjs");
const pageScript = read("connect-live.mjs");
const page = read("connect-live.html");
const backend = read("functions/index.js");

const clientCallableNames = [...adapter.matchAll(/call\("([A-Za-z0-9_]+)"\)/g)]
  .map(match => match[1]);
const exportedCallableNames = new Set(
  [...backend.matchAll(/exports\.([A-Za-z0-9_]+)\s*=\s*onCall\(/g)]
    .map(match => match[1])
);

assert.ok(clientCallableNames.length > 0, "Connect client should declare callable endpoints");
for (const name of clientCallableNames) {
  assert.ok(exportedCallableNames.has(name), `Connect callable is not exported by the backend: ${name}`);
}

const htmlIds = new Set([...page.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
const scriptIds = new Set([...pageScript.matchAll(/\$\("([^"]+)"\)/g)].map(match => match[1]));
for (const id of scriptIds) {
  assert.ok(htmlIds.has(id), `Connect script references a missing HTML element: #${id}`);
}

assert.match(pageScript, /initializeApp\(firebaseConfig\)/, "Connect should use the default QuizSpark Firebase app");
assert.match(pageScript, /getAuth\(app\)/, "Connect should use Auth from the shared Firebase app");

console.log(`Connect contract checks passed: ${clientCallableNames.length} callable references and ${scriptIds.size} HTML element references.`);
