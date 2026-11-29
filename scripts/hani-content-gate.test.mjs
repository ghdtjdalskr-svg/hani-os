import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(fileURLToPath(new URL("../", import.meta.url)));
const GATE_SCRIPT = path.join(REPO_ROOT, "scripts", "hani-content-gate.mjs");

function withTempWorkspace(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hani-content-gate-test-"));
  try {
    return fn(dir);
  } finally {
    const resolved = path.resolve(dir);
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
    assert.ok(path.basename(resolved).startsWith("hani-content-gate-test-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  }
}

function writeTempFile(rootDir, relPath, content) {
  const fullPath = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content);
}

function runGateCli(cwd, files) {
  const result = spawnSync(
    process.execPath,
    [GATE_SCRIPT, "--files", files.join(",")],
    { cwd, encoding: "utf8" }
  );
  assert.equal(result.error, undefined);
  const lines = result.stdout.trim().split(/\r?\n/).filter(Boolean);
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    lastLine: lines.at(-1) || "",
  };
}

test("통과: content/ 아래 유효한 JSON, 문서, 허용 이미지", () => {
  withTempWorkspace((dir) => {
    writeTempFile(
      dir,
      "content/ilbo/001.json",
      JSON.stringify({ id: "001", title: "창간호", date: "2026-11-29" }, null, 2)
    );
    writeTempFile(dir, "content/ilbo/media/cover.webp", Buffer.alloc(1024, 0x41));
    writeTempFile(dir, "content/README.md", "# 콘텐츠 폴더\n읽기 전용 정적 콘텐츠입니다.\n");

    const res = runGateCli(dir, [
      "content/ilbo/001.json",
      "content/ilbo/media/cover.webp",
      "content/README.md",
    ]);
    assert.equal(res.status, 0, res.stdout);
    assert.equal(res.lastLine, "CONTENT_GATE: PASS");
  });
});

test("실패: content/ 밖 파일이 섞인 경우", () => {
  withTempWorkspace((dir) => {
    writeTempFile(dir, "content/ilbo/001.json", JSON.stringify({ id: "001" }));
    writeTempFile(dir, "index.html", "<html></html>");

    const res = runGateCli(dir, ["content/ilbo/001.json", "index.html"]);
    assert.equal(res.status, 1);
    assert.equal(res.lastLine, "CONTENT_GATE: FAIL");
    assert.match(res.stdout, /content\/ 밖/);
  });
});

test("실패: 경로 탈출(../) 포함 시 차단", () => {
  withTempWorkspace((dir) => {
    writeTempFile(dir, "outside.json", "{}");

    const res = runGateCli(dir, ["content/../outside.json"]);
    assert.equal(res.status, 1);
    assert.equal(res.lastLine, "CONTENT_GATE: FAIL");
  });
});

test("실패: JSON 문법이 깨진 경우 및 잘못된 UTF-8", () => {
  withTempWorkspace((dir) => {
    writeTempFile(dir, "content/ilbo/broken.json", '{ "title": "unclosed" ');
    const brokenRes = runGateCli(dir, ["content/ilbo/broken.json"]);
    assert.equal(brokenRes.status, 1);
    assert.equal(brokenRes.lastLine, "CONTENT_GATE: FAIL");
    assert.match(brokenRes.stdout, /JSON 문법/);

    writeTempFile(dir, "content/ilbo/bad-utf8.json", Buffer.from([0x7b, 0xff, 0xfe, 0x7d]));
    const utf8Res = runGateCli(dir, ["content/ilbo/bad-utf8.json"]);
    assert.equal(utf8Res.status, 1);
    assert.equal(utf8Res.lastLine, "CONTENT_GATE: FAIL");
    assert.match(utf8Res.stdout, /UTF-8/);
  });
});

test("실패: 비밀정보 및 개인정보 패턴 감지", () => {
  const sbSecretSample = ["sb", "secret", "demoTokenValue1234567890"].join("_");
  const serviceRoleSample = ["service", "role"].join("_");
  const jwtSample = ["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiIxMjM0NTY3ODkwIn0", "sigPart1234567890"].join(".");
  const emailSample = ["reporter", "hani-test.example"].join("@");
  const phoneSample = ["010", "1234", "5678"].join("-");
  const protectedKeySample = ["hani", "os", "life", "v23"].join("_");

  const cases = [
    { name: "sb_secret_", value: sbSecretSample },
    { name: "service_role", value: serviceRoleSample },
    { name: "JWT", value: jwtSample },
    { name: "email", value: emailSample },
    { name: "phone", value: phoneSample },
    { name: "protected_key", value: protectedKeySample },
  ];

  for (const item of cases) {
    withTempWorkspace((dir) => {
      writeTempFile(
        dir,
        `content/reports/${item.name}.json`,
        JSON.stringify({ id: item.name, body: `sample ${item.value} text` })
      );
      const res = runGateCli(dir, [`content/reports/${item.name}.json`]);
      assert.equal(res.status, 1, `${item.name} should fail`);
      assert.equal(res.lastLine, "CONTENT_GATE: FAIL");
      assert.match(res.stdout, /비밀정보\/개인정보/);
      assert.equal(res.stdout.includes(emailSample), false, "원본 이메일이 출력되면 안 됩니다.");
      assert.equal(res.stdout.includes(phoneSample), false, "원본 전화번호가 출력되면 안 됩니다.");
      assert.equal(res.stdout.includes(jwtSample), false, "원본 JWT가 출력되면 안 됩니다.");
    });
  }
});

test("실패: 이미지 단건 상한(600KB) 및 PR 전체 용량(5MB) · 허용 확장자", () => {
  withTempWorkspace((dir) => {
    writeTempFile(dir, "content/newsroom-4cut/huge.webp", Buffer.alloc(620 * 1024, 0x42));
    const singleRes = runGateCli(dir, ["content/newsroom-4cut/huge.webp"]);
    assert.equal(singleRes.status, 1);
    assert.equal(singleRes.lastLine, "CONTENT_GATE: FAIL");
    assert.match(singleRes.stdout, /600KB/);
  });

  withTempWorkspace((dir) => {
    const files = [];
    for (let i = 0; i < 9; i += 1) {
      const rel = `content/newsroom-4cut/panel-${i}.png`;
      writeTempFile(dir, rel, Buffer.alloc(580 * 1024, 0x43));
      files.push(rel);
    }
    const totalRes = runGateCli(dir, files);
    assert.equal(totalRes.status, 1);
    assert.equal(totalRes.lastLine, "CONTENT_GATE: FAIL");
    assert.match(totalRes.stdout, /5\.00MB/);
  });

  withTempWorkspace((dir) => {
    writeTempFile(dir, "content/newsroom-4cut/anim.gif", Buffer.from("GIF89a"));
    const extRes = runGateCli(dir, ["content/newsroom-4cut/anim.gif"]);
    assert.equal(extRes.status, 1);
    assert.equal(extRes.lastLine, "CONTENT_GATE: FAIL");
    assert.match(extRes.stdout, /확장자/);
  });
});

test("규칙 파일(content-rules.json) 존재 시 필수 칸 검사 동작", () => {
  withTempWorkspace((dir) => {
    writeTempFile(
      dir,
      "content/schemas/content-rules.json",
      JSON.stringify({
        types: {
          ilbo: { required: ["id", "title", "date"] },
        },
      })
    );
    writeTempFile(
      dir,
      "content/ilbo/002.json",
      JSON.stringify({ id: "002", title: "둘째 호" })
    );

    const failRes = runGateCli(dir, ["content/ilbo/002.json"]);
    assert.equal(failRes.status, 1);
    assert.equal(failRes.lastLine, "CONTENT_GATE: FAIL");
    assert.match(failRes.stdout, /필수 칸.*date/);

    writeTempFile(
      dir,
      "content/ilbo/002.json",
      JSON.stringify({ id: "002", title: "둘째 호", date: "2026-11-29" })
    );
    const passRes = runGateCli(dir, ["content/ilbo/002.json"]);
    assert.equal(passRes.status, 0, passRes.stdout);
    assert.equal(passRes.lastLine, "CONTENT_GATE: PASS");
  });
});
