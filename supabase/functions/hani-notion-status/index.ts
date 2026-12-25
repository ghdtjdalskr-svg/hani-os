// Owner-only read-only Notion status bridge.
// Notion API secret and data source IDs stay strictly in server environment variables.
// Zero Supabase DB reads/writes, zero service_role usage.
import { createClient } from "npm:@supabase/supabase-js@2";

type Json = Record<string, unknown>;

const NOTION_API_VERSION = "2026-03-11"; // 공식 문서(11/30) 예시 버전 고정
const NOTION_TIMEOUT_MS = 9_000;
const MAX_REQUEST_BYTES = 1024;
const DEV_BOARD_PAGE_SIZE = 100;
const DEV_BOARD_MAX_PAGES = 10;
const RELEASE_LOG_PAGE_SIZE = 30; // 1페이지만 조회 (전체 개수 미집계)
const MAX_VISIBLE_ITEMS = 3;
const MAX_TEXT_LEN = 120;
const MAX_BADGE_LEN = 24;
const ALLOWED_NOTION_HOSTS = new Set(["www.notion.so", "notion.so", "app.notion.com"]);

const DEV_BOARD_FILTER_PROPS = ["제목", "상태", "담당", "대표님 할 일", "갱신일"];
const RELEASE_LOG_FILTER_PROPS = ["내용", "버전", "반영일"];
// 📮 하니 우체통 (읽기 전용). 처리 여부는 앱이 기억하고 노션은 바꾸지 않는다.
const MAILBOX_FILTER_PROPS = ["이름", "종류", "가격", "링크", "날짜", "메모", "보낸 사람", "상태"];
const MAILBOX_PAGE_SIZE = 50;
const MAILBOX_KINDS = new Set(["위시", "책", "영화", "드라마", "할 일", "운동", "체중", "맛집", "공부"]);
const MAILBOX_FROM = new Set(["하루", "민지", "회장님"]);
const MAILBOX_MEMO_LEN = 300;
const MAILBOX_LINK_LEN = 500;
// 날짜를 안 적은 줄은 넣은 날(한국 시간)을 써요. UTC로 자르면 아침 9시 전 기록이 전날로 가요.
const kstDay = (iso: unknown): string => {
  const ms = Date.parse(String(iso ?? ""));
  return Number.isFinite(ms) ? new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10) : "";
};

// 담당 표기 매핑 (요구사항 기준)
const OWNER_LABEL_MAP: Record<string, string> = {
  Claude: "서윤",
  Codex: "도연",
  Gemini: "세린",
  "대표님": "회장님",
};

function env(name: string, fallback = "") {
  return (Deno.env.get(name) || fallback).trim();
}

function firstKeyFromJson(name: string) {
  try {
    return String(Object.values(JSON.parse(env(name) || "{}"))[0] || "");
  } catch {
    return "";
  }
}

function publishableKey() {
  return env("SUPABASE_ANON_KEY") || env("SUPABASE_PUBLISHABLE_KEY") || firstKeyFromJson("SUPABASE_PUBLISHABLE_KEYS");
}

