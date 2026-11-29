import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const LOADER_PATH = new URL("../hani-content-loader.js", import.meta.url);
const LOADER_SOURCE = fs.readFileSync(LOADER_PATH, "utf8");
const plain = value => JSON.parse(JSON.stringify(value));

function createLoader(fetchImpl) {
  const warnings = [];
  const context = vm.createContext({
    fetch: fetchImpl,
    console: {
      warn: (...args) => warnings.push(args.map(String).join(" "))
    }
  });
  vm.runInContext(LOADER_SOURCE, context, { filename: "hani-content-loader.js" });
  return {
    loader: context.HaniContentLoader,
    warnings
  };
}

test("exposes frozen HaniContentLoader API with HANI_CONTENT_BASE", () => {
  const { loader } = createLoader(async () => {
    throw new Error("unexpected fetch");
  });
  assert.ok(loader);
  assert.equal(Object.isFrozen(loader), true);
  assert.equal(loader.HANI_CONTENT_BASE, "./content/");
  assert.equal(typeof loader.fetchJson, "function");
  assert.equal(typeof loader.partitionValid, "function");
});

test("fetchJson succeeds from content base with no-store and omit options", async () => {
  const calls = [];
  const { loader } = createLoader(async (url, init) => {
    calls.push({ url, init: plain(init) });
    return {
      ok: true,
      status: 200,
      json: async () => ({ updatedAt: "2026-11-29", members: ["a"] })
    };
  });

  const result = await loader.fetchJson("status/ai-team-status.json", {
    fallbackUrl: "./assets/data/ai-team-status.json"
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "./content/status/ai-team-status.json");
  assert.deepStrictEqual(calls[0].init, {
    cache: "no-store",
    credentials: "omit"
  });
  assert.deepStrictEqual(plain(result), {
    data: { updatedAt: "2026-11-29", members: ["a"] },
    source: "content"
  });
});

test("fetchJson falls back when content returns 404", async () => {
  const calls = [];
  const { loader } = createLoader(async (url, init) => {
    calls.push({ url, init: plain(init) });
    if (url === "./content/releases/history-v1.json") {
      return { ok: false, status: 404, json: async () => ({}) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ schema: 1, entries: [{ id: "v2.9.331" }] })
    };
  });

  const result = await loader.fetchJson("releases/history-v1.json", {
    fallbackUrl: "./assets/data/hani-history-releases-v1.json"
  });

  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "./content/releases/history-v1.json");
  assert.equal(calls[1].url, "./assets/data/hani-history-releases-v1.json");
  assert.deepStrictEqual(calls[0].init, { cache: "no-store", credentials: "omit" });
  assert.deepStrictEqual(calls[1].init, { cache: "no-store", credentials: "omit" });
  assert.deepStrictEqual(plain(result), {
    data: { schema: 1, entries: [{ id: "v2.9.331" }] },
    source: "fallback"
  });
});

test("fetchJson throws when both content and fallback fail", async () => {
  const { loader } = createLoader(async url => {
    if (url.startsWith("./content/")) {
      return { ok: false, status: 404, json: async () => ({}) };
    }
    return { ok: false, status: 500, json: async () => ({}) };
  });

  await assert.rejects(
    () => loader.fetchJson("status/ai-team-status.json", {
      fallbackUrl: "./assets/data/ai-team-status.json"
    }),
    /500/
  );

  const { loader: jsonErrorLoader } = createLoader(async url => {
    if (url.startsWith("./content/")) {
      throw new TypeError("network failure");
    }
    return {
      ok: true,
      status: 200,
      json: async () => {
        throw new SyntaxError("Unexpected token");
      }
    };
  });

  await assert.rejects(
    () => jsonErrorLoader.fetchJson("status/ai-team-status.json", {
      fallbackUrl: "./assets/data/ai-team-status.json"
    }),
    /Unexpected token/
  );
});

test("fetchJson falls back when validate fails and throws if fallback also fails validate", async () => {
  const { loader } = createLoader(async url => {
    if (url === "./content/reports/index.json") {
      return { ok: true, status: 200, json: async () => ({ catalog_version: 0, reports: [] }) };
    }
    return { ok: true, status: 200, json: async () => ({ catalog_version: 9, reports: [{ id: "r1" }] }) };
  });

  const validate = data => Boolean(data && Number.isInteger(data.catalog_version) && data.catalog_version >= 1);
  const result = await loader.fetchJson("reports/index.json", {
    fallbackUrl: "./assets/data/reports-fallback.json",
    validate
  });

  assert.deepStrictEqual(plain(result), {
    data: { catalog_version: 9, reports: [{ id: "r1" }] },
    source: "fallback"
  });

  await assert.rejects(
    () => loader.fetchJson("reports/index.json", {
      fallbackUrl: "./assets/data/reports-fallback.json",
      validate: () => false
    }),
    /validation failed/i
  );
});

test("partitionValid quarantines invalid items per item and emits one-line console.warn", () => {
  const { loader, warnings } = createLoader(async () => ({}));
  const items = [
    { id: "ok-1", valid: true },
    { id: "bad-1", valid: false },
    { id: "ok-2", valid: true }
  ];

  const partitioned = loader.partitionValid(items, item => Boolean(item && item.valid), "status");

  assert.deepStrictEqual(plain(partitioned.valid), [
    { id: "ok-1", valid: true },
    { id: "ok-2", valid: true }
  ]);
  assert.equal(partitioned.quarantined.length, 1);
  assert.equal(partitioned.quarantined[0].index, 1);
  assert.equal(partitioned.quarantined[0].id, "bad-1");
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].includes("\n"), false);
  assert.match(warnings[0], /quarantined 1 status item/);

  const thrownPartition = loader.partitionValid(
    [{ id: "a" }, null, { id: "b" }],
    item => item.id.length > 0,
    "releases"
  );
  assert.deepStrictEqual(plain(thrownPartition.valid), [{ id: "a" }, { id: "b" }]);
  assert.equal(thrownPartition.quarantined.length, 1);
  assert.equal(thrownPartition.quarantined[0].index, 1);
  assert.equal(warnings.length, 2);
});

test("fetchJson rejects forbidden paths before invoking fetch", async () => {
  const calls = [];
  const { loader } = createLoader(async url => {
    calls.push(url);
    return { ok: true, status: 200, json: async () => ({}) };
  });

  for (const badPath of ["../x", "a/../x", "https://x", "http://x/a.json", "//x", "/x", "", "a?b=1", "a b.json"]) {
    await assert.rejects(
      () => loader.fetchJson(badPath, { fallbackUrl: "./assets/fallback.json" })
    );
  }
  assert.equal(calls.length, 0);
});

test("source satisfies static safety constraints and LF line endings", () => {
  assert.equal(LOADER_SOURCE.includes("\r"), false);
  assert.equal(LOADER_SOURCE.includes("localStorage"), false);
  assert.equal(LOADER_SOURCE.includes("sessionStorage"), false);
  assert.equal(LOADER_SOURCE.includes("indexedDB"), false);
  assert.equal(LOADER_SOURCE.includes("setInterval"), false);
  assert.equal(LOADER_SOURCE.includes("fetch(" + '"'), false);
  assert.equal(LOADER_SOURCE.includes("fetch(" + "'"), false);
  assert.equal(/\b(?:document|window)\b/.test(LOADER_SOURCE), false);
});
