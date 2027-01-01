import { createCipheriv, createDecipheriv, randomBytes, hkdfSync } from "node:crypto";

function key() {
  const hex = process.env.GITHUB_TOKEN_KEY;
  if (hex && /^[a-f0-9]{64}$/i.test(hex)) return Buffer.from(hex, "hex");
  // Existing local installs can still run without editing their .env.
  if (!hex && process.env.NODE_ENV !== "production" && process.env.JWT_SECRET) {
    return Buffer.from(hkdfSync("sha256", process.env.JWT_SECRET, "", "ReviewIQ local tokens", 32));
  }
  throw new Error("GITHUB_TOKEN_KEY must contain 32 random bytes in hex.");
}

export function sealToken(token: string, githubId: number) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(String(githubId)));
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return "v1." + Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

export function readToken(stored: string | null, githubId: number) {
  if (!stored) return null;
  if (!stored.startsWith("v1.")) return process.env.NODE_ENV === "development" ? stored : null;
  try {
    const data = Buffer.from(stored.slice(3), "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12));
    decipher.setAAD(Buffer.from(String(githubId)));
    decipher.setAuthTag(data.subarray(12, 28));
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
