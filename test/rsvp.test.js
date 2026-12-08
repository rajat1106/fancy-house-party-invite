// The RSVP endpoint against the local file store, in a throwaway folder.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

let POST, allRsvps;
before(async () => {
  delete process.env.VERCEL; delete process.env.BLOB_READ_WRITE_TOKEN; delete process.env.BLOB_STORE_ID;
  process.chdir(await mkdtemp(path.join(tmpdir(), "rsvp-")));      // the store writes .data/ under the working folder
  ({ POST } = await import("../api/rsvp.js"));
  ({ allRsvps } = await import("../lib/store.js"));
});
const send = (body) => POST(new Request("http://x/api/rsvp", { method: "POST", body: JSON.stringify(body) }));
const order = { guest: "Rahul", attending: "yes", spirit: "rum", serve: "cola", drink: "Rum & cola" };

test("two guests with the same name keep separate rows, and a guest's update replaces their own", async () => {
  assert.equal((await send({ ...order, id: "aaaaaaaa-1" })).status, 200);
  assert.equal((await send({ ...order, id: "bbbbbbbb-2", spirit: "gin" })).status, 200);
  assert.equal((await send({ ...order, id: "aaaaaaaa-1", attending: "no" })).status, 200);
  const rows = await allRsvps();
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((r) => r.spirit + "/" + r.attending).sort(), ["gin/yes", "rum/no"]);
});

test("rejects orders that make no sense or have no guest id", async () => {
  assert.equal((await send({ ...order, id: "cccccccc-3", spirit: "none", serve: "neat" })).status, 400);
  assert.equal((await send({ ...order })).status, 400);
  assert.equal((await send({ ...order, id: "../../etc" })).status, 400);
});
