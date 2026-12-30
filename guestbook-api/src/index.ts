import { ADMIN_CSS, ADMIN_HTML, ADMIN_JS } from "./admin-assets.ts";
import { hmacSha256Hex, verifySecretConstantTime } from "./crypto.ts";
import {
  MAX_BODY_BYTES,
  escapeLikePattern,
  isValidVisitorId,
  parseAdminSearch,
  parseMessageId,
  parsePagination,
  readBoundedJson,
  resolveAllowedOrigin,
  validateBatchDeleteIds,
  validateMessageInput,
} from "./validation.ts";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_POSTS = 5;
const RATE_LIMIT_MAX_LIKES = 30;
const RATE_LIMIT_MAX_ADMIN_FAILS = 15;
const DUPLICATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_RETENTION_MS = 24 * 60 * 60 * 1000;

const ADMIN_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

interface MessageRow {
  id: number;
  name: string;
  topic: string;
  content: string;
  likes: number;
  created_at: string;
  liked?: number;
}

interface MessageDTO {
  id: number;
  name: string;
  topic: string;
  text: string;
  time: string;
  likes: number;
  liked: boolean;
}

function buildCorsHeaders(allowedOrigin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Vary: "Origin",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (allowedOrigin) {
    headers["Access-Control-Allow-Origin"] = allowedOrigin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, DELETE, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-Visitor-Id";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

function jsonResponse(
  body: unknown,
  status: number,
  allowedOrigin: string | null,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...buildCorsHeaders(allowedOrigin),
      ...extraHeaders,
    },
  });
}

function toMessageDTO(row: MessageRow, likedOverride?: boolean): MessageDTO {
  return {
    id: row.id,
    name: row.name,
    topic: row.topic,
    text: row.content,
    time: row.created_at,
    likes: row.likes,
    liked: likedOverride !== undefined ? likedOverride : Boolean(row.liked),
  };
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("CF-Connecting-IP");
  if (cfIp && cfIp.trim()) return cfIp.trim();
  return "local-dev";
}

async function resolveVisitorHash(request: Request, hashSecret: string): Promise<string> {
  const visitorHeader = request.headers.get("X-Visitor-Id");
  const raw = isValidVisitorId(visitorHeader)
    ? `vid:${visitorHeader}`
    : `ip:${getClientIp(request)}`;
  return hmacSha256Hex(hashSecret, raw);
}

function getRuntimeSecrets(env: Env): { hashSecret: string | undefined; adminToken: string | undefined } {
  const secrets = env as Env & { HASH_SECRET?: string; ADMIN_TOKEN?: string };
  return {
    hashSecret: secrets.HASH_SECRET,
    adminToken: secrets.ADMIN_TOKEN,
  };
}

async function handleListMessages(
  request: Request,
  env: Env,
  url: URL,
  allowedOrigin: string | null,
  hashSecret: string,
): Promise<Response> {
  const { limit, offset } = parsePagination(url);
  const visitorHash = await resolveVisitorHash(request, hashSecret);

  const [countRes, listRes] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS total FROM messages"),
    env.DB.prepare(
      `SELECT m.id, m.name, m.topic, m.content, m.likes, m.created_at,
              CASE WHEN ml.message_id IS NOT NULL THEN 1 ELSE 0 END AS liked
       FROM messages m
       LEFT JOIN message_likes ml
         ON ml.message_id = m.id AND ml.visitor_hash = ?
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT ? OFFSET ?`,
    ).bind(visitorHash, limit, offset),
  ]);

  const countRow = (countRes.results[0] as { total?: number } | undefined) ?? {};
  const total = typeof countRow.total === "number" ? countRow.total : 0;
  const rows = listRes.results as unknown as MessageRow[];

  return jsonResponse(
    {
      items: rows.map((row) => toMessageDTO(row)),
      total,
      limit,
      offset,
    },
    200,
    allowedOrigin,
  );
}

function adminAssetResponse(body: string, contentType: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Security-Policy": ADMIN_CSP,
      "X-Robots-Tag": "noindex, nofollow",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-store",
    },
  });
}

async function consumeRateLimit(
  env: Env,
  ipHash: string,
  action: "post" | "like" | "admin_fail",
  maxCount: number,
  nowMs: number,
  nowIso: string,
): Promise<{ allowed: true } | { allowed: false; retryAfterSec: number }> {
  const windowBucket = Math.floor(nowMs / RATE_LIMIT_WINDOW_MS);
  const windowKey = `${action}:${windowBucket}`;

  const rateResult = await env.DB.prepare(
    `INSERT INTO rate_limits (ip_hash, window_key, count, updated_at)
     VALUES (?, ?, 1, ?)
     ON CONFLICT (ip_hash, window_key)
     DO UPDATE SET count = count + 1, updated_at = excluded.updated_at
     WHERE count < ?`,
  )
    .bind(ipHash, windowKey, nowIso, maxCount)
    .run();

  if ((rateResult.meta.changes ?? 0) === 0) {
    const windowEndMs = (windowBucket + 1) * RATE_LIMIT_WINDOW_MS;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((windowEndMs - nowMs) / 1000)),
    };
  }
  return { allowed: true };
}

