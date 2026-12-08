// The Google Sheet script (google-sheet/Code.gs) against a small in-memory fake of Sheets, Mail and Lock.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function fakeGoogle() {
  const sheets = {}, mails = [];
  const sheet = (name) => {
    const rows = [];
    return {
      name, rows, frozen: 0,
      appendRow: (r) => rows.push(r.slice()),
      setFrozenRows(n) { this.frozen = n; },
      getDataRange: () => ({ getValues: () => rows.map((r) => r.slice()) }),
      getRange: (row, col, nr, nc) => ({ setValues: (vals) => { for (let i = 0; i < nr; i++) { rows[row - 1 + i] = rows[row - 1 + i] || []; for (let j = 0; j < nc; j++) rows[row - 1 + i][col - 1 + j] = vals[i][j]; } } }),
    };
  };
  const book = {
    getSheetByName: (n) => sheets[n] || null,
    insertSheet: (n) => (sheets[n] = sheet(n)),
    getUrl: () => "https://docs.google.com/spreadsheets/d/fake",
  };
  const ctx = {
    SpreadsheetApp: { getActive: () => book },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    MailApp: { sendEmail: (to, subject, body) => mails.push({ to, subject, body }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => "host@example.com" }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (s) => ({ text: s, setMimeType() { return this; } }) },
  };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL("../google-sheet/Code.gs", import.meta.url), "utf8"), ctx);
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
  return { post, sheets, mails };
}
const anna = { id: "aaaaaaaa-1", guest: "Anna", attending: "yes", spirit: "whiskey", serve: "cola", drink: "Whiskey & cola", song: "" };

test("each guest gets one row; an update replaces it; two guests with the same name stay separate", () => {
  const g = fakeGoogle();
  assert.deepEqual(g.post(anna), { ok: true });
  assert.deepEqual(g.post({ ...anna, id: "bbbbbbbb-2", spirit: "gin", serve: "tonic", drink: "Gin & tonic" }), { ok: true });
  assert.deepEqual(g.post({ ...anna, attending: "no" }), { ok: true });
  const rows = g.sheets.RSVPs.rows;
  assert.equal(rows[0][1], "Guest");
  assert.equal(rows.length, 3);                                    // header + two Annas
  assert.deepEqual(rows.slice(1).map((r) => r[2] + "/" + r[4]), ["no/whiskey", "yes/gin"]);
  assert.ok(g.sheets["Shopping list"].rows.some((r) => r[0] === "Ice"));
});

test("emails the host for news, not for every song tweak", () => {
  const g = fakeGoogle();
  g.post(anna);
  g.post({ ...anna, song: "Mr. Brightside" });
  g.post({ ...anna, attending: "no" });
  assert.deepEqual(g.mails.map((m) => m.subject), ["🍸 Anna is coming", "😢 Anna can't make it (changed their answer)"]);
  assert.equal(g.mails[0].to, "host@example.com");
});

test("rejects nonsense and keeps sheet formulas out of guest text", () => {
  const g = fakeGoogle();
  assert.deepEqual(g.post({ ...anna, id: "nope" }), { error: "Bad answer" });
  assert.deepEqual(g.post({ ...anna, spirit: "none", serve: "neat" }), { error: "Bad answer" });
  assert.deepEqual(g.post({ ...anna, guest: "=HYPERLINK(\"x\")" }), { ok: true });
  assert.equal(g.sheets.RSVPs.rows[1][1], "'=HYPERLINK(\"x\")");
});
