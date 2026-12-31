import assert from "node:assert";
import { dict } from "../js/i18n.js";
import { makeSmoother } from "../js/sounds.js";
import { readFileSync } from "node:fs";
assert.deepEqual(Object.keys(dict.en).sort(), Object.keys(dict.ar).sort());
for (const [, k] of readFileSync("index.html", "utf8").matchAll(
  /data-i18n="(\w+)"/g,
))
  assert(dict.en[k], k);
const s = makeSmoother(),
  bell = [{ categoryName: "Doorbell", score: 0.8 }];
assert.equal(s(bell), "doorbell");
assert.equal(makeSmoother()([{ categoryName: "Knock", score: 0.3 }]), "knock");
assert.equal(makeSmoother()([{ categoryName: "Doorbell", score: 0.1 }]), null);
console.log("all checks passed");
