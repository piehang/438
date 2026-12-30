import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ALLOWED_TOPICS,
  MAX_BODY_BYTES,
  MAX_NAME_LEN,
  MAX_TEXT_LEN,
  MAX_BATCH_DELETE_IDS,
  MAX_SEARCH_LEN,
  resolveAllowedOrigin,
  validateMessageInput,
  parsePagination,
  parseMessageId,
  isValidVisitorId,
  readBoundedJson,
  escapeLikePattern,
  validateBatchDeleteIds,
  parseAdminSearch,
} from "../src/validation.ts";

describe("resolveAllowedOrigin", () => {
  it("allows production and local dev origins", () => {
    assert.equal(resolveAllowedOrigin("https://zuo-ye.cc.cd"), "https://zuo-ye.cc.cd");
    assert.equal(resolveAllowedOrigin("https://piehang.github.io"), "https://piehang.github.io");
    assert.equal(resolveAllowedOrigin("http://127.0.0.1:8080"), "http://127.0.0.1:8080");
    assert.equal(resolveAllowedOrigin("http://localhost:5500"), "http://localhost:5500");
    assert.equal(resolveAllowedOrigin("http://localhost"), "http://localhost");
  });

  it("rejects untrusted, null, missing, and spoofed origins", () => {
    assert.equal(resolveAllowedOrigin(null), null);
    assert.equal(resolveAllowedOrigin("null"), null);
    assert.equal(resolveAllowedOrigin("https://evil.example"), null);
    assert.equal(resolveAllowedOrigin("https://zuo-ye.cc.cd.evil.example"), null);
    assert.equal(resolveAllowedOrigin("http://zuo-ye.cc.cd"), null);
    assert.equal(resolveAllowedOrigin("https://piehang.github.io:8443"), null);
    assert.equal(resolveAllowedOrigin("https://localhost:3000"), null);
    assert.equal(resolveAllowedOrigin("http://127.0.0.1.evil.example"), null);
  });
});

describe("validateMessageInput", () => {
  it("accepts and trims valid input across all allowed topics", () => {
    for (const topic of ALLOWED_TOPICS) {
      const res = validateMessageInput({
        name: "  林同学 · 中文系  ",
        topic,
        text: "  很有意思的非遗展馆！  ",
      });
      assert.equal(res.ok, true);
      if (res.ok) {
        assert.equal(res.data.name, "林同学 · 中文系");
        assert.equal(res.data.topic, topic);
        assert.equal(res.data.text, "很有意思的非遗展馆！");
      }
    }
  });

  it("counts Unicode code points rather than UTF-16 code units", () => {
    const emojiName = "🏮".repeat(MAX_NAME_LEN);
    const res = validateMessageInput({
      name: emojiName,
      topic: "家乡非遗推荐",
      text: "🎭".repeat(MAX_TEXT_LEN),
    });
    assert.equal(res.ok, true);

    const tooLong = validateMessageInput({
      name: "🏮".repeat(MAX_NAME_LEN + 1),
      topic: "家乡非遗推荐",
      text: "ok",
    });
    assert.equal(tooLong.ok, false);
  });

  it("rejects non-objects, blanks, non-strings, disallowed topics, and overlong text", () => {
    assert.equal(validateMessageInput(null).ok, false);
    assert.equal(validateMessageInput([]).ok, false);
    assert.equal(validateMessageInput("str").ok, false);
    assert.equal(validateMessageInput({ name: "   ", topic: "家乡非遗推荐", text: "hi" }).ok, false);
    assert.equal(validateMessageInput({ name: "小明", topic: "家乡非遗推荐", text: "\n\t  " }).ok, false);
    assert.equal(validateMessageInput({ name: 123, topic: "家乡非遗推荐", text: "hi" }).ok, false);
    assert.equal(validateMessageInput({ name: "小明", topic: "昆曲赏析", text: "hi" }).ok, false);
    assert.equal(
      validateMessageInput({ name: "小明", topic: "网站优化建议", text: "a".repeat(MAX_TEXT_LEN + 1) }).ok,
      false,
    );
  });

  it("strips unsafe control characters while preserving newlines in text", () => {
    const res = validateMessageInput({
      name: "张\u0000同学\n测试",
      topic: "传统工艺交流",
      text: "第一行\r\n第二行\u0007",
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.data.name, "张同学测试");
      assert.equal(res.data.text, "第一行\n第二行");
    }
  });
});

describe("parsePagination", () => {
  it("applies defaults and clamps bounds", () => {
    assert.deepEqual(parsePagination(new URL("https://x.test/api/messages")), { limit: 20, offset: 0 });
    assert.deepEqual(parsePagination(new URL("https://x.test/api/messages?limit=999&offset=15")), {
      limit: 50,
      offset: 15,
    });
    assert.deepEqual(parsePagination(new URL("https://x.test/api/messages?limit=0&offset=-5")), {
      limit: 20,
      offset: 0,
    });
    assert.deepEqual(parsePagination(new URL("https://x.test/api/messages?limit=abc&offset=xyz")), {
      limit: 20,
      offset: 0,
    });
    assert.deepEqual(parsePagination(new URL("https://x.test/api/messages?limit=10.9&offset=3.7")), {
      limit: 10,
      offset: 3,
    });
  });
});

