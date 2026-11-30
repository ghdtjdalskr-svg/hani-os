// Owner-only read-only weekly work bridge. Uses its own Notion key, separate from the home card.
// Notion API secret and data source IDs stay strictly in server environment variables.
// Zero Supabase DB reads/writes, zero service_role usage.
import { createClient } from "npm:@supabase/supabase-js@2";

type Json = Record<string, unknown>;

const NOTION_API_VERSION = "2026-03-11"; // 공식 문서(11/30) 예시 버전 고정
const NOTION_TIMEOUT_MS = 9_000;
const MAX_REQUEST_BYTES = 1024;
const REPORT_PAGE_SIZE = 13; // this week + 12 past reports, one page only
const CUSTOMER_PAGE_SIZE = 100;
const CUSTOMER_MAX_PAGES = 2;
const MAX_TODOS = 5;
const MAX_TITLE_LEN = 120;
const MAX_LABEL_LEN = 40;
const MAX_BODY_LEN = 400;
const UNKNOWN = "미확인";
const ALLOWED_NOTION_HOSTS = new Set(["www.notion.so", "notion.so", "app.notion.com"]);

// Amount, memo and page-body fields are never requested.
const REPORT_FILTER_PROPS = ["보고서", "기간", "한 줄 요약", "다음 주 핵심", "상태"];
// 순서·뺀 날·해결·내 담당 아님 are used on the server only and never sent to the app.
const CUSTOMER_FILTER_PROPS = ["고객", "구분", "상태", "진행 상황", "다음 행동", "순서", "뺀 날", "해결", "내 담당 아님"];
const GROUPS = ["🔴 급한 건", "🟡 진행 중", "🔵 신규 리드", "⚪ 고객 외 업무"];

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

function dayOf(value: unknown): string {
  const m = String(value || "").match(/^\d{4}-\d{2}-\d{2}/);
  return m ? m[0] : "";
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
  if (body.action !== "status" || keys.some((k) => k !== "action")) {
    return json(req, { ok: false, code: "INVALID_ACTION" }, 400);
  }

  // 5. Notion 비밀 환경변수 확인 (미설정 시 503)
  const notionKey = env("NOTION_WEEKLY_API_KEY");
  const reportSourceId = env("NOTION_WEEKLY_REPORT_SOURCE_ID");
  const customerSourceId = env("NOTION_WEEKLY_CUSTOMER_SOURCE_ID");
  if (!notionKey || !reportSourceId || !customerSourceId) {
    return json(req, { ok: false, code: "NOTION_NOT_CONFIGURED" }, 503);
  }

  try {
    const deadlineAt = Date.now() + NOTION_TIMEOUT_MS;

    // 6. 2개 data source 병렬 읽기 전용 조회
    const [reportResult, customerResult] = await Promise.all([
      queryNotionDataSource(reportSourceId, notionKey, deadlineAt, {
        filterProps: REPORT_FILTER_PROPS,
        filter: { property: "기간", date: { is_not_empty: true } },
        sorts: [{ property: "기간", direction: "descending" }],
        pageSize: REPORT_PAGE_SIZE,
        maxPages: 1,
      }),
      // 급한 건부터 받아서, 상한에 걸려도 급한 건이 먼저 남는다
      queryNotionDataSource(customerSourceId, notionKey, deadlineAt, {
        filterProps: CUSTOMER_FILTER_PROPS,
        filter: { property: "뺀 날", date: { is_empty: true } },
        sorts: [{ property: "구분", direction: "ascending" }, { property: "순서", direction: "ascending" }],
        pageSize: CUSTOMER_PAGE_SIZE,
        maxPages: CUSTOMER_MAX_PAGES,
      }),
    ]);

    // 7. 주간 보고: 최신 1개 + 지난 보고(제목·기간·링크만)
    const reports = reportResult.rows
      .map((page: any) => {
        const props = page?.properties || {};
        const range = props["기간"]?.type === "date" ? props["기간"].date : null;
        return {
          title: clipText(plainTextProp(props["보고서"]) || "제목 없음", MAX_TITLE_LEN),
          start: dayOf(range?.start),
          end: dayOf(range?.end),
          status: clipText(plainTextProp(props["상태"]) || UNKNOWN, MAX_LABEL_LEN),
          summary: clipText(plainTextProp(props["한 줄 요약"]), MAX_BODY_LEN),
          nextFocus: clipText(plainTextProp(props["다음 주 핵심"]), MAX_BODY_LEN),
          url: safeNotionUrl(page?.url),
        };
      })
      .filter((r) => r.start)
      .sort((a, b) => b.start.localeCompare(a.start));
    const latest = reports[0];

    // 8. 고객별 현황: 뺀 날이 있으면 서버에서도 한 번 더 제외. 빈 값은 짐작하지 않는다.
    const rows = customerResult.rows
      .filter((page: any) => {
        const removed = page?.properties?.["뺀 날"];
        return removed?.type === "date" && !removed.date; // 뺀 날을 확인할 수 없는 행은 보내지 않는다
      })
      .map((page: any) => {
        const props = page?.properties || {};
        const group = plainTextProp(props["구분"]);
        const order = props["순서"]?.number;
        return {
          customer: clipText(plainTextProp(props["고객"]) || "이름 없음", MAX_TITLE_LEN),
          group: GROUPS.includes(group) ? group : UNKNOWN,
          status: clipText(plainTextProp(props["상태"]) || UNKNOWN, MAX_LABEL_LEN),
          progress: clipText(plainTextProp(props["진행 상황"]) || UNKNOWN, MAX_BODY_LEN),
          nextAction: clipText(plainTextProp(props["다음 행동"]) || UNKNOWN, MAX_BODY_LEN),
          groupRank: GROUPS.includes(group) ? GROUPS.indexOf(group) : GROUPS.length,
          order: typeof order === "number" && Number.isFinite(order) ? order : Number.MAX_SAFE_INTEGER,
          open: props["해결"]?.checkbox === false && props["내 담당 아님"]?.checkbox === false,
        };
      })
      .sort((a, b) => a.groupRank - b.groupRank || a.order - b.order || a.customer.localeCompare(b.customer, "ko"));

    // 9. 주요 할 일: 급한 건 또는 처리 필요 중, 노션에서 체크하지 않은 것
    const todoRows = rows.filter((r) => r.open && (r.group === "🔴 급한 건" || r.status === "🟠 처리 필요"));

    return json(req, {
      ok: true,
      checkedAt: new Date().toISOString(),
      report: latest
        ? { start: latest.start, end: latest.end, status: latest.status, summary: latest.summary, nextFocus: latest.nextFocus }
        : null,
      pastReports: reports.slice(1).map((r) => ({ title: r.title, start: r.start, end: r.end, url: r.url })),
      morePastReports: reportResult.truncated,
      todos: todoRows.slice(0, MAX_TODOS).map((r) => ({ customer: r.customer, status: r.status, nextAction: r.nextAction })),
      todoTotal: todoRows.length,
      customers: rows.map((r) => ({
        customer: r.customer,
        group: r.group,
        status: r.status,
        progress: r.progress,
        nextAction: r.nextAction,
      })),
      customersTruncated: customerResult.truncated,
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
