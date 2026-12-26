// Health sync rules, free of Deno and Supabase so the tests can run them directly.
// Phone: x-hani-health-key, may only send. HANI OS: owner login, may link, read and unlink.
const MAX_BYTES = 8192, MAX_DAYS = 14, KEEP_DAYS = 60, CODE_MINUTES = 10;
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 letters, no 0/O/1/I
const DAY_MS = 86_400_000;

export const kstToday = (now) => new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);

export async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const randomCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => CODE_CHARS[b % 32]).join("");
const randomKey = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");

function inRange(v, lo, hi, digits) {
  if (v === undefined || v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v) || v < lo || v > hi) return undefined;
  return Number(v.toFixed(digits));
}

// Returns clean rows, or null when anything looks wrong: a bad batch is refused, never half-saved.
export function cleanDays(days, now) {
  if (!Array.isArray(days) || !days.length || days.length > MAX_DAYS) return null;
  const today = kstToday(now), oldest = kstToday(now - 30 * DAY_MS), seen = new Set(), out = [];
  for (const d of days) {
    if (!d || typeof d !== "object" || typeof d.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) return null;
    const t = Date.parse(`${d.date}T00:00:00Z`);
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== d.date) return null;
    if (d.date > today || d.date < oldest || seen.has(d.date)) return null;
    seen.add(d.date);
    const steps = inRange(d.steps, 1, 100_000, 0), weight = inRange(d.weight, 30, 250, 2), fat = inRange(d.fat, 2, 70, 1), km = inRange(d.km, 0.01, 200, 2);
    const strength = d.strength === undefined || d.strength === null ? null : d.strength === true ? true : undefined; // only "yes" is ever sent
    if ([steps, weight, fat, km, strength].includes(undefined)) return null;
    if ([steps, weight, fat, km, strength].every((v) => v === null)) continue;
    out.push({ date: d.date, steps, weight, fat, km, strength });
  }
  return out;
}

// deps: { owner(req) -> {status,userId}, ownerId, store, now() }
export async function handle(req, deps) {
  const no = (status, code) => ({ status, body: { ok: false, code } }), yes = (body = {}) => ({ status: 200, body: { ok: true, ...body } });
  if (req.method !== "POST") return no(405, "METHOD_NOT_ALLOWED");
  if (!deps.ownerId) return no(503, "SERVER_CONFIG_ERROR");
  if (Number(req.headers.get("content-length") || 0) > MAX_BYTES) return no(413, "PAYLOAD_TOO_LARGE");
  const raw = await req.text().catch(() => "");
  if (new TextEncoder().encode(raw).length > MAX_BYTES) return no(413, "PAYLOAD_TOO_LARGE");
  let body = null;
  try { body = JSON.parse(raw); } catch { /* refused below */ }
  if (!body || typeof body !== "object" || Array.isArray(body)) return no(400, "INVALID_REQUEST");
  const { store } = deps, now = deps.now(), iso = (ms) => new Date(ms).toISOString();

  if (body.action === "pair") {
    if (typeof body.code !== "string" || !/^[A-Z2-9]{10}$/.test(body.code)) return no(400, "INVALID_CODE");
    const key = randomKey();
    // One atomic update: the code works once, and only while it is fresh.
    const linked = await store.redeem(deps.ownerId, await sha256(body.code), iso(now), await sha256(key));
    return linked ? yes({ key }) : no(403, "CODE_EXPIRED");
  }

  if (body.action === "push" || body.action === "bye") {
    const key = req.headers.get("x-hani-health-key") || "";
    if (!/^[0-9a-f]{64}$/.test(key) || !(await store.linkByKey(deps.ownerId, await sha256(key)))) return no(401, "KEY_REFUSED");
    if (body.action === "bye") { await store.unlink(deps.ownerId); return yes(); }
    const days = cleanDays(body.days, now);
    if (!days) return no(400, "INVALID_DAYS");
    // A value the phone leaves out keeps what was sent before.
    const old = new Map((await store.days(deps.ownerId, days.map((d) => d.date))).map((r) => [r.date, r]));
    await store.save(deps.ownerId, days.map((d) => {
      const o = old.get(d.date) || {};
      return { date: d.date, steps: d.steps ?? o.steps ?? null, weight: d.weight ?? o.weight ?? null, fat: d.fat ?? o.fat ?? null, km: d.km ?? o.km ?? null, strength: d.strength ?? o.strength ?? null };
    }), iso(now));
    await store.prune(deps.ownerId, kstToday(now - KEEP_DAYS * DAY_MS));
    return yes({ saved: days.length });
  }

  if (!["link_start", "list", "unlink"].includes(body.action)) return no(400, "INVALID_ACTION");
  const who = await deps.owner(req);
  if (who.status !== 200) return no(who.status, who.status === 401 ? "AUTH_REQUIRED" : "OWNER_ACCESS_DENIED");
  if (body.action === "link_start") {
    const code = randomCode(), expiresAt = iso(now + CODE_MINUTES * 60_000);
    await store.offer(deps.ownerId, await sha256(code), expiresAt);
    return yes({ code, expiresAt });
  }
  if (body.action === "unlink") { await store.unlink(deps.ownerId); return yes(); }
  const link = await store.link(deps.ownerId);
  return yes({
    linked: !!link?.key_hash, lastSeenAt: link?.last_seen_at || "", today: kstToday(now),
    days: (await store.days(deps.ownerId)).map(({ date, steps, weight, fat, km, strength }) => ({ date, steps, weight: weight === null ? null : Number(weight), fat: fat === null ? null : Number(fat), km: km == null ? null : Number(km), strength: strength === true })),
  });
}
