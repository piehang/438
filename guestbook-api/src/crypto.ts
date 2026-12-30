const encoder = new TextEncoder();

export async function hmacSha256Hex(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
  let hex = "";
  for (const byte of sig) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return hex;
}

export async function verifySecretConstantTime(provided: string, expected: string): Promise<boolean> {
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const a = new Uint8Array(providedHash);
  const b = new Uint8Array(expectedHash);

  if (typeof crypto.subtle.timingSafeEqual === "function") {
    return crypto.subtle.timingSafeEqual(a, b);
  }

  // Fallback for Node.js unit test runner (both digests are fixed 32-byte SHA-256 outputs).
  let diff = a.byteLength ^ b.byteLength;
  const len = Math.min(a.byteLength, b.byteLength);
  for (let i = 0; i < len; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}
