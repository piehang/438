import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hmacSha256Hex, verifySecretConstantTime } from "../src/crypto.ts";

describe("hmacSha256Hex", () => {
  it("produces deterministic 64-char lowercase hex dependent on secret and input", async () => {
    const a1 = await hmacSha256Hex("secret-one", "1.2.3.4");
    const a2 = await hmacSha256Hex("secret-one", "1.2.3.4");
    const b = await hmacSha256Hex("secret-two", "1.2.3.4");
    const c = await hmacSha256Hex("secret-one", "5.6.7.8");

    assert.match(a1, /^[0-9a-f]{64}$/);
    assert.equal(a1, a2);
    assert.notEqual(a1, b);
    assert.notEqual(a1, c);
  });
});

describe("verifySecretConstantTime", () => {
  it("returns true only for exact secret matches across equal and differing lengths", async () => {
    assert.equal(await verifySecretConstantTime("my-secret-token", "my-secret-token"), true);
    assert.equal(await verifySecretConstantTime("my-secret-tokeN", "my-secret-token"), false);
    assert.equal(await verifySecretConstantTime("short", "my-secret-token"), false);
    assert.equal(await verifySecretConstantTime("", "my-secret-token"), false);
    assert.equal(await verifySecretConstantTime("my-secret-token-extra", "my-secret-token"), false);
  });
});