async function handleCreateMessage(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  allowedOrigin: string | null,
  hashSecret: string,
): Promise<Response> {
  const bodyResult = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status, allowedOrigin);
  }

  const validated = validateMessageInput(bodyResult.data);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, 400, allowedOrigin);
  }

  const { name, topic, text } = validated.data;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const dupSinceIso = new Date(nowMs - DUPLICATE_WINDOW_MS).toISOString();

  const ipHash = await hmacSha256Hex(hashSecret, `ip:${getClientIp(request)}`);
  const limit = await consumeRateLimit(env, ipHash, "post", RATE_LIMIT_MAX_POSTS, nowMs, nowIso);
  if (!limit.allowed) {
    return jsonResponse(
      { error: "发言过于频繁，请稍后再试。" },
      429,
      allowedOrigin,
      { "Retry-After": String(limit.retryAfterSec) },
    );
  }

  const inserted = await env.DB.prepare(
    `INSERT INTO messages (name, topic, content, likes, created_at)
     SELECT ?, ?, ?, 0, ?
     WHERE NOT EXISTS (
       SELECT 1 FROM messages
       WHERE name = ? AND content = ? AND created_at >= ?
     )
     RETURNING id, name, topic, content, likes, created_at`,
  )
    .bind(name, topic, text, nowIso, name, text, dupSinceIso)
    .first<MessageRow>();

  if (!inserted) {
    return jsonResponse({ error: "刚刚已提交过相同内容的留言，请勿重复发送。" }, 409, allowedOrigin);
  }

  const cleanupCutoffIso = new Date(nowMs - RATE_LIMIT_RETENTION_MS).toISOString();
  ctx.waitUntil(
    env.DB.prepare("DELETE FROM rate_limits WHERE updated_at < ?")
      .bind(cleanupCutoffIso)
      .run()
      .catch((err) => {
        console.error(
          JSON.stringify({
            message: "rate limit cleanup failed",
            error: err instanceof Error ? err.message : String(err),
          }),
        );
      }),
  );

  console.log(
    JSON.stringify({
      message: "guestbook message created",
      id: inserted.id,
      topic: inserted.topic,
    }),
  );

  return jsonResponse({ item: toMessageDTO(inserted, false) }, 201, allowedOrigin);
}

