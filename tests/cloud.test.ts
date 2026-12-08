// @vitest-environment node
import { describe, expect, test } from "vitest";
import { decrypt, deriveKeys, encrypt } from "@/lib/cloud";

describe("backup encryption", () => {
  test("sign-in key and encryption key differ and depend on email and password", async () => {
    const a = await deriveKeys("A@example.com", "correct horse");
    expect(a.authKey).toMatch(/^[0-9a-f]{64}$/);
    expect(Buffer.from(a.key, "base64").toString("hex")).not.toBe(a.authKey);
    expect(await deriveKeys("a@example.com ", "correct horse")).toEqual(a);
    expect((await deriveKeys("a@example.com", "wrong horse")).key).not.toBe(a.key);
  });
  test("round trip; the text is not visible; another password cannot open it", async () => {
    const { key } = await deriveKeys("a@example.com", "correct horse");
    const box = await encrypt(key, { note: "мой секрет" });
    expect(Buffer.from(box.ciphertext, "base64").toString()).not.toContain("секрет");
    expect(await decrypt(key, box)).toEqual({ note: "мой секрет" });
    await expect(decrypt((await deriveKeys("a@example.com", "nope nope")).key, box)).rejects.toThrow();
  });
});
