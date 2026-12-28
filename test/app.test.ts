import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

import { createApp } from "../src/app.ts";

const app = createApp();
let base = "";

before(async () => {
  app.listen(0, "127.0.0.1");
  await once(app, "listening");
  base = `http://127.0.0.1:${String((app.address() as AddressInfo).port)}`;
});

after(() => {
  app.close();
});

void test("GET /health answers ok", async () => {
  const response = await fetch(`${base}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

void test("another path or method is not found", async () => {
  assert.equal((await fetch(`${base}/other`)).status, 404);
  assert.equal((await fetch(`${base}/health`, { method: "POST" })).status, 404);
});