async function handleLikeMessage(
  request: Request,
  env: Env,
  rawId: string,
  allowedOrigin: string | null,
  hashSecret: string,
): Promise<Response> {
  const id = parseMessageId(rawId);
  if (id === null) {
    return jsonResponse({ error: "无效的留言编号。" }, 400, allowedOrigin);
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const ipHash = await hmacSha256Hex(hashSecret, `ip:${getClientIp(request)}`);
  const limit = await consumeRateLimit(env, ipHash, "like", RATE_LIMIT_MAX_LIKES, nowMs, nowIso);
  if (!limit.allowed) {
    return jsonResponse(
      { error: "点赞过于频繁，请稍后再试。" },
      429,
      allowedOrigin,
      { "Retry-After": String(limit.retryAfterSec) },
    );
  }

  const visitorHash = await resolveVisitorHash(request, hashSecret);

  const [insertRes, , selectRes] = await env.DB.batch([
    env.DB.prepare(
      `INSERT OR IGNORE INTO message_likes (message_id, visitor_hash, created_at)
       SELECT ?, ?, ?
       WHERE EXISTS (SELECT 1 FROM messages WHERE id = ?)`,
    ).bind(id, visitorHash, nowIso, id),
    env.DB.prepare(
      `UPDATE messages
       SET likes = likes + 1
       WHERE id = ? AND changes() > 0`,
    ).bind(id),
    env.DB.prepare("SELECT likes FROM messages WHERE id = ?").bind(id),
  ]);

  const inserted = (insertRes.meta.changes ?? 0) === 1;
  const row = selectRes.results[0] as { likes?: number } | undefined;
  if (!row || typeof row.likes !== "number") {
    return jsonResponse({ error: "未找到该留言。" }, 404, allowedOrigin);
  }

  return jsonResponse(
    {
      id,
      likes: row.likes,
      liked: true,
      alreadyLiked: !inserted,
    },
    200,
    allowedOrigin,
  );
}

async function authenticateAdmin(
  request: Request,
  env: Env,
  allowedOrigin: string | null,
): Promise<{ ok: true } | { ok: false; response: Response }> {
  const { hashSecret, adminToken } = getRuntimeSecrets(env);
  if (!adminToken || !adminToken.trim()) {
    return { ok: false, response: jsonResponse({ error: "管理员删除口令尚未配置。" }, 503, allowedOrigin) };
  }
  if (!hashSecret || !hashSecret.trim()) {
    console.error(JSON.stringify({ message: "missing HASH_SECRET secret" }));
    return { ok: false, response: jsonResponse({ error: "服务端配置尚未完成。" }, 500, allowedOrigin) };
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const windowBucket = Math.floor(nowMs / RATE_LIMIT_WINDOW_MS);
  const failKey = `admin_fail:${windowBucket}`;
  const ipHash = await hmacSha256Hex(hashSecret, `ip:${getClientIp(request)}`);

  // Atomically reserve a failure slot BEFORE testing the secret so concurrent bursts
  // cannot bypass the cap; release it immediately on valid authentication.
  const reservation = await consumeRateLimit(env, ipHash, "admin_fail", RATE_LIMIT_MAX_ADMIN_FAILS, nowMs, nowIso);
  if (!reservation.allowed) {
    return {
      ok: false,
      response: jsonResponse(
        { error: "口令错误次数过多，请稍后再试。" },
        429,
        allowedOrigin,
        { "Retry-After": String(reservation.retryAfterSec) },
      ),
    };
  }

  const authHeader = request.headers.get("Authorization") ?? "";
  const provided = authHeader.startsWith("Bearer ") ? authHeader.slice("Bearer ".length).trim() : "";
  const isValid = provided.length > 0 && (await verifySecretConstantTime(provided, adminToken));

  if (!isValid) {
    return { ok: false, response: jsonResponse({ error: "未授权。" }, 401, allowedOrigin) };
  }

  await env.DB.prepare(
    "UPDATE rate_limits SET count = MAX(0, count - 1), updated_at = ? WHERE ip_hash = ? AND window_key = ?",
  )
    .bind(nowIso, ipHash, failKey)
    .run();

  return { ok: true };
}

async function handleAdminStats(env: Env, allowedOrigin: string | null): Promise<Response> {
  const [summaryRes, topicsRes] = await env.DB.batch([
    env.DB.prepare(
      "SELECT COUNT(*) AS totalMessages, COALESCE(SUM(likes), 0) AS totalLikes FROM messages",
    ),
    env.DB.prepare(
      `SELECT topic, COUNT(*) AS count
       FROM messages
       GROUP BY topic
       ORDER BY count DESC, topic ASC`,
    ),
  ]);

  const summary = (summaryRes.results[0] as { totalMessages?: number; totalLikes?: number } | undefined) ?? {};
  const topics = (topicsRes.results as Array<{ topic: string; count: number }>).map((row) => ({
    topic: row.topic,
    count: row.count,
  }));

  return jsonResponse(
    {
      totalMessages: typeof summary.totalMessages === "number" ? summary.totalMessages : 0,
      totalLikes: typeof summary.totalLikes === "number" ? summary.totalLikes : 0,
      topics,
    },
    200,
    allowedOrigin,
  );
}

async function handleAdminListMessages(
  env: Env,
  url: URL,
  allowedOrigin: string | null,
): Promise<Response> {
  const { q, topic, limit, offset } = parseAdminSearch(url);
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (topic) {
    conditions.push("topic = ?");
    params.push(topic);
  }
  if (q) {
    const escaped = `%${escapeLikePattern(q)}%`;
    conditions.push("(name LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\')");
    params.push(escaped, escaped);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const [countRes, listRes] = await env.DB.batch([
    env.DB.prepare(`SELECT COUNT(*) AS total FROM messages ${whereClause}`).bind(...params),
    env.DB.prepare(
      `SELECT id, name, topic, content, likes, created_at
       FROM messages
       ${whereClause}
       ORDER BY created_at DESC, id DESC
       LIMIT ? OFFSET ?`,
    ).bind(...params, limit, offset),
  ]);

  const countRow = (countRes.results[0] as { total?: number } | undefined) ?? {};
  const total = typeof countRow.total === "number" ? countRow.total : 0;
  const rows = listRes.results as unknown as MessageRow[];

  return jsonResponse(
    {
      items: rows.map((row) => toMessageDTO(row, false)),
      total,
      limit,
      offset,
    },
    200,
    allowedOrigin,
  );
}

async function handleBatchDeleteMessages(
  request: Request,
  env: Env,
  allowedOrigin: string | null,
): Promise<Response> {
  const bodyResult = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    return jsonResponse({ error: bodyResult.error }, bodyResult.status, allowedOrigin);
  }

  const validated = validateBatchDeleteIds(bodyResult.data);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, 400, allowedOrigin);
  }

  const { ids } = validated;
  const placeholders = ids.map(() => "?").join(", ");
  const result = await env.DB.prepare(`DELETE FROM messages WHERE id IN (${placeholders}) RETURNING id`)
    .bind(...ids)
    .all<{ id: number }>();
  const deletedCount = result.results.length;

  console.log(JSON.stringify({ message: "guestbook messages batch deleted", requested: ids.length, deletedCount }));
  return jsonResponse({ deletedCount }, 200, allowedOrigin);
}

