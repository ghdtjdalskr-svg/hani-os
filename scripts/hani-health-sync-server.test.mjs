import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cleanDays, handle, kstToday } from "../supabase/functions/hani-health-sync/core.js";

const NOW = Date.parse("2026-12-26T01:00:00Z");
function world() {
  const w = { now: NOW, link: null, days: new Map(), login: 200 };
  const store = {
    offer: async (_u, code, exp) => { w.link = { ...(w.link || {}), code_hash: code, exp }; },
    redeem: async (_u, code, now, key) => { if (!w.link || w.link.code_hash !== code || w.link.exp <= now) return false; w.link = { key_hash: key }; return true; },
    link: async () => w.link, linkByKey: async (_u, k) => !!w.link?.key_hash && w.link.key_hash === k,
    unlink: async () => { w.link = {}; },
    days: async (_u, dates) => [...w.days.values()].filter((d) => !dates || dates.includes(d.date)),
    save: async (_u, rows, at) => { rows.forEach((r) => w.days.set(r.date, r)); w.link.last_seen_at = at; },
    prune: async (_u, before) => { for (const k of w.days.keys()) if (k < before) w.days.delete(k); },
  };
  w.call = async (body, key, ownerId = "me") => handle(new Request("https://x.test", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: key ? { "x-hani-health-key": key } : {} }),
    { ownerId, store, now: () => w.now, owner: async () => ({ status: w.login }) });
  w.pair = async () => { const { body } = await w.call({ action: "link_start" }); return (await w.call({ action: "pair", code: body.code })).body.key; };
  return w;
}

test("a phone links once with a fresh code, sends, and HANI OS reads it", async () => {
  const w = world(), { body: { code } } = await w.call({ action: "link_start" });
  assert.match(code, /^[A-Z2-9]{10}$/);
  const first = await w.call({ action: "pair", code });
  assert.match(first.body.key, /^[0-9a-f]{64}$/);
  assert.equal((await w.call({ action: "pair", code })).status, 403, "code works once");
  assert.ok(!JSON.stringify(w.link).includes(first.body.key), "only the hash is stored");
  const push = await w.call({ action: "push", days: [{ date: "2026-12-25", steps: 7000, weight: 70.25, fat: 21.4 }] }, first.body.key);
  assert.deepEqual(push, { status: 200, body: { ok: true, saved: 1 } });
  const list = (await w.call({ action: "list" })).body;
  assert.deepEqual([list.linked, list.today, list.days], [true, "2026-12-26", [{ date: "2026-12-25", steps: 7000, weight: 70.25, fat: 21.4, km: null, strength: false }]]);
});

test("an old code is refused", async () => {
  const w = world(), { body: { code } } = await w.call({ action: "link_start" });
  w.now += 11 * 60_000;
  assert.equal((await w.call({ action: "pair", code })).status, 403);
});

test("no key, a wrong key and a cut-off key cannot send", async () => {
  const w = world(), key = await w.pair(), body = { action: "push", days: [{ date: "2026-12-25", steps: 1 }] };
  assert.equal((await w.call(body)).status, 401);
  assert.equal((await w.call(body, "0".repeat(64))).status, 401);
  await w.call({ action: "unlink" });
  assert.equal((await w.call(body, key)).status, 401);
  assert.equal(w.days.size, 0);
});

test("the phone key cannot read or link; that needs the owner's login", async () => {
  const w = world(), key = await w.pair();
  for (const [login, status] of [[401, 401], [403, 403]]) {
    w.login = login;
    for (const action of ["list", "link_start", "unlink"]) assert.equal((await w.call({ action }, key)).status, status);
  }
  assert.ok(w.link.key_hash, "still linked");
});

test("a value the phone leaves out keeps the earlier one", async () => {
  const w = world(), key = await w.pair();
  await w.call({ action: "push", days: [{ date: "2026-12-25", weight: 70, fat: 21 }] }, key);
  await w.call({ action: "push", days: [{ date: "2026-12-25", steps: 5000 }] }, key);
  assert.deepEqual(w.days.get("2026-12-25"), { date: "2026-12-25", steps: 5000, weight: 70, fat: 21, km: null, strength: null });
  await w.call({ action: "push", days: [{ date: "2026-12-25", km: 4.256, strength: true }] }, key);
  await w.call({ action: "push", days: [{ date: "2026-12-25", steps: 5100 }] }, key); // the older app sends no distance
  assert.deepEqual((await w.call({ action: "list" })).body.days, [{ date: "2026-12-25", steps: 5100, weight: 70, fat: 21, km: 4.26, strength: true }]);
});

test("odd numbers and dates refuse the whole batch", () => {
  const ok = { date: "2026-12-25", steps: 100 };
  assert.equal(cleanDays([ok], NOW).length, 1);
  for (const bad of [[], null, [ok, ok], [{ date: "2026-12-27", steps: 1 }], [{ date: "2026-02-30", steps: 1 }], [{ date: "2026-10-01", steps: 1 }],
    [{ date: "2026-12-25", steps: 100001 }], [{ date: "2026-12-25", steps: "7000" }], [{ date: "2026-12-25", weight: 700 }], [{ date: "2026-12-25", fat: 0 }], [{ date: "2026-12-25", km: 201 }], [{ date: "2026-12-25", km: "4" }], [{ date: "2026-12-25", strength: "yes" }], [{ date: "2026-12-25", strength: false }],
    Array.from({ length: 15 }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, "0")}`, steps: 1 }))]) assert.equal(cleanDays(bad, NOW), null);
});

test("days follow Korean time, old rows go, bad requests and a missing owner are refused", async () => {
  assert.equal(kstToday(Date.parse("2026-12-25T15:00:00Z")), "2026-12-26");
  const w = world(), key = await w.pair();
  w.days.set("2026-10-01", { date: "2026-10-01", steps: 1, weight: null, fat: null });
  await w.call({ action: "push", days: [{ date: "2026-12-25", steps: 1 }] }, key);
  assert.deepEqual([...w.days.keys()], ["2026-12-25"]);
  assert.equal((await w.call("{")).status, 400);
  assert.equal((await w.call({ action: "drop" })).status, 400);
  assert.equal((await w.call("x".repeat(9000))).status, 413);
  assert.equal((await w.call({ action: "list" }, "", "")).status, 503);
});

test("tables stay closed to apps, and logs carry no numbers or keys", () => {
  const sql = fs.readFileSync(new URL("../docs/sql/2026-12-26-hani-health.sql", import.meta.url), "utf8"), index = fs.readFileSync(new URL("../supabase/functions/hani-health-sync/index.ts", import.meta.url), "utf8");
  assert.equal((sql.match(/enable row level security/g) || []).length, 2);
  assert.match(sql, /revoke all on [^;]+from public, anon, authenticated;/);
  assert.doesNotMatch(sql, /create policy|to anon|to authenticated/);
  assert.equal((index.match(/console\./g) || []).length, 1);
});