function cors(req: Request) {
  let origin = "https://ghdtjdalskr-svg.github.io";
  try {
    origin = new URL(env("HANI_APP_ORIGIN", origin)).origin;
  } catch {
    /* default origin */
  }
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(req: Request, body: Json, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...cors(req),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function clipText(value: unknown, maxLen: number): string {
  const clean = String(value ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

function safeNotionUrl(raw: unknown): string {
  try {
    const u = new URL(String(raw ?? "").trim());
    if (u.protocol !== "https:") return "";
    if (!ALLOWED_NOTION_HOSTS.has(u.hostname)) return "";
    if (u.username || u.password) return "";
    return u.href;
  } catch {
    return "";
  }
}

function plainTextProp(prop: any): string {
  if (!prop || typeof prop !== "object") return "";
  if (prop.type === "title" && Array.isArray(prop.title)) {
    return prop.title.map((t: any) => String(t?.plain_text || "")).join("").trim();
  }
  if (prop.type === "rich_text" && Array.isArray(prop.rich_text)) {
    return prop.rich_text.map((t: any) => String(t?.plain_text || "")).join("").trim();
  }
  if (prop.type === "select" && prop.select) {
    return String(prop.select.name || "").trim();
  }
  if (prop.type === "status" && prop.status) {
    return String(prop.status.name || "").trim();
  }
  return "";
}

function numberProp(prop: any): number | null {
  const n = prop?.type === "number" ? prop.number : null;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 && n < 1e12 ? Math.round(n) : null;
}

function safeWebUrl(raw: unknown): string {
  try {
    const text = String(raw ?? "").trim();
    if (!text || text.length > MAILBOX_LINK_LEN) return "";
    const u = new URL(text);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    if (u.username || u.password) return "";
    return u.href;
  } catch {
    return "";
  }
}

function urlProp(prop: any): string {
  return prop?.type === "url" ? safeWebUrl(prop.url) : "";
}

function dateProp(prop: any): string {
  return prop?.type === "date" ? String(prop?.date?.start || "").trim() : "";
}

function dateSortValue(iso: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

// "2.9.100" vs "2.9.99"를 숫자 세그먼트별 내림차순 비교
function compareSemverDesc(aRaw: string, bRaw: string): number {
  const parseParts = (s: string) =>
    String(s || "")
      .replace(/^v/i, "")
      .split(/[^0-9]+/)
      .filter(Boolean)
      .map((n) => Number.parseInt(n, 10));
  const a = parseParts(aRaw);
  const b = parseParts(bRaw);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = Number.isFinite(a[i]) ? a[i] : 0;
    const bv = Number.isFinite(b[i]) ? b[i] : 0;
    if (bv !== av) return bv - av;
  }
  return bRaw.localeCompare(aRaw);
}

function buildDataSourceQueryUrl(sourceId: string, filterProps: string[]): string {
  // 상세 API 문서는 POST, 2025-09-03 업그레이드 가이드는 PATCH 표기 → 실제 연결 시 서윤 팀장이 재확인
  const url = new URL(`https://api.notion.com/v1/data_sources/${encodeURIComponent(sourceId)}/query`);
  for (const prop of filterProps) {
    url.searchParams.append("filter_properties", prop);
  }
  return url.href;
}

async function queryNotionDataSource(
  sourceId: string,
  notionKey: string,
  deadlineAt: number,
  options: {
    filterProps: string[];
    filter?: Json;
    sorts?: Json[];
    pageSize: number;
    maxPages: number;
  },
): Promise<{ rows: any[]; truncated: boolean }> {
  const rows: any[] = [];
  let cursor = "";
  let pageCount = 0;
  let truncated = false;
  const endpointUrl = buildDataSourceQueryUrl(sourceId, options.filterProps);

  while (pageCount < options.maxPages) {
    const remainingMs = deadlineAt - Date.now();
    if (remainingMs <= 300) throw Object.assign(new Error("TIMEOUT"), { status: 504, code: "NOTION_TIMEOUT" });

    const bodyObj: Json = {
      result_type: "page",
      page_size: options.pageSize,
    };
    if (options.filter) bodyObj.filter = options.filter;
    if (options.sorts?.length) bodyObj.sorts = options.sorts;
    if (cursor) bodyObj.start_cursor = cursor;

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort("TIMEOUT"), remainingMs);
    try {
      const res = await fetch(endpointUrl, {
        method: "POST",
        redirect: "error", // never forward the key to another address
        signal: ac.signal,
        headers: {
          "Authorization": `Bearer ${notionKey}`,
          "Notion-Version": NOTION_API_VERSION,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyObj),
      });

      if (res.status === 429 || res.status === 529) {
        const retrySecRaw = Number.parseInt(res.headers.get("retry-after") || "0", 10);
        const retryAfterSec = Number.isFinite(retrySecRaw) && retrySecRaw > 0 ? Math.min(retrySecRaw, 120) : 10;
        await res.body?.cancel().catch(() => {});
        throw Object.assign(new Error("RATE_LIMIT"), { status: 429, code: "NOTION_RATE_LIMIT", retryAfterSec });
      }
      if (!res.ok) {
        // 원문 응답 본문은 DB 구조/오류 세부 정보가 노출될 수 있으므로 읽거나 기록하지 않음
        await res.body?.cancel().catch(() => {});
        if (res.status === 404) {
          throw Object.assign(new Error("NOT_SHARED"), { status: 502, code: "NOTION_NOT_SHARED" });
        }
        if (res.status === 401 || res.status === 403) {
          throw Object.assign(new Error("PERMISSION"), { status: 502, code: "NOTION_PERMISSION_ERROR" });
        }
        throw Object.assign(new Error("UPSTREAM_ERROR"), { status: 502, code: "NOTION_REQUEST_FAILED" });
      }

      const data = await res.json().catch(() => null);
      if (!data || !Array.isArray(data.results)) {
        throw Object.assign(new Error("BAD_PAYLOAD"), { status: 502, code: "NOTION_BAD_RESPONSE" });
      }

      rows.push(...data.results);
      pageCount++;

      if (data.request_status?.type === "incomplete") {
        truncated = true;
      }

      if (!data.has_more) break;

      if (!data.next_cursor || pageCount >= options.maxPages) {
        truncated = true;
        break;
      }
      cursor = String(data.next_cursor);
    } catch (err: any) {
      if (ac.signal.aborted || err?.name === "AbortError") {
        throw Object.assign(new Error("TIMEOUT"), { status: 504, code: "NOTION_TIMEOUT" });
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  return { rows, truncated };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { ok: false, code: "METHOD_NOT_ALLOWED" }, 405);

  // 1. 요청 크기 제한 (1KB 초과 차단)
  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return json(req, { ok: false, code: "PAYLOAD_TOO_LARGE" }, 413);
  }
  const rawBody = await req.text().catch(() => null);
  if (rawBody === null) return json(req, { ok: false, code: "INVALID_REQUEST" }, 400);
  if (new TextEncoder().encode(rawBody).length > MAX_REQUEST_BYTES) {
    return json(req, { ok: false, code: "PAYLOAD_TOO_LARGE" }, 413);
  }

  // 2. Supabase Auth JWT 검증 (DB 조회·service_role 없음)
  const supabaseUrl = env("SUPABASE_URL");
  const anonKey = publishableKey();
  if (!supabaseUrl || !anonKey) return json(req, { ok: false, code: "SERVER_CONFIG_ERROR" }, 503);

  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return json(req, { ok: false, code: "AUTH_REQUIRED" }, 401);

  let userId = "";
  try {
    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await authClient.auth.getUser();
    if (error || !data?.user?.id) return json(req, { ok: false, code: "AUTH_REQUIRED" }, 401);
    userId = data.user.id;
  } catch {
    return json(req, { ok: false, code: "AUTH_REQUIRED" }, 401);
  }

  // 3. 회장님 본인 계정 확인 (Fail-closed)
  const ownerId = env("HANI_OWNER_USER_ID");
  if (!ownerId) return json(req, { ok: false, code: "OWNER_ACCESS_NOT_CONFIGURED" }, 503);
  if (userId !== ownerId) return json(req, { ok: false, code: "OWNER_ACCESS_DENIED" }, 403);

  // 4. 입력 검증: 고정된 action("status") 1개만 허용
  let body: any = null;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json(req, { ok: false, code: "INVALID_REQUEST" }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json(req, { ok: false, code: "INVALID_REQUEST" }, 400);
  }
  const keys = Object.keys(body);
  if ((body.action !== "status" && body.action !== "mailbox") || keys.some((k) => k !== "action")) {
    return json(req, { ok: false, code: "INVALID_ACTION" }, 400);
  }

  // 5. Notion 비밀 환경변수 확인 (미설정 시 503)
  const notionKey = env("NOTION_API_KEY");
  const devBoardSourceId = env("NOTION_DEV_BOARD_SOURCE_ID");
  const releaseLogSourceId = env("NOTION_RELEASE_LOG_SOURCE_ID");
  if (!notionKey || !devBoardSourceId || !releaseLogSourceId) {
    return json(req, { ok: false, code: "NOTION_NOT_CONFIGURED" }, 503);
  }

  if (body.action === "mailbox") {
    const mailboxSourceId = env("NOTION_MAILBOX_SOURCE_ID");
    if (!mailboxSourceId) return json(req, { ok: false, code: "MAILBOX_NOT_CONFIGURED" }, 503);
    try {
      const deadlineAt = Date.now() + NOTION_TIMEOUT_MS;
      const result = await queryNotionDataSource(mailboxSourceId, notionKey, deadlineAt, {
        filterProps: MAILBOX_FILTER_PROPS,
        filter: {
          or: [
            { property: "상태", select: { equals: "새로 옴" } },
            { property: "상태", select: { is_empty: true } },
          ],
        },
        sorts: [{ timestamp: "created_time", direction: "ascending" }],
        pageSize: MAILBOX_PAGE_SIZE,
        maxPages: 1,
      });
      const items = [];
      for (const page of result.rows) {
        const id = String(page?.id || "").replace(/-/g, "").toLowerCase();
        if (!/^[0-9a-f]{32}$/.test(id)) continue;
        const props = page?.properties || {};
        const name = clipText(plainTextProp(props["이름"]), MAX_TEXT_LEN);
        const kind = plainTextProp(props["종류"]);
        if (!name || !MAILBOX_KINDS.has(kind)) continue;
        const from = plainTextProp(props["보낸 사람"]);
        const date = dateProp(props["날짜"]).slice(0, 10);
        items.push({
          id,
          name,
          kind,
          price: kind === "위시" ? numberProp(props["가격"]) : null,
          link: urlProp(props["링크"]),
          date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
          memo: clipText(plainTextProp(props["메모"]), MAILBOX_MEMO_LEN),
          from: MAILBOX_FROM.has(from) ? from : "",
          createdAt: kstDay(page?.created_time),
        });
      }
      return json(req, { ok: true, checkedAt: new Date().toISOString(), truncated: result.truncated, items });
    } catch (err: any) {
      const status = Number(err?.status) || 503;
      const code = typeof err?.code === "string" ? err.code : "NOTION_UNAVAILABLE";
      return json(req, { ok: false, code }, status);
    }
  }

  try {
    const deadlineAt = Date.now() + NOTION_TIMEOUT_MS;

    // 6. 2개 data source 병렬 읽기 전용 조회
    const [devResult, releaseResult] = await Promise.all([
      queryNotionDataSource(devBoardSourceId, notionKey, deadlineAt, {
        filterProps: DEV_BOARD_FILTER_PROPS,
        filter: {
          or: [
            {
              and: [
                { property: "상태", select: { does_not_equal: "완료" } },
                { property: "상태", select: { does_not_equal: "보류" } },
                { property: "대표님 할 일", rich_text: { is_not_empty: true } },
              ],
            },
            { property: "상태", select: { equals: "진행 중" } },
          ],
        },
        sorts: [{ property: "갱신일", direction: "descending" }],
        pageSize: DEV_BOARD_PAGE_SIZE,
        maxPages: DEV_BOARD_MAX_PAGES,
      }),
      // 배포 완료 기록은 1페이지(30건)만 조회하고 전체 개수는 세지 않음
      queryNotionDataSource(releaseLogSourceId, notionKey, deadlineAt, {
        filterProps: RELEASE_LOG_FILTER_PROPS,
        filter: { property: "반영일", date: { is_not_empty: true } },
        sorts: [{ property: "반영일", direction: "descending" }],
        pageSize: RELEASE_LOG_PAGE_SIZE,
        maxPages: 1,
      }),
    ]);

    // 7. 개발 게시판 서버 2차 검증 및 분류 (A안: 🔴 우선 분류, 공백만 있는 할 일 제외)
    const actionPool: Array<{ text: string; badge: string; date: string; sortMs: number; url: string }> = [];
    const inProgressPool: Array<{ text: string; badge: string; date: string; sortMs: number; url: string }> = [];

    for (const page of devResult.rows) {
      const props = page?.properties || {};
      const status = plainTextProp(props["상태"]);
      const ownerRaw = plainTextProp(props["담당"]);
      const title = plainTextProp(props["제목"]);
      const todo = plainTextProp(props["대표님 할 일"]); // trim() 완료 상태
      const updatedIso = dateProp(props["갱신일"]);
      const sortMs = dateSortValue(updatedIso) || dateSortValue(String(page?.last_edited_time || ""));
      const url = safeNotionUrl(page?.url);

      // 빈 상태 카드도 todo가 공백 외 글자가 있으면 🔴 내 차례("확인 필요")로 포함
      const isAction = status !== "완료" && status !== "보류" && todo.length > 0;
      if (isAction) {
        actionPool.push({
          text: clipText(todo, MAX_TEXT_LEN),
          badge: clipText(status || "확인 필요", MAX_BADGE_LEN),
          date: updatedIso ? updatedIso.slice(0, 10) : "",
          sortMs,
          url,
        });
        continue; // A안: 🔴에 포함된 카드는 🟡에서 제외
      }

      if (status === "진행 중") {
        const mappedOwner = OWNER_LABEL_MAP[ownerRaw] || ownerRaw || "담당 미지정";
        inProgressPool.push({
          text: clipText(title || "제목 없음", MAX_TEXT_LEN),
          badge: clipText(mappedOwner, MAX_BADGE_LEN),
          date: updatedIso ? updatedIso.slice(0, 10) : "",
          sortMs,
          url,
        });
      }
    }

    actionPool.sort((a, b) => b.sortMs - a.sortMs);
    inProgressPool.sort((a, b) => b.sortMs - a.sortMs);

    // 8. 배포 완료 기록 정렬
    // - 반영일 미입력 시 last_edited_time으로 대체하지 않고 맨 뒤로 보냄
    // - 1차: 반영일 유무 → 2차: 반영일 내림차순 → 3차: 버전 Semver 내림차순
    const releasePool = releaseResult.rows.map((page: any) => {
      const props = page?.properties || {};
      const version = plainTextProp(props["버전"]);
      const content = plainTextProp(props["내용"]);
      const releasedIso = dateProp(props["반영일"]); // fallback 없음
      const sortMs = dateSortValue(releasedIso);
      return {
        version: clipText(version, MAX_BADGE_LEN),
        text: clipText(content || "내용 없음", MAX_TEXT_LEN),
        date: releasedIso && sortMs > 0 ? releasedIso.slice(0, 10) : "",
        hasDate: sortMs > 0,
        sortMs,
        url: safeNotionUrl(page?.url),
      };
    });

    releasePool.sort((a, b) => {
      if (a.hasDate !== b.hasDate) return a.hasDate ? -1 : 1;
      if (b.sortMs !== a.sortMs) return b.sortMs - a.sortMs;
      return compareSemverDesc(a.version, b.version);
    });

    const pickUiItem = ({ text, badge, date, url }: { text: string; badge: string; date: string; url: string }) => ({
      text,
      badge,
      date,
      url,
    });

    return json(req, {
      ok: true,
      checkedAt: new Date().toISOString(),
      counts: {
        action: actionPool.length,
        inProgress: inProgressPool.length,
        truncated: devResult.truncated,
      },
      actionItems: actionPool.slice(0, MAX_VISIBLE_ITEMS).map(pickUiItem),
      inProgressItems: inProgressPool.slice(0, MAX_VISIBLE_ITEMS).map(pickUiItem),
      releases: releasePool.slice(0, MAX_VISIBLE_ITEMS).map((r) => ({
        text: r.text,
        badge: r.version,
        date: r.date,
        url: r.url,
      })),
    });
  } catch (err: any) {
    const status = Number(err?.status) || 503;
    const code = typeof err?.code === "string" ? err.code : "NOTION_UNAVAILABLE";
    const extra: Record<string, string> = {};
    if (status === 429 && err?.retryAfterSec) {
      extra["Retry-After"] = String(err.retryAfterSec);
    }
    return json(
      req,
      {
        ok: false,
        code,
        ...(err?.retryAfterSec ? { retryAfterSec: err.retryAfterSec } : {}),
      },
      status,
      extra,
    );
  }
});
