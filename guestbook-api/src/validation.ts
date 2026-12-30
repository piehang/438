export const ALLOWED_TOPICS = [
  "家乡非遗推荐",
  "传统工艺交流",
  "戏曲民俗心得",
  "网站优化建议",
] as const;

export type AllowedTopic = (typeof ALLOWED_TOPICS)[number];

export const MAX_BODY_BYTES = 8192;
export const MAX_NAME_LEN = 40;
export const MAX_TEXT_LEN = 500;
export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 50;
export const MAX_BATCH_DELETE_IDS = 50;
export const MAX_SEARCH_LEN = 100;

const EXACT_ALLOWED_ORIGINS = new Set([
  "https://zuo-ye.cc.cd",
  "https://piehang.github.io",
]);

const LOCAL_DEV_ORIGIN_RE = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/;
const VISITOR_ID_RE = /^[A-Za-z0-9_-]{8,128}$/;
const POSITIVE_INT_RE = /^[1-9]\d*$/;
const CONTROL_CHARS_NAME_RE = /[\u0000-\u001F\u007F]/g;
const CONTROL_CHARS_TEXT_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const TOPIC_SET = new Set<string>(ALLOWED_TOPICS);

function codePointLength(value: string): number {
  return [...value].length;
}

export function resolveAllowedOrigin(origin: string | null): string | null {
  if (!origin || origin === "null") return null;
  if (EXACT_ALLOWED_ORIGINS.has(origin)) return origin;
  if (LOCAL_DEV_ORIGIN_RE.test(origin)) return origin;
  return null;
}

export function validateMessageInput(
  raw: unknown,
): { ok: true; data: { name: string; topic: AllowedTopic; text: string } } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "请求数据格式不正确。" };
  }

  const record = raw as Record<string, unknown>;
  if (typeof record.name !== "string" || typeof record.topic !== "string" || typeof record.text !== "string") {
    return { ok: false, error: "请完整填写昵称、交流主题与留言内容。" };
  }

  const name = record.name.replace(CONTROL_CHARS_NAME_RE, "").trim();
  const topic = record.topic.trim();
  const text = record.text.replace(/\r\n?/g, "\n").replace(CONTROL_CHARS_TEXT_RE, "").trim();

  if (!name) {
    return { ok: false, error: "请填写你的昵称与院系。" };
  }
  if (codePointLength(name) > MAX_NAME_LEN) {
    return { ok: false, error: `昵称不能超过 ${MAX_NAME_LEN} 个字。` };
  }
  if (!TOPIC_SET.has(topic)) {
    return { ok: false, error: "交流主题不在允许的选项中。" };
  }
  if (!text) {
    return { ok: false, error: "请填写留言内容。" };
  }
  if (codePointLength(text) > MAX_TEXT_LEN) {
    return { ok: false, error: `留言内容不能超过 ${MAX_TEXT_LEN} 个字。` };
  }

  return { ok: true, data: { name, topic: topic as AllowedTopic, text } };
}

export function parsePagination(url: URL): { limit: number; offset: number } {
  const rawLimit = Number.parseInt(url.searchParams.get("limit") ?? "", 10);
  const rawOffset = Number.parseInt(url.searchParams.get("offset") ?? "", 10);

  const limit = Number.isSafeInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, MAX_PAGE_LIMIT) : DEFAULT_PAGE_LIMIT;
  const offset = Number.isSafeInteger(rawOffset) && rawOffset >= 0 ? rawOffset : 0;

  return { limit, offset };
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export function validateBatchDeleteIds(
  raw: unknown,
): { ok: true; ids: number[] } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "请求数据格式不正确。" };
  }
  const idsRaw = (raw as Record<string, unknown>).ids;
  if (!Array.isArray(idsRaw) || idsRaw.length === 0) {
    return { ok: false, error: "请至少选择一条要删除的留言。" };
  }
  if (idsRaw.length > MAX_BATCH_DELETE_IDS) {
    return { ok: false, error: `单次最多只能删除 ${MAX_BATCH_DELETE_IDS} 条留言。` };
  }
  const seen = new Set<number>();
  const ids: number[] = [];
  for (const item of idsRaw) {
    if (typeof item !== "number" || !Number.isSafeInteger(item) || item <= 0) {
      return { ok: false, error: "包含无效的留言编号。" };
    }
    if (!seen.has(item)) {
      seen.add(item);
      ids.push(item);
    }
  }
  return { ok: true, ids };
}

export function parseAdminSearch(url: URL): { q: string; topic: string; limit: number; offset: number } {
  const { limit, offset } = parsePagination(url);
  const rawQ = (url.searchParams.get("q") ?? "").trim();
  const q = [...rawQ].slice(0, MAX_SEARCH_LEN).join("");
  const rawTopic = (url.searchParams.get("topic") ?? "").trim();
  const topic = [...rawTopic].slice(0, MAX_NAME_LEN).join("");
  return { q, topic, limit, offset };
}

export function parseMessageId(raw: string): number | null {
  if (!POSITIVE_INT_RE.test(raw)) return null;
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed)) return null;
  return parsed;
}

export function isValidVisitorId(raw: string | null): boolean {
  return typeof raw === "string" && VISITOR_ID_RE.test(raw);
}

export async function readBoundedJson(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413 | 415; error: string }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return { ok: false, status: 415, error: "请求头 Content-Type 必须为 application/json。" };
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { ok: false, status: 413, error: "请求体过大。" };
    }
  }

  if (!request.body) {
    return { ok: false, status: 400, error: "请求体不能为空。" };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, status: 413, error: "请求体过大。" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400, error: "读取请求内容失败。" };
  }

  const merged = new Uint8Array(total);
  let pos = 0;
  for (const chunk of chunks) {
    merged.set(chunk, pos);
    pos += chunk.byteLength;
  }

  const rawText = new TextDecoder("utf-8", { fatal: false }).decode(merged);
  try {
    return { ok: true, data: JSON.parse(rawText) };
  } catch {
    return { ok: false, status: 400, error: "请求内容不是合法的 JSON。" };
  }
}
