#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MAX_IMAGE_BYTES = 600 * 1024;
export const MAX_TOTAL_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_EXTENSIONS = new Set([".webp", ".png", ".jpg"]);
export const ALLOWED_TEXT_EXTENSIONS = new Set([".json", ".md"]);
export const RULES_RELATIVE_PATH = "content/schemas/content-rules.json";

const PROTECTED_STORAGE_KEY = ["hani", "os", "life", "v23"].join("_");
const SB_SECRET_PREFIX = ["sb", "secret", ""].join("_");
const SERVICE_ROLE_KEYWORD = ["service", "role"].join("_");

const SECRET_AND_PII_PATTERNS = [
  { id: "sb_secret", label: `${SB_SECRET_PREFIX} 패턴`, pattern: new RegExp(SB_SECRET_PREFIX, "i") },
  { id: "service_role", label: `${SERVICE_ROLE_KEYWORD} 패턴`, pattern: new RegExp(SERVICE_ROLE_KEYWORD, "i") },
  {
    id: "jwt",
    label: "JWT 형식(eyJ...)",
    pattern: /\beyJ[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]{8,}){1,2}(?![A-Za-z0-9_-])|\beyJ[A-Za-z0-9+/=_-]{24,}/,
  },
  { id: "email", label: "이메일 주소", pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ },
  {
    id: "kr_phone",
    label: "한국 휴대폰 번호",
    pattern: /(?:\+82[-.\s]?|(?<!\d)0)1[016789][-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)/,
  },
  { id: "protected_storage_key", label: "보호된 저장소 키", pattern: new RegExp(PROTECTED_STORAGE_KEY, "i") },
];

const utf8Decoder = new TextDecoder("utf-8", { fatal: true });