async function handleDeleteMessage(
  request: Request,
  env: Env,
  rawId: string,
  allowedOrigin: string | null,
): Promise<Response> {
  const auth = await authenticateAdmin(request, env, allowedOrigin);
  if (!auth.ok) return auth.response;

  const id = parseMessageId(rawId);
  if (id === null) {
    return jsonResponse({ error: "无效的留言编号。" }, 400, allowedOrigin);
  }

  const deleted = await env.DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
  if ((deleted.meta.changes ?? 0) === 0) {
    return jsonResponse({ error: "未找到该留言。" }, 404, allowedOrigin);
  }

  console.log(JSON.stringify({ message: "guestbook message deleted", id }));
  return jsonResponse({ deleted: true, id }, 200, allowedOrigin);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const allowedOrigin = resolveAllowedOrigin(request.headers.get("Origin"));

    if (request.method === "OPTIONS") {
      if (request.headers.get("Origin") && !allowedOrigin) {
        return new Response(null, { status: 403, headers: { Vary: "Origin" } });
      }
      return new Response(null, { status: 204, headers: buildCorsHeaders(allowedOrigin) });
    }

    try {
      if (request.method === "GET" && (url.pathname === "/admin" || url.pathname === "/admin/")) {
        return adminAssetResponse(ADMIN_HTML, "text/html; charset=utf-8");
      }
      if (request.method === "GET" && url.pathname === "/admin/style.css") {
        return adminAssetResponse(ADMIN_CSS, "text/css; charset=utf-8");
      }
      if (request.method === "GET" && url.pathname === "/admin/app.js") {
        return adminAssetResponse(ADMIN_JS, "application/javascript; charset=utf-8");
      }

      if (request.method === "GET" && url.pathname === "/api/health") {
        return jsonResponse({ ok: true }, 200, allowedOrigin);
      }

      if (request.method === "GET" && url.pathname === "/api/admin/stats") {
        const auth = await authenticateAdmin(request, env, null);
        if (!auth.ok) return auth.response;
        return await handleAdminStats(env, null);
      }

      if (request.method === "GET" && url.pathname === "/api/admin/messages") {
        const auth = await authenticateAdmin(request, env, null);
        if (!auth.ok) return auth.response;
        return await handleAdminListMessages(env, url, null);
      }

      if (request.method === "POST" && url.pathname === "/api/admin/messages/batch-delete") {
        const auth = await authenticateAdmin(request, env, null);
        if (!auth.ok) return auth.response;
        return await handleBatchDeleteMessages(request, env, null);
      }

      const itemMatch = url.pathname.match(/^\/api\/messages\/([^/]+)$/);
      if (itemMatch && request.method === "DELETE") {
        return await handleDeleteMessage(request, env, itemMatch[1], allowedOrigin);
      }

      const { hashSecret } = getRuntimeSecrets(env);
      if (!hashSecret || !hashSecret.trim()) {
        console.error(JSON.stringify({ message: "missing HASH_SECRET secret" }));
        return jsonResponse({ error: "服务端配置尚未完成。" }, 500, allowedOrigin);
      }

      if (request.method === "GET" && url.pathname === "/api/messages") {
        return await handleListMessages(request, env, url, allowedOrigin, hashSecret);
      }

      if (request.method === "POST" && url.pathname === "/api/messages") {
        return await handleCreateMessage(request, env, ctx, allowedOrigin, hashSecret);
      }

      const likeMatch = url.pathname.match(/^\/api\/messages\/([^/]+)\/like$/);
      if (likeMatch && request.method === "POST") {
        return await handleLikeMessage(request, env, likeMatch[1], allowedOrigin, hashSecret);
      }

      return jsonResponse({ error: "接口不存在。" }, 404, allowedOrigin);
    } catch (error) {
      console.error(
        JSON.stringify({
          message: "unhandled worker error",
          path: url.pathname,
          method: request.method,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      return jsonResponse({ error: "服务器开小差了，请稍后再试。" }, 500, allowedOrigin);
    }
  },
} satisfies ExportedHandler<Env>;
