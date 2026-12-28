import assert from "node:assert/strict";
import { test } from "node:test";

const wrong: number = "not a number";

void test("a failing test", () => {
  assert.equal(wrong, 1);
});