function normalizePath(value) {
  return path.posix.normalize(String(value || "").replaceAll("\\", "/").replace(/^\.\//, ""));
}

function isInsideContent(filePath) {
  if (!filePath || filePath.startsWith("/") || filePath === "..") return false;
  if (!filePath.startsWith("content/") || filePath.length <= "content/".length) return false;
  const segments = filePath.split("/");
  return !segments.includes("..") && !segments.includes(".");
}

function formatSizeKB(bytes) {
  return `${(bytes / 1024).toFixed(1)}KB`;
}

function formatSizeMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)}MB`;
}

export function parseArgs(argv) {
  const result = { base: "", head: "", files: null, root: "" };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--base" && i + 1 < argv.length) {
      result.base = argv[++i];
    } else if (arg.startsWith("--base=")) {
      result.base = arg.slice("--base=".length);
    } else if (arg === "--head" && i + 1 < argv.length) {
      result.head = argv[++i];
    } else if (arg.startsWith("--head=")) {
      result.head = arg.slice("--head=".length);
    } else if (arg === "--files" && i + 1 < argv.length) {
      result.files = argv[++i];
    } else if (arg.startsWith("--files=")) {
      result.files = arg.slice("--files=".length);
    } else if (arg === "--root" && i + 1 < argv.length) {
      result.root = argv[++i];
    } else if (arg.startsWith("--root=")) {
      result.root = arg.slice("--root=".length);
    } else {
      throw new Error(`알 수 없는 옵션입니다: ${arg}`);
    }
  }
  return result;
}

function listChangedFilesFromGit(rootDir, base, head) {
  const raw = execFileSync("git", ["diff", "--no-renames", "--name-status", "-z", base, head], {
    cwd: rootDir,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  const parts = raw.split("\0");
  if (parts.pop() !== "" || parts.length % 2 !== 0) {
    throw new Error("git diff 출력 형식이 올바르지 않습니다.");
  }
  const entries = [];
  for (let i = 0; i < parts.length; i += 2) {
    entries.push({ status: parts[i], path: normalizePath(parts[i + 1]) });
  }
  return entries;
}

function readGitBlob(rootDir, ref, filePath) {
  return execFileSync("git", ["show", `${ref}:${filePath}`], {
    cwd: rootDir,
    encoding: null,
    maxBuffer: 32 * 1024 * 1024,
  });
}

function hasGitBlob(rootDir, ref, filePath) {
  try {
    execFileSync("git", ["cat-file", "-e", `${ref}:${filePath}`], {
      cwd: rootDir,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function resolveRequiredFields(rulesDoc, filePath) {
  if (!rulesDoc || typeof rulesDoc !== "object" || Array.isArray(rulesDoc)) return null;
  const relSub = filePath.slice("content/".length);
  const parts = relSub.split("/");
  const category = parts[0];
  if (category === "schemas") return null;

  const isIndex = parts.length === 2 && parts[1] === "index.json";
  const rulesRoot =
    rulesDoc.types && typeof rulesDoc.types === "object" && !Array.isArray(rulesDoc.types)
      ? rulesDoc.types
      : rulesDoc.rules && typeof rulesDoc.rules === "object" && !Array.isArray(rulesDoc.rules)
        ? rulesDoc.rules
        : rulesDoc;

  const rule = rulesRoot[relSub] ?? rulesRoot[filePath] ?? rulesRoot[category];
  if (!rule) return null;
  if (Array.isArray(rule)) return rule;
  if (typeof rule !== "object") return null;

  if (isIndex) {
    const fields = rule.index?.required ?? rule.indexRequired ?? rule.required ?? rule.requiredFields ?? null;
    return Array.isArray(fields) ? fields : null;
  }
  const fields = rule.item?.required ?? rule.itemRequired ?? rule.required ?? rule.requiredFields ?? null;
  return Array.isArray(fields) ? fields : null;
}

function validateRequiredFields(parsed, requiredFields, filePath) {
  const errors = [];
  const checkObject = (obj, label) => {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      errors.push(`[JSON 규칙] ${filePath}${label}: 객체 형식이 아닙니다.`);
      return;
    }
    const missing = requiredFields.filter(
      (field) => !Object.hasOwn(obj, field) || obj[field] === undefined || obj[field] === null || obj[field] === ""
    );
    if (missing.length > 0) {
      errors.push(`[JSON 규칙] ${filePath}${label}: 필수 칸이 비어 있거나 없습니다 (${missing.join(", ")}).`);
    }
  };

  if (Array.isArray(parsed)) {
    parsed.forEach((item, index) => checkObject(item, `[${index}]`));
  } else {
    checkObject(parsed, "");
  }
  return errors;
}

function scanSecretsAndPii(text, filePath) {
  const hits = [];
  for (const rule of SECRET_AND_PII_PATTERNS) {
    if (rule.pattern.test(text)) {
      hits.push(`[비밀정보/개인정보] ${filePath}: ${rule.label} 감지`);
    }
  }
  return hits;
}

export function runContentGate(options = {}) {
  const rootDir = path.resolve(options.root || process.cwd());
  const errors = [];
  let entries = [];
  let mode = "";

  if (options.files !== null && options.files !== undefined) {
    if (options.base || options.head) {
      return {
        ok: false,
        lines: [
          "[HANI 콘텐츠 게이트] 인자 오류: --files 옵션은 --base/--head와 함께 사용할 수 없습니다.",
          "CONTENT_GATE: FAIL",
        ],
      };
    }
    mode = "files";
    const rawList = String(options.files)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    entries = rawList.map((rawItem) => {
      const normalized = path.isAbsolute(rawItem)
        ? normalizePath(path.relative(rootDir, rawItem))
        : normalizePath(rawItem);
      return { status: "M", path: normalized };
    });
  } else if (options.base && options.head) {
    mode = "git";
    entries = listChangedFilesFromGit(rootDir, options.base, options.head);
  } else {
    return {
      ok: false,
      lines: [
        "[HANI 콘텐츠 게이트] 사용법 오류: --base <ref> --head <ref> 또는 --files a,b,c 를 지정하세요.",
        "CONTENT_GATE: FAIL",
      ],
    };
  }

  if (entries.length === 0) {
    return {
      ok: false,
      lines: [
        "[HANI 콘텐츠 게이트] 검사할 변경 파일이 없습니다.",
        "CONTENT_GATE: FAIL",
      ],
    };
  }

  let rulesDoc = null;
  let rulesPresent = false;
  try {
    if (mode === "git") {
      if (hasGitBlob(rootDir, options.head, RULES_RELATIVE_PATH)) {
        rulesPresent = true;
        const rulesBytes = readGitBlob(rootDir, options.head, RULES_RELATIVE_PATH);
        rulesDoc = JSON.parse(utf8Decoder.decode(rulesBytes));
      }
    } else {
      const rulesDiskPath = path.resolve(rootDir, RULES_RELATIVE_PATH);
      if (fs.existsSync(rulesDiskPath)) {
        rulesPresent = true;
        const rulesBytes = fs.readFileSync(rulesDiskPath);
        rulesDoc = JSON.parse(utf8Decoder.decode(rulesBytes));
      }
    }
    if (rulesPresent && (!rulesDoc || typeof rulesDoc !== "object" || Array.isArray(rulesDoc))) {
      throw new Error("루트 JSON 객체여야 합니다.");
    }
  } catch (err) {
    rulesDoc = null;
    errors.push(`[규칙 파일] ${RULES_RELATIVE_PATH} 해석 실패: ${err.message}`);
  }

  let jsonCount = 0;
  let imageCount = 0;
  let totalImageBytes = 0;
  let textCount = 0;

  for (const entry of entries) {
    const filePath = entry.path;

    if (!isInsideContent(filePath)) {
      errors.push(`[경로] content/ 밖 파일이 포함되어 있습니다: ${filePath}`);
      continue;
    }

    if (entry.status === "D") {
      continue;
    }

    let bytes;
    try {
      if (mode === "git") {
        bytes = readGitBlob(rootDir, options.head, filePath);
      } else {
        const diskPath = path.resolve(rootDir, filePath);
        if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) {
          errors.push(`[파일] 파일을 찾을 수 없습니다: ${filePath}`);
          continue;
        }
        bytes = fs.readFileSync(diskPath);
      }
    } catch (err) {
      errors.push(`[파일] ${filePath} 읽기 실패: ${err.message}`);
      continue;
    }

    const ext = path.posix.extname(filePath).toLowerCase();

    if (ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      imageCount += 1;
      totalImageBytes += bytes.length;
      if (bytes.length > MAX_IMAGE_BYTES) {
        errors.push(`[이미지 용량] ${filePath}: ${formatSizeKB(bytes.length)}로 1장 상한(600KB)을 넘었습니다.`);
      }
      continue;
    }

    if (!ALLOWED_TEXT_EXTENSIONS.has(ext)) {
      errors.push(`[확장자] 허용되지 않은 파일 형식입니다: ${filePath} (허용: .json, .md, .webp, .png, .jpg)`);
      continue;
    }

    textCount += 1;
    let text;
    try {
      text = utf8Decoder.decode(bytes);
    } catch {
      errors.push(`[인코딩] ${filePath}: 올바른 UTF-8 파일이 아닙니다.`);
      continue;
    }

    if (ext === ".json") {
      jsonCount += 1;
      let parsed;
      let jsonValid = false;
      try {
        parsed = JSON.parse(text);
        jsonValid = true;
      } catch (err) {
        errors.push(`[JSON 문법] ${filePath}: ${err.message}`);
      }

      if (jsonValid && rulesDoc) {
        const requiredFields = resolveRequiredFields(rulesDoc, filePath);
        if (requiredFields && requiredFields.length > 0) {
          errors.push(...validateRequiredFields(parsed, requiredFields, filePath));
        }
      }
    }

    errors.push(...scanSecretsAndPii(text, filePath));
  }

  if (totalImageBytes > MAX_TOTAL_IMAGE_BYTES) {
    errors.push(
      `[이미지 총량] PR 전체 추가 이미지 용량(${formatSizeMB(totalImageBytes)})이 상한(5.00MB)을 넘었습니다.`
    );
  }

  const lines = [
    `[HANI 콘텐츠 게이트] 검사 파일 ${entries.length}건 (JSON ${jsonCount}건, 이미지 ${imageCount}건, 기타 문서 ${textCount - jsonCount}건)`,
  ];

  if (errors.length === 0) {
    lines.push("- 경로 검사: 모두 content/ 하위 경로입니다.");
    lines.push(
      rulesPresent
        ? `- JSON 검사: ${jsonCount}건 UTF-8·문법 및 content-rules.json 필수 칸 규칙 통과`
        : `- JSON 검사: ${jsonCount}건 UTF-8·문법 통과 (규칙 파일 없음, 문법만 검사)`
    );
    lines.push(`- 이미지 검사: ${imageCount}건 통과 (합계 ${formatSizeKB(totalImageBytes)} / 상한 5.00MB)`);
    lines.push("- 비밀정보·개인정보 검사: 검출 없음");
    lines.push("CONTENT_GATE: PASS");
    return { ok: true, lines };
  }

  lines.push(`- 실패 사유 ${errors.length}건:`);
  errors.forEach((err, index) => {
    lines.push(`  ${index + 1}. ${err}`);
  });
  lines.push("CONTENT_GATE: FAIL");
  return { ok: false, lines };
}

function main() {
  try {
    const parsed = parseArgs(process.argv.slice(2));
    const result = runContentGate(parsed);
    process.stdout.write(`${result.lines.join("\n")}\n`);
    if (!result.ok) {
      process.exitCode = 1;
    }
  } catch (err) {
    process.stdout.write(`[HANI 콘텐츠 게이트] 실행 오류: ${err.message}\nCONTENT_GATE: FAIL\n`);
    process.exitCode = 1;
  }
}

const isEntrypoint =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
  main();
}
