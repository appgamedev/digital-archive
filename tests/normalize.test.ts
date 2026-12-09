import { test } from "node:test";
import assert from "node:assert/strict";
import { foldEthiopic, matches, score, searchKey } from "../lib/normalize.ts";

test("folds homophone Ethiopic families", () => {
  assert.equal(foldEthiopic("ሐ"), "ሀ");
  assert.equal(foldEthiopic("ሓ"), "ሃ"); // same vowel order preserved
  assert.equal(foldEthiopic("ፀ"), "ጸ");
  assert.equal(foldEthiopic("ዓ"), "ኣ");
});

test("ቅ and ቕ spellings match each other", () => {
  assert.equal(searchKey("ፍቕሪ"), searchKey("ፍቅሪ"));
  assert.ok(matches("ፍቅሪ", ["ፍቕሪ — Eritrean Love Music Archive"]));
});

test("transliteration variants match", () => {
  assert.equal(searchKey("Fiqri"), searchKey("Fikri"));
  assert.equal(searchKey("Tsehaytu"), searchKey("Tsehaitu"));
  assert.ok(matches("nafkot", ["Nafqot"]));
  assert.ok(matches("Teḥaytu", ["Tehaytu"]));
});

test("multi-term query requires every term", () => {
  assert.ok(matches("helen love", ["Helen Meles", "Deep Love"]));
  assert.ok(!matches("helen heartbreak", ["Helen Meles", "Deep Love"]));
});

test("scores exact above prefix above contains", () => {
  assert.ok(score("libey", "Libey") > score("lib", "Libey"));
  assert.ok(score("lib", "Libey") > score("bey", "Libey"));
  assert.equal(score("zzz", "Libey"), 0);
});

test("Ethiopic punctuation is ignored", () => {
  assert.equal(searchKey("ፍቕሪ።"), searchKey("ፍቕሪ"));
});