describe("parseMessageId", () => {
  it("accepts only positive safe integers", () => {
    assert.equal(parseMessageId("1"), 1);
    assert.equal(parseMessageId("42"), 42);
    assert.equal(parseMessageId("0"), null);
    assert.equal(parseMessageId("-3"), null);
    assert.equal(parseMessageId("1.5"), null);
    assert.equal(parseMessageId("1abc"), null);
    assert.equal(parseMessageId("01"), null);
    assert.equal(parseMessageId(""), null);
  });
});

describe("isValidVisitorId", () => {
  it("validates visitor id format", () => {
    assert.equal(isValidVisitorId("550e8400-e29b-41d4-a716-446655440000"), true);
    assert.equal(isValidVisitorId("abc_def-1234"), true);
    assert.equal(isValidVisitorId(null), false);
    assert.equal(isValidVisitorId("short"), false);
    assert.equal(isValidVisitorId("a".repeat(129)), false);
    assert.equal(isValidVisitorId("bad space id 123"), false);
    assert.equal(isValidVisitorId("<script>alert(1)</script>"), false);
  });
});

describe("readBoundedJson", () => {
  it("parses valid JSON under the byte limit", async () => {
    const req = new Request("https://x.test/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ name: "小明", topic: "家乡非遗推荐", text: "你好" }),
    });
    const res = await readBoundedJson(req, MAX_BODY_BYTES);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(res.data, { name: "小明", topic: "家乡非遗推荐", text: "你好" });
    }
  });

  it("rejects non-JSON Content-Type with 415", async () => {
    const req = new Request("https://x.test/api/messages", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: '{"a":1}',
    });
    const res = await readBoundedJson(req, MAX_BODY_BYTES);
    assert.deepEqual(res.ok, false);
    if (!res.ok) assert.equal(res.status, 415);
  });

  it("rejects malformed JSON with 400", async () => {
    const req = new Request("https://x.test/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not json",
    });
    const res = await readBoundedJson(req, MAX_BODY_BYTES);
    assert.deepEqual(res.ok, false);
    if (!res.ok) assert.equal(res.status, 400);
  });

  it("rejects oversized body via streaming limit with 413 even without Content-Length", async () => {
    const big = "x".repeat(MAX_BODY_BYTES + 100);
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(JSON.stringify({ text: big })));
        controller.close();
      },
    });
    const req = new Request("https://x.test/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: stream,
      duplex: "half",
    } as RequestInit);
    const res = await readBoundedJson(req, MAX_BODY_BYTES);
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.status, 413);
  });
});

describe("escapeLikePattern", () => {
  it("escapes SQL LIKE wildcards and backslash literally", () => {
    assert.equal(escapeLikePattern("100%_test\\ok"), "100\\%\\_test\\\\ok");
    assert.equal(escapeLikePattern("苏绣"), "苏绣");
  });
});

describe("validateBatchDeleteIds", () => {
  it("accepts and deduplicates 1 to MAX_BATCH_DELETE_IDS positive safe integers", () => {
    assert.deepEqual(validateBatchDeleteIds({ ids: [3, 1, 3, 2] }), { ok: true, ids: [3, 1, 2] });
    const full = Array.from({ length: MAX_BATCH_DELETE_IDS }, (_, i) => i + 1);
    const fullRes = validateBatchDeleteIds({ ids: full });
    assert.equal(fullRes.ok, true);
    if (fullRes.ok) assert.equal(fullRes.ids.length, MAX_BATCH_DELETE_IDS);
  });

  it("rejects empty, non-array, non-integer, negative, zero, and oversized arrays", () => {
    assert.equal(validateBatchDeleteIds(null).ok, false);
    assert.equal(validateBatchDeleteIds({}).ok, false);
    assert.equal(validateBatchDeleteIds({ ids: [] }).ok, false);
    assert.equal(validateBatchDeleteIds({ ids: [0] }).ok, false);
    assert.equal(validateBatchDeleteIds({ ids: [-1] }).ok, false);
    assert.equal(validateBatchDeleteIds({ ids: [1.5] }).ok, false);
    assert.equal(validateBatchDeleteIds({ ids: ["1"] }).ok, false);
    assert.equal(
      validateBatchDeleteIds({ ids: Array.from({ length: MAX_BATCH_DELETE_IDS + 1 }, (_, i) => i + 1) }).ok,
      false,
    );
  });
});

describe("parseAdminSearch", () => {
  it("parses trimmed query, topic, pagination, and rejects unsafe offsets", () => {
    assert.deepEqual(
      parseAdminSearch(new URL("https://x.test/api/admin/messages?q=%20苏绣%20&topic=%20传统工艺%20&limit=30&offset=10")),
      { q: "苏绣", topic: "传统工艺", limit: 30, offset: 10 },
    );
    assert.deepEqual(
      parseAdminSearch(new URL(`https://x.test/api/admin/messages?q=${"a".repeat(MAX_SEARCH_LEN + 20)}&offset=99999999999999999999`)),
      { q: "a".repeat(MAX_SEARCH_LEN), topic: "", limit: 20, offset: 0 },
    );
    assert.deepEqual(
      parseAdminSearch(new URL("https://x.test/api/admin/messages")),
      { q: "", topic: "", limit: 20, offset: 0 },
    );
  });
});
