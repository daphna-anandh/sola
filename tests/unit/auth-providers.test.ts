import assert from "node:assert/strict";
import { test } from "node:test";
import { parseOAuthProvider } from "../../src/lib/auth-providers.ts";

test("accepts the enabled providers", () => {
  assert.equal(parseOAuthProvider("google"), "google");
  assert.equal(parseOAuthProvider("apple"), "apple");
});

test("rejects anything else", () => {
  for (const value of ["github", "Google", " google", "", null, undefined, 42, {}]) {
    assert.equal(parseOAuthProvider(value), null);
  }
});
