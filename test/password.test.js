import test from "node:test";
import assert from "node:assert/strict";
import { analyzePassword, findSequences, generatePassphrase, humanTime, WORDS } from "../lib/password.js";

test("common passwords score zero", () => {
  assert.equal(analyzePassword("password").score, 0);
  assert.equal(analyzePassword("P@ssw0rd").score, 0);
});

test("long random passphrase scores high", () => {
  const r = analyzePassword("marble-orbit-canyon-velvet-lantern");
  assert.ok(r.score >= 3, `score ${r.score}`);
  assert.ok(r.policy.every((p) => p.pass));
});

test("detects keyboard and alphabet runs", () => {
  assert.ok(findSequences("xxqwertyxx").includes("qwerty"));
  assert.ok(findSequences("zz4321").includes("4321"));
});

test("flags user details", () => {
  const r = analyzePassword("NovaBank-river-2024", { userInputs: ["novabank"] });
  assert.ok(r.findings.some((f) => f.message.includes("relates to you")));
});

test("passphrase generator uses the 256-word list", () => {
  assert.equal(WORDS.length, 256);
  assert.equal(new Set(WORDS).size, 256);
  assert.equal(generatePassphrase(6).split("-").length, 6);
});

test("humanTime", () => {
  assert.equal(humanTime(0.2), "instantly");
  assert.equal(humanTime(7200), "2 hours");
  assert.equal(humanTime(1e30), "centuries");
});
