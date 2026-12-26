// Receives daily steps, distance, strength training, weight and body fat from the owner's phone. Rules live in core.js.
// verify_jwt is off because the phone has no login: it proves itself with its own revocable key.
import { createClient } from "npm:@supabase/supabase-js@2";
import { handle } from "./core.js";

const env = (name: string, fallback = "") => (Deno.env.get(name) || fallback).trim();
function firstKey(name: string) {
  try { return String(Object.values(JSON.parse(env(name) || "{}"))[0] || ""); } catch { return ""; }
}
const publishableKey = () => env("SUPABASE_ANON_KEY") || env("SUPABASE_PUBLISHABLE_KEY") || firstKey("SUPABASE_PUBLISHABLE_KEYS");
const secretKey = () => env("SUPABASE_SERVICE_ROLE_KEY") || env("SUPABASE_SECRET_KEY") || firstKey("SUPABASE_SECRET_KEYS");

function headers() {
  let origin = "https://ghdtjdalskr-svg.github.io";
  try { origin = new URL(env("HANI_APP_ORIGIN", origin)).origin; } catch { /* default origin */ }
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Cache-Control": "no-store",
  };
}

async function owner(req: Request) {
  const authorization = req.headers.get("authorization") || "";
  if (!/^Bearer\s+\S+$/i.test(authorization)) return { status: 401 };
  const client = createClient(env("SUPABASE_URL"), publishableKey(), {
    global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser().catch(() => ({ data: null, error: true })) as any;
  if (error || !data?.user?.id) return { status: 401 };
  return { status: data.user.id === env("HANI_OWNER_USER_ID") ? 200 : 403 };
}

function makeStore() {
  const db = createClient(env("SUPABASE_URL"), secretKey(), { auth: { persistSession: false, autoRefreshToken: false } });
  const links = () => db.from("hani_health_links"), daily = () => db.from("hani_health_daily");
  const ok = ({ data, error }: any) => { if (error) throw new Error(`store ${error.code || ""}`); return data; };
  return {
    offer: async (user_id: string, code_hash: string, code_expires_at: string) =>
      void ok(await links().upsert({ user_id, code_hash, code_expires_at }, { onConflict: "user_id" })),
    redeem: async (user_id: string, code_hash: string, now: string, key_hash: string) =>
      ok(await links().update({ key_hash, code_hash: null, code_expires_at: null, linked_at: now, last_seen_at: null })
        .eq("user_id", user_id).eq("code_hash", code_hash).gt("code_expires_at", now).select("user_id")).length === 1,
    link: async (user_id: string) => ok(await links().select("key_hash,last_seen_at").eq("user_id", user_id).maybeSingle()),
    linkByKey: async (user_id: string, key_hash: string) =>
      !!ok(await links().select("user_id").eq("user_id", user_id).eq("key_hash", key_hash).maybeSingle()),
    unlink: async (user_id: string) =>
      void ok(await links().update({ key_hash: null, code_hash: null, code_expires_at: null }).eq("user_id", user_id)),
    days: async (user_id: string, dates?: string[]) => {
      const q = daily().select("date,steps,weight,fat,km,strength").eq("user_id", user_id).order("date");
      return ok(await (dates ? q.in("date", dates) : q.limit(80)));
    },
    save: async (user_id: string, rows: any[], updated_at: string) => {
      if (rows.length) ok(await daily().upsert(rows.map((r) => ({ ...r, user_id, updated_at })), { onConflict: "user_id,date" }));
      ok(await links().update({ last_seen_at: updated_at }).eq("user_id", user_id));
    },
    prune: async (user_id: string, before: string) => void ok(await daily().delete().eq("user_id", user_id).lt("date", before)),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers() });
  let result;
  try {
    const ready = env("SUPABASE_URL") && publishableKey() && secretKey();
    result = await handle(req, { owner, ownerId: ready ? env("HANI_OWNER_USER_ID") : "", store: ready ? makeStore() : null, now: Date.now });
  } catch (e) {
    console.error("hani-health-sync", e instanceof Error ? e.message : "error"); // never log health numbers or keys
    result = { status: 500, body: { ok: false, code: "SERVER_ERROR" } };
  }
  return new Response(JSON.stringify(result.body), { status: result.status, headers: { ...headers(), "Content-Type": "application/json; charset=utf-8" } });
});
